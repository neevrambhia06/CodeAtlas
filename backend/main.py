import os
import uuid
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from api import router as api_router
from auth.routes import router as auth_router
from repositories.routes import router as repositories_router
from reasoning_engine.routes import router as reasoning_router
from admin.routes import router as admin_router
from users.routes import router as users_router
from webhooks.routes import router as webhooks_router
from core.logger import logger, request_id_var
import json
from datetime import datetime
from database.connection import engine, verify_database_connection
import database.models as models
import sentry_sdk
from middleware.logging_middleware import LoggingMiddleware
from middleware.security_middleware import SecurityMiddleware
from middleware.csrf_middleware import CSRFMiddleware

from core.secret_validator import get_validated_jwt_secrets

# Validate critical environment variables & secrets (Fail-Closed)
REQUIRED_ENV_VARS = ["DATABASE_URL", "JWT_SECRET", "LLM_API_KEY"]
missing_vars = [var for var in REQUIRED_ENV_VARS if not os.getenv(var)]

if missing_vars:
    raise RuntimeError(
        f"Missing required critical environment variables: {', '.join(missing_vars)}"
    )

# Enforce entropy and placeholder rejection on JWT secrets
validated_jwt_secret, _ = get_validated_jwt_secrets()

# Database schema changes are now managed by Alembic.
# Do not use Base.metadata.create_all() automatically on startup.

# Fail fast: verify the database is reachable before accepting requests in runtime mode.
if os.getenv("ENVIRONMENT", "").lower() != "test" and not os.getenv("TESTING"):
    verify_database_connection()


def sweep_orphaned_jobs():
    """If the worker process crashed previously, jobs might be stuck in non-terminal states.
    Sweep them to FAILED on startup so the user isn't stuck polling forever."""
    from database.connection import SessionLocal

    try:
        db = SessionLocal()
        orphaned = (
            db.query(models.AnalysisJob)
            .filter(
                models.AnalysisJob.status.in_(
                    ["QUEUED", "INGESTING", "PARSING", "REASONING", "PERSISTING"]
                )
            )
            .all()
        )
        for job in orphaned:
            job.status = "FAILED"
            job.error = "Worker process terminated unexpectedly during analysis."
            job.completed_at = models.func.now()
        db.commit()
        if orphaned:
            logger.warning(
                f"Swept {len(orphaned)} orphaned jobs to FAILED state.",
                extra={"operation": "Sweep Orphaned Jobs", "count": len(orphaned)},
            )
    except Exception as e:
        logger.error(
            "Failed to sweep orphaned jobs",
            exc_info=True,
            extra={"operation": "Sweep Orphaned Jobs"},
        )
    finally:
        db.close()


if os.getenv("ENVIRONMENT", "").lower() != "test" and not os.getenv("TESTING"):
    sweep_orphaned_jobs()
    from auth.bootstrap import bootstrap_admin_user

    bootstrap_admin_user()

from core.monitoring import setup_sentry, capture_exception_with_context

setup_sentry()


from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware

is_production = (
    os.getenv("ENVIRONMENT", "").lower() == "production"
    or os.getenv("ENV", "").lower() == "production"
)


def validate_cors_configuration() -> list[str]:
    """
    Validate and return allowed origins for CORS.
    Fails closed in production if FRONTEND_URL is missing, contains wildcards,
    or uses insecure HTTP.
    """
    is_prod = (
        os.getenv("ENVIRONMENT", "").lower() == "production"
        or os.getenv("ENV", "").lower() == "production"
    )
    raw_frontend_url = os.getenv("FRONTEND_URL")

    if is_prod:
        if not raw_frontend_url or not raw_frontend_url.strip():
            raise RuntimeError(
                "Production configuration error: FRONTEND_URL environment variable is required in production."
            )
        if "*" in raw_frontend_url:
            raise RuntimeError(
                "Production configuration error: Wildcard '*' in FRONTEND_URL is strictly forbidden with allow_credentials=True."
            )
        origins = [u.strip() for u in raw_frontend_url.split(",") if u.strip()]
        for u in origins:
            if not u.startswith("https://"):
                raise RuntimeError(
                    f"Production configuration error: Insecure HTTP origin '{u}' is forbidden in production. Must use HTTPS."
                )
        return origins

    # Development / test mode fallback
    frontend_url = raw_frontend_url or "http://localhost:3000"
    origins = [
        u.strip() for u in frontend_url.split(",") if u.strip() and u.strip() != "*"
    ]
    if not origins:
        origins = ["http://localhost:3000"]
    return origins


allowed_cors_origins = validate_cors_configuration()

# Disable public interactive API docs in production to prevent schema enumeration
app = FastAPI(
    title="CodeAtlas API",
    version="0.1.0",
    docs_url=None if is_production else "/docs",
    redoc_url=None if is_production else "/redoc",
    openapi_url=None if is_production else "/openapi.json",
)

app.add_middleware(SecurityMiddleware)
app.add_middleware(CSRFMiddleware)
app.add_middleware(LoggingMiddleware)

session_secret = os.getenv("SESSION_SECRET") or validated_jwt_secret
app.add_middleware(SessionMiddleware, secret_key=session_secret)

# Lock down CORS: strictly validated origins, explicit methods and headers, no wildcards
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "X-CSRF-Token", "Accept", "Authorization"],
)


# Consistent HTTP Error Response Shape
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    logger.warning(f"HTTP error: {exc.status_code} {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.status_code, "message": exc.detail}},
        headers=getattr(exc, "headers", None),
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    logger.warning(f"Validation error: {exc.errors()}")
    return JSONResponse(
        status_code=400,
        content={
            "error": {
                "code": 400,
                "message": "Validation Error",
                "details": exc.errors(),
            }
        },
    )


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    # ClientDisconnected is harmless — the browser navigated away or cancelled
    # the request before the server finished sending the response.
    from uvicorn.protocols.utils import ClientDisconnected

    if isinstance(exc, ClientDisconnected):
        logger.debug(
            "Client disconnected before response was sent",
            extra={"endpoint": request.url.path, "method": request.method},
        )
        return JSONResponse(
            status_code=499,  # nginx-style "Client Closed Request"
            content={"error": {"code": 499, "message": "Client disconnected"}},
        )

    # Check for ExceptionGroups that wrap only ClientDisconnected
    if isinstance(exc, (BaseExceptionGroup, ExceptionGroup)):
        non_disconnect = [
            e
            for e in exc.exceptions
            if not isinstance(
                e, (ClientDisconnected, BaseExceptionGroup, ExceptionGroup)
            )
        ]
        # If every leaf exception is ClientDisconnected, treat it the same way
        if not non_disconnect:
            logger.debug(
                "Client disconnected (via ExceptionGroup) before response was sent",
                extra={"endpoint": request.url.path, "method": request.method},
            )
            return JSONResponse(
                status_code=499,
                content={"error": {"code": 499, "message": "Client disconnected"}},
            )

    # Real unhandled server error: log internally with correlation ID, never leak traceback to caller
    req_id = request_id_var.get() or str(uuid.uuid4())
    logger.error(
        f"[ALERT] Unhandled Server Exception: {type(exc).__name__}",
        exc_info=True,
        extra={
            "request_id": req_id,
            "endpoint": request.url.path,
            "method": request.method,
        },
    )
    capture_exception_with_context(exc, error_category="api_error")
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal server error",
            "request_id": req_id,
            "error": {"code": 500, "message": "Internal server error"},
        },
    )


app.include_router(api_router, prefix="/api")
app.include_router(auth_router, prefix="/auth")
app.include_router(users_router)
app.include_router(repositories_router, prefix="/repositories")
app.include_router(reasoning_router)
app.include_router(admin_router, prefix="/admin")
app.include_router(webhooks_router)


from sqlalchemy.orm import Session
from fastapi import Depends
from database.connection import get_db
from sqlalchemy import text
from knowledge_graph.neo4j_client import get_neo4j_client


import time
import os


@app.get("/health")
def health_check():
    """
    Liveness probe.
    Returns 200 OK immediately if the FastAPI process is running.
    Does not check any external dependencies.
    """
    commit_sha = os.getenv("VERCEL_GIT_COMMIT_SHA", "unknown")
    return {"status": "ok", "version": "0.1.0", "commit_sha": commit_sha}


@app.get("/health/ready")
def health_ready_check(db: Session = Depends(get_db)):
    """
    Readiness probe.
    Checks critical dependencies (PostgreSQL, Neo4j, Storage) required to serve traffic.
    Returns 503 if any critical dependency is unreachable.
    """
    commit_sha = os.getenv("VERCEL_GIT_COMMIT_SHA", "unknown")
    overall_status = "ready"
    checks = {}

    # 1. Check PostgreSQL
    pg_start = time.time()
    try:
        db.execute(text("SELECT 1"))
        latency = int((time.time() - pg_start) * 1000)
        checks["database"] = {"status": "healthy", "latency_ms": latency}
    except Exception as e:
        latency = int((time.time() - pg_start) * 1000)
        checks["database"] = {
            "status": "unhealthy",
            "latency_ms": latency,
            "error": "Database connection failed",
        }
        overall_status = "error"

    # 2. Check Neo4j
    neo4j_start = time.time()
    try:
        neo4j_client = get_neo4j_client()
        neo4j_client.driver.verify_connectivity()
        latency = int((time.time() - neo4j_start) * 1000)
        checks["neo4j"] = {"status": "healthy", "latency_ms": latency}
        neo4j_client.close()
    except Exception as e:
        latency = int((time.time() - neo4j_start) * 1000)
        checks["neo4j"] = {
            "status": "unhealthy",
            "latency_ms": latency,
            "error": "Neo4j connection failed",
        }
        overall_status = "error"

    # 3. Check Storage
    storage_start = time.time()
    try:
        workspace_dir = "/tmp/codeatlas_workspace"
        os.makedirs(workspace_dir, exist_ok=True)
        if os.access(workspace_dir, os.W_OK):
            latency = int((time.time() - storage_start) * 1000)
            checks["storage"] = {"status": "healthy", "latency_ms": latency}
        else:
            raise PermissionError("Workspace directory is not writable")
    except Exception as e:
        latency = int((time.time() - storage_start) * 1000)
        checks["storage"] = {
            "status": "unhealthy",
            "latency_ms": latency,
            "error": "Storage access failed",
        }
        overall_status = "error"

    response_payload = {"status": overall_status, "version": "0.1.0", "checks": checks}

    if overall_status != "ready":
        return JSONResponse(status_code=503, content=response_payload)

    return response_payload
