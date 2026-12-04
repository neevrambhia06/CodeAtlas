"""
MFA (TOTP 2FA) handler for CodeAtlas.
Uses pyotp for RFC 6238 TOTP generation and verification.
Encrypts MFA secrets at rest using Fernet encryption derived from JWT_SECRET.
Hashes one-time backup recovery codes using SHA-256.
"""

import base64
import hashlib
import os
import secrets
from typing import List, Tuple
from cryptography.fernet import Fernet
import pyotp


def _get_fernet() -> Fernet:
    jwt_secret = os.getenv("JWT_SECRET")
    if not jwt_secret:
        raise RuntimeError(
            "JWT_SECRET environment variable is missing. Refusing to derive encryption key."
        )
    secret = jwt_secret.encode("utf-8")
    derived_key = base64.urlsafe_b64encode(hashlib.sha256(secret).digest())
    return Fernet(derived_key)


def encrypt_mfa_secret(plain_secret: str) -> str:
    """Encrypt TOTP secret before saving to DB."""
    return _get_fernet().encrypt(plain_secret.encode("utf-8")).decode("utf-8")


def decrypt_mfa_secret(encrypted_secret: str) -> str:
    """Decrypt TOTP secret retrieved from DB."""
    return _get_fernet().decrypt(encrypted_secret.encode("utf-8")).decode("utf-8")


def generate_recovery_codes(count: int = 8) -> Tuple[List[str], List[str]]:
    """
    Generate recovery codes.
    Returns (plain_codes, hashed_codes) where plain_codes are given to the user
    and hashed_codes are saved in the DB.
    """
    plain_codes = []
    hashed_codes = []
    for _ in range(count):
        code = f"{secrets.token_hex(2).upper()}-{secrets.token_hex(2).upper()}"
        plain_codes.append(code)
        code_hash = hashlib.sha256(code.encode("utf-8")).hexdigest()
        hashed_codes.append(code_hash)
    return plain_codes, hashed_codes


def verify_recovery_code(
    plain_code: str, hashed_codes: List[str]
) -> Tuple[bool, List[str]]:
    """
    Verify if plain_code matches any hashed recovery code.
    If match, returns (True, updated_hashed_codes) with the matched code consumed.
    """
    normalized_code = plain_code.strip().upper()
    code_hash = hashlib.sha256(normalized_code.encode("utf-8")).hexdigest()
    if code_hash in hashed_codes:
        updated = [h for h in hashed_codes if h != code_hash]
        return True, updated
    return False, hashed_codes


def verify_totp(plain_secret: str, code: str) -> bool:
    """Verify 6-digit TOTP code with 1-step window (30s drift tolerance)."""
    totp = pyotp.TOTP(plain_secret)
    return totp.verify(code.strip(), valid_window=1)


def generate_totp_setup_info(email: str, issuer: str = "CodeAtlas") -> Tuple[str, str]:
    """Generate base32 secret and QR provisioning URI."""
    secret = pyotp.random_base32()
    totp = pyotp.TOTP(secret)
    uri = totp.provisioning_uri(name=email, issuer_name=issuer)
    return secret, uri
