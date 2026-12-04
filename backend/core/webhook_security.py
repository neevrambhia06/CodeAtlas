"""
Reusable Webhook Security & Signature Verification Module for CodeAtlas.
Enforces:
1. Raw-body HMAC-SHA256 signature verification via constant-time comparison (hmac.compare_digest).
2. GitHub X-Hub-Signature-256 validation (sha256=<hex>).
3. Replay protection using timestamp verification (rejecting payloads older than 5 minutes or skewed into the future).
4. Audit logging on signature failures via log_audit_event and fail-closed HTTP 401/403 exceptions.
"""

import hmac
import hashlib
import time
import os
from typing import Optional, Tuple
from fastapi import Request, HTTPException, status
from auth.dependencies import log_audit_event
from core.rate_limit import get_client_ip
from core.logger import logger

MAX_WEBHOOK_AGE_SECONDS = 300  # 5 minutes


def compute_hmac_sha256(secret: str, payload: bytes) -> str:
    """Compute HMAC-SHA256 hex digest over raw bytes payload."""
    return hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()


def verify_github_signature(
    raw_body: bytes, signature_header: Optional[str], secret: str
) -> bool:
    """
    Verify GitHub X-Hub-Signature-256 header (format: sha256=<hex>).
    Uses constant-time comparison.
    """
    if not signature_header or not secret:
        return False

    prefix = "sha256="
    if not signature_header.startswith(prefix):
        return False

    received_sig = signature_header[len(prefix) :].strip()
    expected_sig = compute_hmac_sha256(secret, raw_body)

    return hmac.compare_digest(received_sig, expected_sig)


def verify_timestamped_signature(
    raw_body: bytes,
    signature_header: Optional[str],
    timestamp_header: Optional[str],
    secret: str,
    max_age_seconds: int = MAX_WEBHOOK_AGE_SECONDS,
) -> Tuple[bool, str]:
    """
    Verify timestamped HMAC-SHA256 signature to prevent replay attacks.
    Timestamp header is epoch seconds.
    Payload signed: f"{int(ts)}.".encode("utf-8") + raw_body
    Returns: (is_valid: bool, error_reason: str)
    """
    if not signature_header or not timestamp_header or not secret:
        return False, "missing_credentials"

    try:
        ts = float(timestamp_header.strip())
    except (ValueError, TypeError):
        return False, "invalid_timestamp_format"

    now = time.time()
    # Reject replay attacks older than max_age_seconds (5 min)
    if now - ts > max_age_seconds:
        return False, "timestamp_expired"
    # Reject timestamps skewed too far into future (> 60 seconds)
    if ts - now > 60:
        return False, "timestamp_in_future"

    to_sign = f"{int(ts)}.".encode("utf-8") + raw_body
    expected_sig = hmac.new(secret.encode("utf-8"), to_sign, hashlib.sha256).hexdigest()

    clean_received = signature_header.strip()
    if clean_received.startswith("sha256="):
        clean_received = clean_received[7:]

    if not hmac.compare_digest(clean_received, expected_sig):
        return False, "signature_mismatch"

    return True, "valid"


async def verify_github_webhook(request: Request) -> bytes:
    """
    FastAPI dependency: verifies raw body with GitHub X-Hub-Signature-256.
    Fails closed with HTTP 401/403 and writes audit log event.
    Returns raw request body bytes for subsequent processing.
    """
    secret = os.getenv("GITHUB_WEBHOOK_SECRET") or os.getenv("WEBHOOK_SECRET")
    if not secret:
        logger.error(
            "Webhook verification failed: GITHUB_WEBHOOK_SECRET is not configured."
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Webhook signing secret not configured",
        )

    sig_header = request.headers.get("X-Hub-Signature-256")
    raw_body = await request.body()
    client_ip = get_client_ip(request)

    if not sig_header:
        log_audit_event(
            "Anonymous",
            "webhook_rejected",
            {
                "provider": "github",
                "reason": "missing_signature",
                "path": request.url.path,
            },
            ip_address=client_ip,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing X-Hub-Signature-256 header",
        )

    if not verify_github_signature(raw_body, sig_header, secret):
        log_audit_event(
            "Anonymous",
            "webhook_rejected",
            {
                "provider": "github",
                "reason": "invalid_signature",
                "path": request.url.path,
            },
            ip_address=client_ip,
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid webhook signature",
        )

    return raw_body


async def verify_timestamped_webhook(request: Request) -> bytes:
    """
    FastAPI dependency: verifies raw body with timestamped HMAC-SHA256 signature for replay protection.
    Headers: X-Signature-Timestamp and X-Signature (or X-Hub-Signature-256).
    """
    secret = os.getenv("WEBHOOK_SECRET")
    if not secret:
        logger.error("Webhook verification failed: WEBHOOK_SECRET is not configured.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Webhook signing secret not configured",
        )

    sig_header = request.headers.get("X-Signature") or request.headers.get(
        "X-Hub-Signature-256"
    )
    ts_header = request.headers.get("X-Signature-Timestamp")
    raw_body = await request.body()
    client_ip = get_client_ip(request)

    if not sig_header or not ts_header:
        log_audit_event(
            "Anonymous",
            "webhook_rejected",
            {
                "provider": "generic",
                "reason": "missing_headers",
                "path": request.url.path,
            },
            ip_address=client_ip,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing signature or timestamp header",
        )

    is_valid, reason = verify_timestamped_signature(
        raw_body, sig_header, ts_header, secret
    )
    if not is_valid:
        log_audit_event(
            "Anonymous",
            "webhook_rejected",
            {"provider": "generic", "reason": reason, "path": request.url.path},
            ip_address=client_ip,
        )
        status_code = (
            status.HTTP_401_UNAUTHORIZED
            if "expired" in reason or "missing" in reason
            else status.HTTP_403_FORBIDDEN
        )
        raise HTTPException(
            status_code=status_code,
            detail=f"Webhook verification failed: {reason}",
        )

    return raw_body
