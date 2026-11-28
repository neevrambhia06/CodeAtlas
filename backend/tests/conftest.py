"""
Global pytest configuration and fixtures for CodeAtlas backend tests.
Ensures critical environment variables are populated prior to any backend module imports.
"""

import os
import httpx

# Populate safe dummy values for tests if not set in environment
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("JWT_SECRET", "mock-jwt-secret-key-for-testing-12345")
os.environ.setdefault("LLM_API_KEY", "mock-llm-api-key-for-testing")
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("TESTING", "true")
os.environ.setdefault("DISABLE_RATE_LIMITS", "true")
os.environ.setdefault("TRUSTED_PROXY_COUNT", "1")

# Upstream compatibility fix: httpx >= 0.28.0 removed the `app` parameter from
# httpx.Client.__init__, which starlette 0.36.x passes during TestClient initialization.
_orig_client_init = httpx.Client.__init__


def _patched_client_init(self, *args, app=None, **kwargs):
    return _orig_client_init(self, *args, **kwargs)


httpx.Client.__init__ = _patched_client_init
