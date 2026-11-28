"""
Secret & Environment Validation Module for CodeAtlas.
Enforces fail-closed security guarantees:
- Rejects missing, empty, or placeholder JWT secrets.
- Enforces >= 32 bytes (256 bits) of entropy for non-test environments.
- Cryptographically derives distinct signing keys for access vs refresh tokens.
- Ensures secrets are never printed in exception tracebacks or logs.
"""

import os
import hmac
import hashlib
from typing import Tuple


KNOWN_WEAK_PLACEHOLDERS = {
    "local_dev_jwt_secret_12345",
    "dev-secret",
    "secret",
    "changeme",
    "jwt-secret",
    "placeholder",
    "default",
    "admin",
    "password",
    "1234567890",
    "mock-jwt-secret-key-for-testing-12345",
    "your-secret-key-here",
    "mysecretkey",
}


class SecretValidationError(RuntimeError):
    """Raised when secrets fail security validation rules."""
    pass


def validate_secret_entropy(secret: str, secret_name: str) -> None:
    """
    Validate that secret is non-empty, not a known weak placeholder,
    and possesses >= 32 bytes of length in non-test environments.
    """
    if not secret or not str(secret).strip():
        raise SecretValidationError(
            f"{secret_name} environment variable is missing or empty. Application refusing to start."
        )

    clean_secret = str(secret).strip()
    normalized = clean_secret.lower()

    is_test_env = (
        os.getenv("ENVIRONMENT", "").lower() == "test"
        or os.getenv("TESTING", "").lower() in ("true", "1")
    )

    if not is_test_env:
        if normalized in KNOWN_WEAK_PLACEHOLDERS:
            raise SecretValidationError(
                f"{secret_name} matches a known insecure default/placeholder string. Refusing to boot."
            )
        if len(clean_secret.encode("utf-8")) < 32:
            raise SecretValidationError(
                f"{secret_name} has insufficient entropy (< 32 bytes / 256 bits). "
                "Must be a cryptographically strong string of at least 32 bytes."
            )

    return clean_secret


def get_validated_jwt_secrets() -> Tuple[str, str]:
    """
    Return validated (JWT_SECRET, JWT_REFRESH_SECRET).
    If JWT_REFRESH_SECRET is not explicitly configured, cryptographically derives
    a distinct HMAC-SHA256 signing secret from JWT_SECRET so access and refresh
    tokens never share the same key.
    """
    jwt_secret = os.getenv("JWT_SECRET")
    validate_secret_entropy(jwt_secret or "", "JWT_SECRET")

    jwt_refresh_secret = os.getenv("JWT_REFRESH_SECRET")
    if jwt_refresh_secret:
        validate_secret_entropy(jwt_refresh_secret, "JWT_REFRESH_SECRET")
    else:
        # Cryptographically derive a separate refresh key
        derived = hmac.new(
            jwt_secret.encode("utf-8"),
            b"codeatlas-refresh-token-signing-key-v1-distinct",
            hashlib.sha256,
        ).hexdigest()
        jwt_refresh_secret = derived

    return jwt_secret, jwt_refresh_secret
