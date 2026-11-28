"""
Secret Management, Cryptographic Token Handling, and Credential Hardening Test Suite.
Verifies:
1. Fail-closed JWT secret validation & entropy enforcement (>= 32 bytes in production, rejects placeholders)
2. Dual-token key isolation: distinct signing keys for access vs. refresh tokens & token_type enforcement
3. Pure cookie authentication: suppression of raw JWTs in JSON bodies when COOKIE_ONLY_AUTH is enabled
4. Production migration & seed guards blocking unsafe migrations when ENVIRONMENT=production
5. Initial admin credential bootstrapping via BOOTSTRAP_ADMIN_* with must_change_password=True
6. Password rotation endpoint POST /auth/change-password clearing must_change_password
7. Automated client bundle secret scanning logic
"""

import os
import sys
import uuid
from pathlib import Path
import pytest
from unittest.mock import patch
from starlette.testclient import TestClient

# Ensure repository root is on sys.path for scripts importing
REPO_ROOT = str(Path(__file__).resolve().parent.parent.parent)
if REPO_ROOT not in sys.path:
    sys.path.insert(0, REPO_ROOT)

# Ensure test environment variables
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("JWT_SECRET", "mock-jwt-secret-key-for-testing-12345")
os.environ.setdefault("LLM_API_KEY", "mock-llm-api-key-for-testing")
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("TESTING", "true")
os.environ.setdefault("DISABLE_RATE_LIMITS", "true")

from main import app
from database.connection import get_db, SessionLocal, engine, Base
from database.models import User, AuditLog
from core.secret_validator import validate_secret_entropy, get_validated_jwt_secrets
from auth.auth_handler import sign_jwt, decode_jwt
from auth.bootstrap import bootstrap_admin_user
from auth.routes import get_password_hash, verify_password

# Ensure all tables exist on the shared test engine
Base.metadata.create_all(bind=engine)


@pytest.fixture(scope="function")
def db_session():
    """Provide a clean database session per test using the test SQLite database."""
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
    """Provide TestClient with override for get_db dependency."""
    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


# ===========================================================================
# 1. Fail-Closed JWT Secret Validation & Entropy Enforcement
# ===========================================================================

def test_validate_secret_entropy_production_fail_closed_on_missing():
    """In production, missing or empty secrets must fail closed immediately."""
    with patch.dict(os.environ, {"ENVIRONMENT": "production", "TESTING": "false"}):
        with pytest.raises(RuntimeError, match="is missing or empty"):
            validate_secret_entropy(None, "JWT_SECRET")

        with pytest.raises(RuntimeError, match="is missing or empty"):
            validate_secret_entropy("", "JWT_SECRET")


def test_validate_secret_entropy_production_fail_closed_on_placeholder():
    """In production, known weak development placeholders must be rejected."""
    placeholders = [
        "local_dev_jwt_secret_12345",
        "dev-secret",
        "secret",
        "changeme",
        "mock-jwt-secret-key-for-testing-12345",
    ]
    with patch.dict(os.environ, {"ENVIRONMENT": "production", "TESTING": "false"}):
        for p in placeholders:
            with pytest.raises(RuntimeError, match="matches a known insecure default"):
                validate_secret_entropy(p, "JWT_SECRET")


def test_validate_secret_entropy_production_fail_closed_on_low_entropy():
    """In production, secrets with less than 32 bytes (256 bits) must be rejected."""
    short_secret = "short_secret_only_24_bytes!"  # 27 bytes
    with patch.dict(os.environ, {"ENVIRONMENT": "production", "TESTING": "false"}):
        with pytest.raises(RuntimeError, match="insufficient entropy"):
            validate_secret_entropy(short_secret, "JWT_SECRET")


def test_validate_secret_entropy_production_passes_on_high_entropy():
    """In production, 256-bit (32+ bytes) secrets pass validation."""
    valid_secret = "a" * 32
    with patch.dict(os.environ, {"ENVIRONMENT": "production", "TESTING": "false"}):
        validated = validate_secret_entropy(valid_secret, "JWT_SECRET")
        assert validated == valid_secret


def test_validate_secret_entropy_test_env_allows_mock():
    """In test environment, mock secrets are permitted so test suites run smoothly."""
    with patch.dict(os.environ, {"ENVIRONMENT": "test", "TESTING": "true"}):
        validated = validate_secret_entropy("short-mock", "JWT_SECRET")
        assert validated == "short-mock"


def test_get_validated_jwt_secrets_derives_distinct_refresh_key():
    """When JWT_REFRESH_SECRET is not set, a distinct refresh key is cryptographically derived."""
    with patch.dict(os.environ, {"JWT_SECRET": "a" * 32}, clear=False):
        if "JWT_REFRESH_SECRET" in os.environ:
            del os.environ["JWT_REFRESH_SECRET"]
        access_sec, refresh_sec = get_validated_jwt_secrets()
        assert access_sec == "a" * 32
        assert refresh_sec != access_sec
        assert len(refresh_sec) >= 32


# ===========================================================================
# 2. Dual-Token Key Isolation & Token Type Enforcement
# ===========================================================================

def test_dual_token_distinct_signing_and_type_isolation():
    """
    Access tokens cannot be decoded as refresh tokens, and refresh tokens
    cannot be decoded as access tokens.
    """
    token_dict = sign_jwt("user-123", "Developer", "org-alpha", "dev@example.com")
    access_token = token_dict["access_token"]
    refresh_token = token_dict["refresh_token"]

    assert access_token != refresh_token

    # 1. Access token validates as access, fails as refresh
    decoded_access = decode_jwt(access_token, expected_type="access")
    assert decoded_access is not None
    assert decoded_access["user_id"] == "user-123"
    assert decoded_access["token_type"] == "access"
    assert "jti" in decoded_access

    failed_refresh = decode_jwt(access_token, expected_type="refresh")
    assert failed_refresh is None

    # 2. Refresh token validates as refresh, fails as access
    decoded_refresh = decode_jwt(refresh_token, expected_type="refresh")
    assert decoded_refresh is not None
    assert decoded_refresh["user_id"] == "user-123"
    assert decoded_refresh["token_type"] == "refresh"
    assert "jti" in decoded_refresh

    failed_access = decode_jwt(refresh_token, expected_type="access")
    assert failed_access is None


# ===========================================================================
# 3. Pure Cookie Authentication & Response Token Suppression
# ===========================================================================

def test_login_cookie_only_mode_suppresses_raw_tokens_in_json(client, db_session):
    """
    When COOKIE_ONLY_AUTH=true, login sets HttpOnly cookies and omits
    raw access_token from the JSON response body.
    """
    user_id = str(uuid.uuid4())
    pw_hash = get_password_hash("ValidPass123!")
    user = User(
        user_id=user_id,
        email="cookieuser@example.com",
        name="Cookie User",
        password=pw_hash,
        role="Developer",
        organization_id="org-test",
        consent_given=True,
    )
    db_session.add(user)
    db_session.commit()

    with patch.dict(os.environ, {"COOKIE_ONLY_AUTH": "true"}):
        res = client.post(
            "/auth/login",
            json={"email": "cookieuser@example.com", "password": "ValidPass123!"},
        )
        assert res.status_code == 200
        data = res.json()
        assert "access_token" not in data
        assert "token_type" not in data
        assert data["message"] == "Login successful"

        # Verify HttpOnly cookies are still set on the response
        assert "access_token" in res.cookies
        assert "refresh_token" in res.cookies
        assert "csrf_token" in res.cookies


def test_refresh_cookie_only_mode_suppresses_raw_tokens_in_json(client, db_session):
    """When COOKIE_ONLY_AUTH=true, /auth/refresh omits access_token from JSON body."""
    tokens = sign_jwt("user-cookie", "Developer", "org-test", "cookie@test.com")
    refresh_token = tokens["refresh_token"]

    with patch.dict(os.environ, {"COOKIE_ONLY_AUTH": "true"}):
        res = client.post(
            "/auth/refresh",
            cookies={"refresh_token": refresh_token},
        )
        assert res.status_code == 200
        data = res.json()
        assert "access_token" not in data
        assert data["message"] == "Token refreshed successfully"
        assert "access_token" in res.cookies


# ===========================================================================
# 4. Production Migration Guard
# ===========================================================================

def test_migration_script_production_guard():
    """scripts/migrate_to_firestore.py must fail if ENVIRONMENT=production."""
    from scripts.migrate_to_firestore import check_production_guard

    with patch.dict(os.environ, {"ENVIRONMENT": "production"}):
        with pytest.raises(RuntimeError, match="cannot be executed in production"):
            check_production_guard()

    with patch.dict(os.environ, {"ENVIRONMENT": "development"}):
        # Should not raise
        check_production_guard()


# ===========================================================================
# 5. Initial Admin Bootstrapping & Password Rotation
# ===========================================================================

def test_bootstrap_admin_sets_must_change_password(db_session):
    """Admin bootstrapping creates admin with Argon2id hash and must_change_password=True."""
    with patch.dict(
        os.environ,
        {
            "BOOTSTRAP_ADMIN_EMAIL": "superadmin@codeatlas.dev",
            "BOOTSTRAP_ADMIN_PASSWORD": "BootstrapSecurePassword123!",
        },
    ):
        admin = bootstrap_admin_user(db_session)
        assert admin is not None
        assert admin.email == "superadmin@codeatlas.dev"
        assert admin.role == "Admin"
        assert admin.must_change_password is True
        assert admin.password.startswith("$argon2id$")
        assert verify_password("BootstrapSecurePassword123!", admin.password)


def test_bootstrap_admin_rejects_weak_passwords(db_session):
    """Admin bootstrapping fails closed if bootstrap password is weak or default."""
    with patch.dict(
        os.environ,
        {
            "BOOTSTRAP_ADMIN_EMAIL": "admin@codeatlas.dev",
            "BOOTSTRAP_ADMIN_PASSWORD": "admin",
        },
    ):
        with pytest.raises(ValueError):
            bootstrap_admin_user(db_session)


def test_change_password_endpoint_flow(client, db_session):
    """
    POST /auth/change-password verifies current password, enforces complexity,
    updates hash, and clears must_change_password.
    Supports both token header authentication and cookie session with CSRF protection.
    """
    user_id = str(uuid.uuid4())
    pw_hash = get_password_hash("InitialPassword123!")
    user = User(
        user_id=user_id,
        email="changeuser@example.com",
        name="Change User",
        password=pw_hash,
        role="Developer",
        organization_id="org-test",
        must_change_password=True,
    )
    db_session.add(user)
    db_session.commit()

    tokens = sign_jwt(user_id, "Developer", "org-test", "changeuser@example.com")
    access_token = tokens["access_token"]
    csrf_token = "valid_csrf_token_hex_1234567890abcdef"
    req_headers = {
        "Authorization": f"Bearer {access_token}",
        "X-CSRF-Token": csrf_token,
        "Origin": "http://localhost:3000",
    }
    req_cookies = {
        "access_token": access_token,
        "csrf_token": csrf_token,
    }

    # 1. Invalid current password fails
    res_bad_current = client.post(
        "/auth/change-password",
        json={
            "current_password": "WrongPassword123!",
            "new_password": "BrandNewPassword456!",
        },
        headers=req_headers,
        cookies=req_cookies,
    )
    assert res_bad_current.status_code == 400
    err_msg = res_bad_current.json().get("error", {}).get("message", "") or res_bad_current.json().get("detail", "")
    assert "Invalid current password" in err_msg

    # 2. Weak new password fails complexity check
    res_weak = client.post(
        "/auth/change-password",
        json={
            "current_password": "InitialPassword123!",
            "new_password": "short",
        },
        headers=req_headers,
        cookies=req_cookies,
    )
    assert res_weak.status_code == 400
    err_weak = res_weak.json().get("error", {}).get("message", "") or res_weak.json().get("detail", "")
    assert "Password must be at least 8 characters long" in err_weak

    # 3. Successful password change
    res_ok = client.post(
        "/auth/change-password",
        json={
            "current_password": "InitialPassword123!",
            "new_password": "BrandNewPassword456!",
        },
        headers=req_headers,
        cookies=req_cookies,
    )
    assert res_ok.status_code == 200
    assert res_ok.json()["message"] == "Password changed successfully"

    # Verify database state
    db_session.refresh(user)
    assert user.must_change_password is False
    assert verify_password("BrandNewPassword456!", user.password)
    assert not verify_password("InitialPassword123!", user.password)


# ===========================================================================
# 6. Bundle Secret Scanner Verification
# ===========================================================================

def test_check_bundle_secrets_scanner():
    """Verify scripts/check_bundle_secrets.py detects forbidden secrets."""
    from scripts.check_bundle_secrets import scan_file
    import tempfile

    with tempfile.NamedTemporaryFile("w+", suffix=".ts", delete=False) as f:
        f.write('const API_KEY = "sk-or-v1-abcdefghijklmnopqrstuvwxyz123456";\n')
        f.flush()
        temp_path = Path(f.name)

    try:
        violations = scan_file(temp_path)
        assert len(violations) > 0
        assert any("OpenRouter API Key" in v for v in violations)
    finally:
        if temp_path.exists():
            temp_path.unlink()
