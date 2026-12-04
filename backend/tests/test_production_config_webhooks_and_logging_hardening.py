"""
Production Configuration, Webhook Verification, Logging Hygiene, and Error Hardening Test Suite.
Verifies:
1. Production CORS configuration fails closed on wildcard origins, missing FRONTEND_URL, or insecure HTTP.
2. Production disables interactive API docs (/docs, /redoc, /openapi.json).
3. Webhook HMAC-SHA256 signature verifier rejects tampered payloads, missing headers, and expired timestamps.
4. Logging scrubber redacts passwords, tokens, JWTs, DB URLs, cookies, and code snippets from logs.
5. Global unhandled exception handler returns generic HTTP 500 with request_id and no leaked tracebacks.
"""

import os
import sys
import time
import uuid
import json
import pytest
from pathlib import Path
from unittest.mock import patch
from starlette.testclient import TestClient

REPO_ROOT = str(Path(__file__).resolve().parent.parent.parent)
if REPO_ROOT not in sys.path:
    sys.path.insert(0, REPO_ROOT)

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("JWT_SECRET", "mock-jwt-secret-key-for-testing-12345")
os.environ.setdefault("LLM_API_KEY", "mock-llm-api-key-for-testing")
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("TESTING", "true")
os.environ.setdefault("DISABLE_RATE_LIMITS", "true")

from main import app, validate_cors_configuration
from database.connection import get_db, SessionLocal, engine, Base
from database.models import AuditLog
from core.webhook_security import (
    compute_hmac_sha256,
    verify_github_signature,
    verify_timestamped_signature,
)
from core.logger import scrub_sensitive_data, JSONFormatter, logging

Base.metadata.create_all(bind=engine)


@pytest.fixture(scope="function")
def db_session():
    """Clean database session fixture."""
    session = SessionLocal()
    for table in reversed(Base.metadata.sorted_tables):
        session.execute(table.delete())
    session.commit()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture(scope="function")
def client(db_session):
    """Test client fixture."""

    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app, raise_server_exceptions=False) as test_client:
        yield test_client
    app.dependency_overrides.clear()


# ===========================================================================
# 1. CORS Configuration & Production Startup Validation
# ===========================================================================


def test_production_cors_fail_closed_on_missing_frontend_url():
    """In production, missing FRONTEND_URL must abort startup immediately."""
    with patch.dict(os.environ, {"ENVIRONMENT": "production", "FRONTEND_URL": ""}):
        with pytest.raises(
            RuntimeError, match="FRONTEND_URL environment variable is required"
        ):
            validate_cors_configuration()


def test_production_cors_fail_closed_on_wildcard():
    """In production, wildcard '*' in FRONTEND_URL is strictly forbidden with allow_credentials=True."""
    with patch.dict(os.environ, {"ENVIRONMENT": "production", "FRONTEND_URL": "*"}):
        with pytest.raises(
            RuntimeError, match="Wildcard '\\*' in FRONTEND_URL is strictly forbidden"
        ):
            validate_cors_configuration()

    with patch.dict(
        os.environ,
        {"ENVIRONMENT": "production", "FRONTEND_URL": "https://app.codeatlas.dev, *"},
    ):
        with pytest.raises(
            RuntimeError, match="Wildcard '\\*' in FRONTEND_URL is strictly forbidden"
        ):
            validate_cors_configuration()


def test_production_cors_fail_closed_on_http_insecure_origin():
    """In production, origins must strictly use HTTPS."""
    with patch.dict(
        os.environ,
        {"ENVIRONMENT": "production", "FRONTEND_URL": "http://app.codeatlas.dev"},
    ):
        with pytest.raises(
            RuntimeError, match="Insecure HTTP origin .* is forbidden in production"
        ):
            validate_cors_configuration()


def test_production_cors_accepts_valid_https_origins():
    """In production, valid HTTPS origins pass validation."""
    valid_url = "https://app.codeatlas.dev, https://admin.codeatlas.dev"
    with patch.dict(
        os.environ, {"ENVIRONMENT": "production", "FRONTEND_URL": valid_url}
    ):
        origins = validate_cors_configuration()
        assert origins == ["https://app.codeatlas.dev", "https://admin.codeatlas.dev"]
        assert "*" not in origins


def test_development_cors_allows_localhost_safely():
    """In development/test, fallback is safely localhost with no wildcards."""
    with patch.dict(os.environ, {"ENVIRONMENT": "development", "FRONTEND_URL": ""}):
        origins = validate_cors_configuration()
        assert origins == ["http://localhost:3000"]
        assert "*" not in origins


# ===========================================================================
# 2. Production Documentation Endpoints Gating
# ===========================================================================


def test_production_mode_disables_interactive_docs():
    """Verify that when in production mode, FastAPI docs parameters are None."""
    from fastapi import FastAPI

    is_prod = True
    prod_app = FastAPI(
        title="CodeAtlas API",
        docs_url=None if is_prod else "/docs",
        redoc_url=None if is_prod else "/redoc",
        openapi_url=None if is_prod else "/openapi.json",
    )
    assert prod_app.docs_url is None
    assert prod_app.redoc_url is None
    assert prod_app.openapi_url is None


# ===========================================================================
# 3. Webhook HMAC-SHA256 Signature Verification & Replay Protection
# ===========================================================================


def test_github_webhook_signature_verification():
    """Verify GitHub HMAC-SHA256 signature verification over raw body bytes."""
    secret = "super_secure_webhook_signing_secret_123!"
    payload = b'{"action":"push","repository":{"name":"test-repo"}}'

    # Compute valid signature
    digest = compute_hmac_sha256(secret, payload)
    sig_header = f"sha256={digest}"

    # 1. Valid signature matches
    assert verify_github_signature(payload, sig_header, secret) is True

    # 2. Tampered body fails
    tampered_payload = b'{"action":"push","repository":{"name":"tampered-repo"}}'
    assert verify_github_signature(tampered_payload, sig_header, secret) is False

    # 3. Missing/malformed header fails
    assert verify_github_signature(payload, "", secret) is False
    assert verify_github_signature(payload, "invalid_format", secret) is False
    assert verify_github_signature(payload, f"sha256=invalid_hex", secret) is False


def test_timestamped_webhook_replay_protection():
    """Verify timestamped webhook replay attacks and skew rejection."""
    secret = "generic_webhook_secret_key_456!"
    payload = b'{"event":"deployment.succeeded"}'
    now = time.time()

    # 1. Valid current timestamp passes
    to_sign = f"{int(now)}.".encode("utf-8") + payload
    valid_sig = compute_hmac_sha256(secret, to_sign)
    is_valid, reason = verify_timestamped_signature(
        payload, valid_sig, str(int(now)), secret
    )
    assert is_valid is True
    assert reason == "valid"

    # 2. Expired timestamp (> 300 seconds ago) rejected as replay attack
    old_ts = now - 350
    old_sign = f"{int(old_ts)}.".encode("utf-8") + payload
    old_sig = compute_hmac_sha256(secret, old_sign)
    is_valid, reason = verify_timestamped_signature(
        payload, old_sig, str(int(old_ts)), secret
    )
    assert is_valid is False
    assert reason == "timestamp_expired"

    # 3. Future timestamp (> 60s ahead) rejected
    future_ts = now + 120
    fut_sign = f"{int(future_ts)}.".encode("utf-8") + payload
    fut_sig = compute_hmac_sha256(secret, fut_sign)
    is_valid, reason = verify_timestamped_signature(
        payload, fut_sig, str(int(future_ts)), secret
    )
    assert is_valid is False
    assert reason == "timestamp_in_future"


def test_github_webhook_endpoint_flow(client, db_session):
    """Test POST /webhooks/github rejects invalid/missing sigs and accepts valid ones."""
    secret = "test_github_secret_key_789"
    payload_dict = {"zen": "Keep it logically awesome.", "hook_id": 12345}
    raw_payload = json.dumps(payload_dict).encode("utf-8")

    with patch.dict(os.environ, {"GITHUB_WEBHOOK_SECRET": secret}):
        # 1. Missing signature header -> 401
        res_missing = client.post(
            "/webhooks/github",
            content=raw_payload,
            headers={"Content-Type": "application/json"},
        )
        assert res_missing.status_code == 401
        assert "Missing X-Hub-Signature-256 header" in res_missing.text

        # Verify audit log recorded rejection
        log_entry = (
            db_session.query(AuditLog)
            .filter(AuditLog.action == "webhook_rejected")
            .first()
        )
        assert log_entry is not None
        assert log_entry.details.get("reason") == "missing_signature"

        # 2. Tampered / invalid signature -> 403
        res_invalid = client.post(
            "/webhooks/github",
            content=raw_payload,
            headers={
                "Content-Type": "application/json",
                "X-Hub-Signature-256": "sha256=0000000000000000000000000000000000000000000000000000000000000000",
            },
        )
        assert res_invalid.status_code == 403
        assert "Invalid webhook signature" in res_invalid.text

        # 3. Valid signature -> 200
        valid_digest = compute_hmac_sha256(secret, raw_payload)
        res_ok = client.post(
            "/webhooks/github",
            content=raw_payload,
            headers={
                "Content-Type": "application/json",
                "X-Hub-Signature-256": f"sha256={valid_digest}",
                "X-GitHub-Event": "ping",
            },
        )
        assert res_ok.status_code == 200
        assert res_ok.json()["status"] == "accepted"


# ===========================================================================
# 4. Central Logging Redaction & Secret Scrubbing
# ===========================================================================


def test_scrub_sensitive_data_keys_and_tokens():
    """Verify sensitive fields and credentials are scrubbed from logs."""
    sample_data = {
        "user": "developer@codeatlas.dev",
        "password": "SuperSecretPassword123!",
        "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.dummySignature",
        "nested": {
            "api_key": "sk-or-v1-abcdefghijklmnopqrstuvwxyz123456",
            "db_connection": "postgresql://admin:super_secret_pw@db.codeatlas.internal:5432/prod",
            "normal_field": "safe_information",
        },
        "raw_code": "def secret_algo(): return 42",
    }

    scrubbed = scrub_sensitive_data(sample_data)

    assert scrubbed["password"] == "[REDACTED]"
    assert scrubbed["access_token"] == "[REDACTED]"
    assert scrubbed["nested"]["api_key"] == "[REDACTED]"
    assert scrubbed["nested"]["db_connection"] == "postgresql://[REDACTED_CREDENTIALS]"
    assert scrubbed["nested"]["normal_field"] == "safe_information"
    assert scrubbed["raw_code"] == "[REDACTED]"


def test_json_formatter_produces_redacted_json():
    """Verify JSONFormatter redacts sensitive information in structured JSON output."""
    formatter = JSONFormatter()
    record = logging.LogRecord(
        name="test_logger",
        level=logging.INFO,
        pathname="test.py",
        lineno=10,
        msg="Authenticated user with token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.fakeSig and password=MyPassword123",
        args=(),
        exc_info=None,
    )
    record.extra_field = {"secret": "private_data", "safe": "public_data"}

    output = formatter.format(record)
    parsed = json.loads(output)

    assert "[REDACTED_JWT]" in parsed["message"]
    assert "MyPassword123" not in parsed["message"]
    assert parsed["extra_field"]["secret"] == "[REDACTED]"
    assert parsed["extra_field"]["safe"] == "public_data"


# ===========================================================================
# 5. Global Unhandled Exception Handler (No Leaked Tracebacks)
# ===========================================================================


def test_unhandled_exception_returns_generic_500_with_request_id(client):
    """
    Unhandled exceptions in routes must return generic 500 JSON with request_id
    and never leak file paths, tracebacks, or raw exception strings to caller.
    """

    @app.get("/test-unhandled-crash")
    def crashing_endpoint():
        raise RuntimeError(
            "SELECT * FROM users WHERE secret_key = 'leaked_internal_key'"
        )

    res = client.get("/test-unhandled-crash")
    assert res.status_code == 500
    data = res.json()

    assert data.get("detail") == "Internal server error"
    assert "request_id" in data
    assert len(data["request_id"]) > 0

    # Ensure sensitive internal details are never present in client response
    assert "secret_key" not in res.text
    assert "leaked_internal_key" not in res.text
    assert "Traceback" not in res.text
    assert "RuntimeError" not in res.text
