"""
Production-grade Rate Limiter supporting Redis with in-memory fallback.
Complies with security requirements:
- 100 req/min general limit
- Strict per-endpoint limits on sensitive routes (/auth/login, /auth/register, /repositories/upload, /reports/export)
- Returns HTTP 429 with RFC-compliant 'Retry-After' header
"""

import os
import time
import threading
from collections import defaultdict
from typing import Dict, List, Optional
from fastapi import Request, HTTPException, Depends
from core.logger import logger


class RateLimitExceeded(HTTPException):
    """HTTP 429 Exception with RFC-compliant Retry-After header."""

    def __init__(self, retry_after: int, detail: str = "Too Many Requests"):
        super().__init__(
            status_code=429,
            detail=detail,
            headers={"Retry-After": str(max(1, int(retry_after)))},
        )


def get_client_ip(request: Request) -> str:
    """
    Extract client IP securely.
    X-Forwarded-For is ONLY trusted when TRUSTED_PROXY_COUNT is explicitly configured > 0.
    Otherwise, defaults strictly to direct socket client IP to prevent spoofing.
    """
    direct_ip = request.client.host if request.client else "127.0.0.1"
    try:
        trusted_proxy_count = int(os.getenv("TRUSTED_PROXY_COUNT", "0"))
    except (ValueError, TypeError):
        trusted_proxy_count = 0

    if trusted_proxy_count > 0:
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            ips = [ip.strip() for ip in forwarded.split(",") if ip.strip()]
            if len(ips) >= trusted_proxy_count:
                return ips[-trusted_proxy_count]
            elif ips:
                return ips[0]

    return direct_ip


# --- Storage Backends (Redis with In-Memory Sliding-Window Fallback) ---

_IN_MEMORY_STORE: Dict[str, List[float]] = defaultdict(list)
_STORE_LOCK = threading.Lock()

_REDIS_CLIENT = None
_REDIS_INITIALIZED = False


def _get_redis_client():
    global _REDIS_CLIENT, _REDIS_INITIALIZED
    if _REDIS_INITIALIZED:
        return _REDIS_CLIENT
    _REDIS_INITIALIZED = True
    redis_url = os.getenv("REDIS_URL")
    if redis_url:
        try:
            import redis

            client = redis.from_url(
                redis_url, decode_responses=True, socket_timeout=1.0
            )
            client.ping()
            _REDIS_CLIENT = client
            logger.info("Connected to Redis for distributed rate limiting.")
        except Exception as e:
            logger.warning(
                f"Failed to connect to Redis ({e}). Falling back to in-memory rate limiting."
            )
            _REDIS_CLIENT = None
    return _REDIS_CLIENT


def reset_rate_limits() -> None:
    """Utility to clear rate limit buckets (used in unit testing)."""
    with _STORE_LOCK:
        _IN_MEMORY_STORE.clear()


def check_rate_limit(key: str, limit: int, window_seconds: int) -> None:
    """
    Check and increment hit count for the given rate limit key.
    Raises RateLimitExceeded(retry_after) if limit is exceeded.
    """
    if os.getenv("DISABLE_RATE_LIMITS") == "true":
        return

    now = time.time()
    redis_client = _get_redis_client()

    if redis_client:
        try:
            # Redis Sorted Set sliding-window implementation
            pipeline = redis_client.pipeline()
            clear_before = now - window_seconds
            pipeline.zremrangebyscore(key, 0, clear_before)
            pipeline.zcard(key)
            pipeline.zadd(key, {str(now): now})
            pipeline.expire(key, window_seconds + 1)
            _, current_count, _, _ = pipeline.execute()

            if current_count >= limit:
                # Find oldest timestamp in current window
                oldest = redis_client.zrange(key, 0, 0, withscores=True)
                retry_after = window_seconds
                if oldest:
                    retry_after = max(1, int(window_seconds - (now - oldest[0][1])))
                raise RateLimitExceeded(retry_after=retry_after)
            return
        except RateLimitExceeded:
            raise
        except Exception as e:
            logger.warning(
                f"Redis rate limiter failed: {e}. Falling back to in-memory."
            )

    # In-memory sliding-window fallback
    with _STORE_LOCK:
        timestamps = _IN_MEMORY_STORE[key]
        # Discard timestamps outside the current window
        cutoff = now - window_seconds
        _IN_MEMORY_STORE[key] = [t for t in timestamps if t > cutoff]

        if len(_IN_MEMORY_STORE[key]) >= limit:
            oldest_ts = _IN_MEMORY_STORE[key][0]
            retry_after = max(1, int(window_seconds - (now - oldest_ts)))
            raise RateLimitExceeded(retry_after=retry_after)

        _IN_MEMORY_STORE[key].append(now)


def rate_limit(limit: int, window_seconds: int = 60, key_prefix: Optional[str] = None):
    """
    FastAPI dependency generator for route-level rate limiting.
    """

    def _rate_limiter(request: Request):
        if os.getenv("DISABLE_RATE_LIMITS") == "true":
            return

        client_ip = get_client_ip(request)
        user = getattr(request.state, "user", None)
        if user and isinstance(user, dict) and "user_id" in user:
            identity = f"user:{user['user_id']}:ip:{client_ip}"
        else:
            identity = f"ip:{client_ip}"

        route = request.scope.get("route")
        route_path = route.path if route else request.url.path
        prefix = key_prefix or route_path

        key = f"rl:{prefix}:{identity}"
        check_rate_limit(key=key, limit=limit, window_seconds=window_seconds)

    return _rate_limiter


def check_general_rate_limit(
    request: Request, limit: int = 100, window_seconds: int = 60
) -> None:
    """
    Global/general rate limit (100 req/min per client IP).
    Called in middleware for all non-exempt endpoints.
    """
    if os.getenv("DISABLE_RATE_LIMITS") == "true":
        return

    # Skip health checks
    path = request.url.path
    if path in ("/health", "/health/ready", "/favicon.ico"):
        return

    client_ip = get_client_ip(request)
    key = f"rl:general:ip:{client_ip}"
    check_rate_limit(key=key, limit=limit, window_seconds=window_seconds)
