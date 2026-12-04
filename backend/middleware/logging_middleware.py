import time
import uuid
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from core.logger import logger, request_id_var, user_id_var
import jwt


class LoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Do not flood the logs with repetitive polling requests
        # We can exclude /api/status or /health if needed
        is_polling = request.url.path in ["/health", "/health/ready", "/api/status"]

        req_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())

        # Extract potential user_id safely (assuming Bearer token logic is typical)
        user_id = None
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            try:
                # We just try to decode without verification strictly to log the sub (user_id) if available.
                # Do not log the token itself!
                payload = jwt.decode(token, options={"verify_signature": False})
                user_id = payload.get("sub") or payload.get("user_id")
            except Exception:
                pass

        # Set context variables
        token_req = request_id_var.set(req_id)
        token_user = user_id_var.set(user_id) if user_id else None

        start_time = time.time()

        # Log request start (unless it's a polling endpoint to avoid flood)
        if not is_polling:
            logger.info(
                "Request started",
                extra={
                    "http_method": request.method,
                    "endpoint": request.url.path,
                    "operation": "API Request Start",
                },
            )

        response = None
        try:
            response = await call_next(request)
        except Exception as e:
            # We don't catch here to mutate, we let global exception handler catch it,
            # but we could log if it propagates
            duration_ms = int((time.time() - start_time) * 1000)
            if not is_polling:
                logger.error(
                    "Request failed with unhandled exception",
                    extra={
                        "http_method": request.method,
                        "endpoint": request.url.path,
                        "duration_ms": duration_ms,
                        "operation": "API Request Error",
                    },
                    exc_info=True,
                )
            raise e
        finally:
            duration_ms = int((time.time() - start_time) * 1000)
            status_code = response.status_code if response else 500

            if response:
                response.headers["X-Request-ID"] = req_id

            if not is_polling:
                logger.info(
                    "Request completed",
                    extra={
                        "http_method": request.method,
                        "endpoint": request.url.path,
                        "status_code": status_code,
                        "duration_ms": duration_ms,
                        "operation": "API Request End",
                    },
                )

            # Cleanup contextvars
            request_id_var.reset(token_req)
            if token_user:
                user_id_var.reset(token_user)

        return response
