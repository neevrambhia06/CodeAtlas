"""
CSRF Protection Middleware for CodeAtlas.
Implements Double-Submit Cookie pattern and Origin/Referer verification
for state-changing HTTP requests authenticated via browser session cookies.
"""

import hmac
import os
import urllib.parse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

# Safe HTTP methods that do not modify state (RFC 7231)
SAFE_METHODS = {"GET", "HEAD", "OPTIONS", "TRACE"}

# Endpoints that are explicitly exempt from CSRF checks (e.g. login, logout, OAuth callbacks)
EXEMPT_PATHS = {
    "/auth/login",
    "/auth/logout",
    "/auth/register",
    "/auth/refresh",
    "/auth/csrf-token",
    "/auth/mfa/setup",
    "/auth/mfa/verify",
    "/auth/mfa/challenge",
    "/auth/mfa/disable",
    "/auth/google/login",
    "/auth/google/callback",
    "/auth/github/login",
    "/auth/github/callback",
    "/health",
    "/docs",
    "/redoc",
    "/openapi.json",
}


def _get_allowed_origins() -> set:
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
    origins = {
        url.strip()
        for url in frontend_url.split(",")
        if url.strip() and url.strip() != "*"
    }
    origins.add("http://localhost:3000")
    origins.add("http://127.0.0.1:3000")
    origins.add("http://localhost:8000")
    origins.add("http://127.0.0.1:8000")
    origins.add("http://testserver")
    return origins


class CSRFMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # 1. Global toggle for headless testing or non-browser API environments
        if os.getenv("DISABLE_CSRF_PROTECTION", "false").lower() in ("true", "1"):
            return await call_next(request)

        # 2. Skip safe HTTP methods (GET, HEAD, OPTIONS, TRACE)
        if request.method in SAFE_METHODS:
            return await call_next(request)

        # 3. Skip exempt endpoints (unauthenticated login, OAuth callbacks, docs, health)
        path = request.url.path.rstrip("/") or "/"
        if path in EXEMPT_PATHS or any(path == ep.rstrip("/") for ep in EXEMPT_PATHS):
            return await call_next(request)

        # 4. Check whether request uses session cookies
        access_cookie = request.cookies.get("access_token")
        csrf_cookie = request.cookies.get("csrf_token")
        auth_header = request.headers.get("Authorization", "")

        # If no access_token cookie AND no csrf_token cookie are present,
        # there are no ambient browser credentials to forge; let the endpoint authenticate (or return 401)
        if not access_cookie and not csrf_cookie:
            return await call_next(request)

        # If state-changing request has cookie session or csrf cookie:
        # Step A: Validate Origin / Referer
        allowed_origins = _get_allowed_origins()
        origin = request.headers.get("Origin")
        if origin:
            parsed_origin = urllib.parse.urlparse(origin)
            origin_base = f"{parsed_origin.scheme}://{parsed_origin.netloc}"
            if origin_base not in allowed_origins and origin not in allowed_origins:
                return JSONResponse(
                    status_code=403,
                    content={
                        "error": {
                            "code": 403,
                            "message": "CSRF origin validation failed: untrusted origin",
                        }
                    },
                )
        else:
            referer = request.headers.get("Referer")
            if referer:
                parsed_ref = urllib.parse.urlparse(referer)
                ref_origin = f"{parsed_ref.scheme}://{parsed_ref.netloc}"
                if ref_origin not in allowed_origins and referer not in allowed_origins:
                    return JSONResponse(
                        status_code=403,
                        content={
                            "error": {
                                "code": 403,
                                "message": "CSRF origin validation failed: untrusted referer",
                            }
                        },
                    )

        # Step B: Double-Submit Cookie verification
        header_csrf = request.headers.get("X-CSRF-Token")
        if not csrf_cookie or not header_csrf:
            return JSONResponse(
                status_code=403,
                content={
                    "error": {
                        "code": 403,
                        "message": "CSRF token missing in cookie or X-CSRF-Token header",
                    }
                },
            )

        if not hmac.compare_digest(csrf_cookie, header_csrf):
            return JSONResponse(
                status_code=403,
                content={"error": {"code": 403, "message": "CSRF token mismatch"}},
            )

        return await call_next(request)
