import time
import uuid
import jwt
from typing import Dict, Optional
import os
from core.secret_validator import get_validated_jwt_secrets

JWT_SECRET, JWT_REFRESH_SECRET = get_validated_jwt_secrets()

JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_SECONDS = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_SECONDS", 900)
)  # 15 minutes (short-lived)
REFRESH_TOKEN_EXPIRE_SECONDS = int(
    os.getenv("REFRESH_TOKEN_EXPIRE_SECONDS", 604800)
)  # 7 days


def sign_jwt(
    user_id: str,
    role: str,
    organization_id: str = "org-default",
    email: Optional[str] = None,
) -> Dict[str, str]:
    """
    Generate short-lived access token and long-lived refresh token using distinct signing secrets.
    Both carry user identity, unique JTI, role, and tenant organization context.
    """
    now = time.time()

    access_payload = {
        "jti": str(uuid.uuid4()),
        "sub": user_id,
        "user_id": user_id,
        "role": role,
        "organization_id": organization_id,
        "email": email or "",
        "token_type": "access",
        "exp": now + ACCESS_TOKEN_EXPIRE_SECONDS,
        "expires": now + ACCESS_TOKEN_EXPIRE_SECONDS,  # legacy compatibility
    }

    refresh_payload = {
        "jti": str(uuid.uuid4()),
        "sub": user_id,
        "user_id": user_id,
        "role": role,
        "organization_id": organization_id,
        "token_type": "refresh",
        "exp": now + REFRESH_TOKEN_EXPIRE_SECONDS,
        "expires": now + REFRESH_TOKEN_EXPIRE_SECONDS,
    }

    # Distinct signing secrets for access vs refresh tokens
    access_token = jwt.encode(access_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    refresh_token = jwt.encode(
        refresh_payload, JWT_REFRESH_SECRET, algorithm=JWT_ALGORITHM
    )

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
    }


def sign_mfa_pending_token(
    user_id: str,
    email: Optional[str] = None,
    organization_id: str = "org-default",
    expires_in: int = 300,
) -> str:
    """Generate temporary token for MFA challenge during login (valid 5 minutes)."""
    now = time.time()
    payload = {
        "jti": str(uuid.uuid4()),
        "sub": user_id,
        "user_id": user_id,
        "email": email or "",
        "organization_id": organization_id,
        "token_type": "mfa_pending",
        "exp": now + expires_in,
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_jwt(token: str, expected_type: str = "access") -> Optional[dict]:
    """
    Decode and validate a JWT token, ensuring signature validity,
    expiration, and token type (access vs refresh) against distinct signing secrets.
    """
    if not token:
        return None
    try:
        # Select appropriate signing secret based on token type
        secret_to_use = JWT_REFRESH_SECRET if expected_type == "refresh" else JWT_SECRET
        decoded_token = jwt.decode(token, secret_to_use, algorithms=[JWT_ALGORITHM])

        # Check expiration
        exp = decoded_token.get("exp") or decoded_token.get("expires")
        if exp and exp < time.time():
            return None

        # Check token type if specified
        token_type = decoded_token.get("token_type")
        if token_type and expected_type and token_type != expected_type:
            return None

        return decoded_token
    except Exception:
        return None
