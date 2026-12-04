import asyncio
from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from core.rate_limit import check_general_rate_limit, RateLimitExceeded


class SecurityMiddleware(BaseHTTPMiddleware):
    def _apply_security_headers(self, response):
        """Inject strict HTTP security headers into every response."""
        response.headers.setdefault(
            "Content-Security-Policy", "default-src 'self'; frame-ancestors 'none';"
        )
        response.headers.setdefault(
            "Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload"
        )
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault(
            "Referrer-Policy", "strict-origin-when-cross-origin"
        )
        return response

    async def dispatch(self, request: Request, call_next):
        # 1. General Rate Limiting (100 req/min general limit)
        try:
            check_general_rate_limit(request, limit=100, window_seconds=60)
        except RateLimitExceeded as rle:
            res = JSONResponse(
                status_code=429,
                content={
                    "error": {
                        "code": 429,
                        "message": "Too Many Requests: General rate limit exceeded",
                    }
                },
                headers=dict(rle.headers),
            )
            return self._apply_security_headers(res)

        # 2. Payload size limit (5MB for general requests)
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > 5 * 1024 * 1024:
            # Allow larger sizes for upload endpoints (up to 2GB, handled in endpoint logic)
            if not request.url.path.startswith(
                "/api/repositories/upload"
            ) and not request.url.path.startswith("/repositories/upload"):
                res = JSONResponse(
                    status_code=413,
                    content={
                        "error": {
                            "code": 413,
                            "message": "Payload too large. Limit is 5MB.",
                        }
                    },
                )
                return self._apply_security_headers(res)

        # 3. API Timeout
        try:
            # 120s timeout for upload/git clone endpoints, 30s for normal API requests
            if request.url.path.startswith(
                "/api/repositories/upload"
            ) or request.url.path.startswith("/repositories/upload"):
                timeout = 120.0
            else:
                timeout = 30.0

            response = await asyncio.wait_for(call_next(request), timeout=timeout)
            return self._apply_security_headers(response)
        except asyncio.TimeoutError:
            res = JSONResponse(
                status_code=504,
                content={"error": {"code": 504, "message": "Request timeout"}},
            )
            return self._apply_security_headers(res)
