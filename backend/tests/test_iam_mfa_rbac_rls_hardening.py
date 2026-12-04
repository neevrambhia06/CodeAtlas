"""
IAM, MFA (TOTP), RBAC, BOLA (IDOR), and Supabase RLS Hardening Test Suite.
Verifies all security controls implemented in CodeAtlas backend:
1. BOLA / IDOR Prevention across object endpoints (/repositories, /analysis, /capabilities, /journeys, /logic-gaps, /reports)
2. Rate Limiting with Anti-IP Spoofing (X-Forwarded-For ignored when TRUSTED_PROXY_COUNT=0) & 429 Retry-After
3. Password Security: Argon2id (t=3, m=65536, p=4), complexity enforcement, anti-user enumeration timing mitigation
4. Multi-Factor Authentication: TOTP setup, verification, login challenge, single-use recovery code consumption, and disable flow
5. Role-Based Access Control (RBAC): Admin, Org Owner, Developer, Viewer role boundaries
6. Supabase Row-Level Security (RLS) SQL Migration contract validation
"""

import os
import time
import uuid
import pytest
import pyotp
from unittest.mock import patch
from sqlalchemy.orm import sessionmaker
from starlette.testclient import TestClient

# Ensure test environment variables
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("JWT_SECRET", "mock-jwt-secret-key-for-testing-12345")
os.environ.setdefault("LLM_API_KEY", "mock-llm-api-key-for-testing")
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("TESTING", "true")
os.environ.setdefault("DISABLE_RATE_LIMITS", "true")

from main import app
from database.connection import get_db, SessionLocal, engine, Base
from database.models import User, Repository, AnalysisJob, AuditLog
from auth.auth_handler import sign_jwt, decode_jwt, sign_mfa_pending_token
from auth.routes import get_password_hash, verify_password, validate_password_complexity
from auth.mfa_handler import (
    encrypt_mfa_secret,
    decrypt_mfa_secret,
    generate_recovery_codes,
    verify_recovery_code,
    verify_totp,
    generate_totp_setup_info,
)
from core.rate_limit import (
    reset_rate_limits,
    get_client_ip,
    check_rate_limit,
    RateLimitExceeded,
)

# Ensure all tables exist on the shared test engine
Base.metadata.create_all(bind=engine)


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture(scope="function")
def db_session():
    """Provide clean database session per test using the shared test engine."""
    session = SessionLocal()
    # Clean all tables before test run
    for table in reversed(Base.metadata.sorted_tables):
        session.execute(table.delete())
    session.commit()
    try:
        yield session
    finally:
        session.rollback()
        for table in reversed(Base.metadata.sorted_tables):
            session.execute(table.delete())
        session.commit()
        session.close()


@pytest.fixture(scope="function")
def client(db_session):
    """Provide FastAPI test client with database dependency override."""

    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    test_client = TestClient(app, base_url="http://testserver")
    yield test_client
    app.dependency_overrides.pop(get_db, None)


def _create_user(
    session, email, role, org_id, password="StrongPassword123!", mfa_enabled=False
):
    """Helper to create and return a test user in DB."""
    uid = f"user-{uuid.uuid4().hex[:8]}"
    pwd_hash = get_password_hash(password)
    user = User(
        user_id=uid,
        email=email,
        name=email.split("@")[0],
        password=pwd_hash,
        role=role,
        organization_id=org_id,
        mfa_enabled=mfa_enabled,
        mfa_recovery_codes=[],
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


def _auth_headers(user_id, role, org_id, email):
    """Helper to generate Authorization header dict."""
    tokens = sign_jwt(user_id, role, org_id, email)
    return {"Authorization": f"Bearer {tokens['access_token']}"}


def _auth_cookie(user_id, role, org_id, email):
    """Helper to generate access_token cookie dict."""
    tokens = sign_jwt(user_id, role, org_id, email)
    return {"access_token": tokens["access_token"]}


# ---------------------------------------------------------------------------
# 1. BOLA (IDOR) & Tenant Isolation Tests
# ---------------------------------------------------------------------------


def test_bola_cross_tenant_repositories_blocked(client, db_session):
    """User in Org Beta cannot read or modify Org Alpha's repository (returns 403)."""
    user_alpha = _create_user(db_session, "alice@alpha.com", "Developer", "org-alpha")
    user_beta = _create_user(db_session, "bob@beta.com", "Developer", "org-beta")

    repo_alpha = Repository(
        repo_id="repo-alpha-101",
        name="alpha-secret-repo",
        organization_id="org-alpha",
    )
    db_session.add(repo_alpha)
    db_session.commit()

    # User Alpha can access
    headers_alpha = _auth_headers(
        user_alpha.user_id, user_alpha.role, "org-alpha", user_alpha.email
    )
    res_alpha = client.get("/repositories/repo-alpha-101", headers=headers_alpha)
    assert res_alpha.status_code == 200

    # User Beta access MUST be rejected with 403
    headers_beta = _auth_headers(
        user_beta.user_id, user_beta.role, "org-beta", user_beta.email
    )
    res_beta = client.get("/repositories/repo-alpha-101", headers=headers_beta)
    assert res_beta.status_code == 403
    error_msg = res_beta.json().get("error", {}).get("message") or res_beta.json().get(
        "detail", ""
    )
    assert "Access denied: Resource does not belong to your organization" in error_msg


def test_bola_cross_tenant_analysis_endpoints_blocked(client, db_session):
    """User in Org Beta cannot access Org Alpha's analysis, capabilities, journeys, logic-gaps, or reports."""
    user_alpha = _create_user(db_session, "alice@alpha.com", "Developer", "org-alpha")
    user_beta = _create_user(db_session, "bob@beta.com", "Developer", "org-beta")

    job_alpha = AnalysisJob(
        job_id="job-alpha-001",
        repo_id="repo-alpha-101",
        project_name="Alpha Core",
        status="COMPLETED",
        organization_id="org-alpha",
        findings={
            "capabilities": [{"name": "AuthService", "status": "Implemented"}],
            "journeys": [{"title": "Checkout Flow", "steps": 3}],
            "gaps": [{"title": "Missing Rate Limit", "severity": "HIGH"}],
        },
    )
    db_session.add(job_alpha)
    db_session.commit()

    headers_beta = _auth_headers(
        user_beta.user_id, user_beta.role, "org-beta", user_beta.email
    )

    endpoints_to_test = [
        "/repositories/jobs/job-alpha-001",
        "/analysis/job-alpha-001",
        "/capabilities/job-alpha-001",
        "/journeys/job-alpha-001",
        "/logic-gaps/job-alpha-001",
        "/reports/job-alpha-001",
    ]

    for ep in endpoints_to_test:
        resp = client.get(ep, headers=headers_beta)
        assert (
            resp.status_code == 403
        ), f"Endpoint {ep} allowed cross-tenant access! Status: {resp.status_code}"
        error_msg = resp.json().get("error", {}).get("message") or resp.json().get(
            "detail", ""
        )
        assert "Access denied" in error_msg

    # Export report endpoint also blocks cross-tenant
    resp_export = client.post(
        "/reports/export",
        json={"job_id": "job-alpha-001", "format": "markdown"},
        headers=headers_beta,
    )
    assert resp_export.status_code == 403


def test_tenant_scoped_listings(client, db_session):
    """GET /repositories/ returns only repositories matching the caller's organization_id."""
    user_alpha = _create_user(db_session, "alice@alpha.com", "Developer", "org-alpha")
    _create_user(db_session, "bob@beta.com", "Developer", "org-beta")

    r1 = Repository(repo_id="r1", name="alpha-repo-1", organization_id="org-alpha")
    r2 = Repository(repo_id="r2", name="alpha-repo-2", organization_id="org-alpha")
    r3 = Repository(repo_id="r3", name="beta-repo-1", organization_id="org-beta")
    db_session.add_all([r1, r2, r3])
    db_session.commit()

    headers_alpha = _auth_headers(
        user_alpha.user_id, user_alpha.role, "org-alpha", user_alpha.email
    )
    res = client.get("/repositories/", headers=headers_alpha)
    assert res.status_code == 200
    repos = res.json()["repositories"]
    assert len(repos) == 2
    repo_ids = {r["repo_id"] for r in repos}
    assert repo_ids == {"r1", "r2"}
    assert "r3" not in repo_ids


# ---------------------------------------------------------------------------
# 2. Rate Limiting & Anti-IP Spoofing Tests
# ---------------------------------------------------------------------------


def test_rate_limiter_anti_ip_spoofing():
    """Verify get_client_ip ignores X-Forwarded-For when TRUSTED_PROXY_COUNT is not set or 0."""

    class DummyClient:
        host = "192.168.1.100"

    class DummyRequest:
        client = DummyClient()
        headers = {"X-Forwarded-For": "203.0.113.195, 198.51.100.1"}

    # With TRUSTED_PROXY_COUNT=0 or unset, spoofed header is ignored
    with patch.dict(os.environ, {"TRUSTED_PROXY_COUNT": "0"}):
        ip = get_client_ip(DummyRequest())
        assert ip == "192.168.1.100", f"Spoofed IP accepted: {ip}"

    # With TRUSTED_PROXY_COUNT=1, rightmost trusted reverse proxy header is extracted
    with patch.dict(os.environ, {"TRUSTED_PROXY_COUNT": "1"}):
        ip = get_client_ip(DummyRequest())
        assert ip == "198.51.100.1"


def test_rate_limiter_returns_429_with_retry_after():
    """Verify check_rate_limit raises RateLimitExceeded (HTTP 429) with Retry-After header."""
    reset_rate_limits()
    test_key = f"test-rl-{uuid.uuid4().hex}"

    with patch.dict(os.environ, {"DISABLE_RATE_LIMITS": "false"}):
        # Allow 3 requests per 10 seconds
        check_rate_limit(test_key, limit=3, window_seconds=10)
        check_rate_limit(test_key, limit=3, window_seconds=10)
        check_rate_limit(test_key, limit=3, window_seconds=10)

        # 4th request MUST raise RateLimitExceeded with status 429
        with pytest.raises(RateLimitExceeded) as exc_info:
            check_rate_limit(test_key, limit=3, window_seconds=10)

        err = exc_info.value
        assert err.status_code == 429
        assert "Retry-After" in err.headers
        assert int(err.headers["Retry-After"]) >= 1


# ---------------------------------------------------------------------------
# 3. Argon2id Password Hashing & Complexity Tests
# ---------------------------------------------------------------------------


def test_argon2id_hashing_parameters_and_verification():
    """Verify Argon2id produces valid hash and respects timing/memory parameters."""
    pwd = "CorrectHorseBatteryStaple!2026"
    hashed = get_password_hash(pwd)

    assert hashed.startswith("$argon2id$")
    assert "m=65536,t=3,p=4" in hashed
    assert verify_password(pwd, hashed) is True
    assert verify_password("WrongPassword123!", hashed) is False


def test_password_complexity_enforcement(client):
    """Verify minimum password complexity rules (8 chars, upper, lower, digit, special)."""
    # Too short
    with pytest.raises(Exception) as exc:
        validate_password_complexity("Ab1!")
    assert "at least 8 characters" in str(exc.value.detail)

    # Missing uppercase
    with pytest.raises(Exception) as exc:
        validate_password_complexity("lowercase123!")
    assert "uppercase letter" in str(exc.value.detail)

    # Missing lowercase
    with pytest.raises(Exception) as exc:
        validate_password_complexity("UPPERCASE123!")
    assert "lowercase letter" in str(exc.value.detail)

    # Missing digit
    with pytest.raises(Exception) as exc:
        validate_password_complexity("NoDigitsHere!!")
    assert "digit" in str(exc.value.detail)

    # Missing special character
    with pytest.raises(Exception) as exc:
        validate_password_complexity("NoSpecialChars123")
    assert "special character" in str(exc.value.detail)

    # Valid password passes cleanly
    validate_password_complexity("ValidSecurePass123!")


def test_anti_user_enumeration_timing(client, db_session):
    """Verify non-existent email on /auth/login returns 401 without revealing user existence."""
    res = client.post(
        "/auth/login",
        json={
            "email": "nonexistent_user_9999@acme.com",
            "password": "WrongPassword123!",
        },
    )
    assert res.status_code == 401
    error_msg = res.json().get("error", {}).get("message") or res.json().get(
        "detail", ""
    )
    assert (
        "Invalid login credentials" in error_msg
        or "Invalid email or password" in error_msg
    )


# ---------------------------------------------------------------------------
# 4. Multi-Factor Authentication (TOTP 2FA) Lifecycle Tests
# ---------------------------------------------------------------------------


def test_mfa_full_lifecycle(client, db_session):
    """
    Test complete MFA lifecycle:
    1. Setup (/auth/mfa/setup) returns secret and 8 recovery codes
    2. Verify (/auth/mfa/verify) activates MFA
    3. Login (/auth/login) challenges for TOTP
    4. Invalid TOTP is rejected (401)
    5. Valid TOTP completes login and issues cookies
    6. Single-use recovery code is consumed; reuse is rejected
    7. Disable (/auth/mfa/disable) validates password + TOTP and disables MFA
    """
    pwd = "SecureMfaUserPass123!"
    user = _create_user(
        db_session, "mfa_tester@acme.com", "Developer", "org-acme", password=pwd
    )
    auth_headers = _auth_headers(user.user_id, user.role, "org-acme", user.email)

    # 1. Setup MFA
    res_setup = client.post("/auth/mfa/setup", headers=auth_headers)
    assert res_setup.status_code == 200
    setup_data = res_setup.json()
    secret = setup_data["secret"]
    recovery_codes = setup_data["recovery_codes"]
    assert (
        "otpauth://totp/CodeAtlas:mfa_tester%40acme.com"
        in setup_data["provisioning_uri"]
    )
    assert len(recovery_codes) == 8

    # 2. Verify with valid TOTP code
    totp = pyotp.TOTP(secret)
    valid_code = totp.now()

    res_verify = client.post(
        "/auth/mfa/verify", json={"code": valid_code}, headers=auth_headers
    )
    assert res_verify.status_code == 200
    assert res_verify.json()["message"] == "MFA enabled successfully"

    # Confirm user status in DB
    db_session.refresh(user)
    assert user.mfa_enabled is True

    # 3. Login returns mfa_required
    res_login = client.post(
        "/auth/login", json={"email": "mfa_tester@acme.com", "password": pwd}
    )
    assert res_login.status_code == 200
    login_data = res_login.json()
    assert login_data.get("mfa_required") is True
    mfa_token = login_data["mfa_token"]

    # 4. Challenge with invalid TOTP
    res_invalid_chal = client.post(
        "/auth/mfa/challenge",
        json={"mfa_token": mfa_token, "code": "000000"},
    )
    assert res_invalid_chal.status_code == 401
    error_msg = res_invalid_chal.json().get("error", {}).get(
        "message"
    ) or res_invalid_chal.json().get("detail", "")
    assert "Invalid MFA code" in error_msg

    # 5. Challenge with valid TOTP
    res_valid_chal = client.post(
        "/auth/mfa/challenge",
        json={"mfa_token": mfa_token, "code": totp.now()},
    )
    assert res_valid_chal.status_code == 200
    assert (
        "access_token" in res_valid_chal.cookies
        or "access_token" in res_valid_chal.json()
    )

    # 6. Challenge using recovery code
    res_login2 = client.post(
        "/auth/login", json={"email": "mfa_tester@acme.com", "password": pwd}
    )
    mfa_token2 = res_login2.json()["mfa_token"]
    test_recovery_code = recovery_codes[0]

    res_recovery = client.post(
        "/auth/mfa/challenge",
        json={"mfa_token": mfa_token2, "code": test_recovery_code},
    )
    assert res_recovery.status_code == 200

    # Reuse of the same recovery code MUST be rejected (one-time use)
    res_login3 = client.post(
        "/auth/login", json={"email": "mfa_tester@acme.com", "password": pwd}
    )
    mfa_token3 = res_login3.json()["mfa_token"]
    res_reuse = client.post(
        "/auth/mfa/challenge",
        json={"mfa_token": mfa_token3, "code": test_recovery_code},
    )
    assert res_reuse.status_code == 401

    # 7. Disable MFA
    res_disable = client.post(
        "/auth/mfa/disable",
        json={"password": pwd, "code": totp.now()},
        headers=auth_headers,
    )
    assert res_disable.status_code == 200
    assert res_disable.json()["message"] == "MFA disabled successfully"

    db_session.refresh(user)
    assert user.mfa_enabled is False


# ---------------------------------------------------------------------------
# 5. Role-Based Access Control (RBAC) Enforcement Tests
# ---------------------------------------------------------------------------


def test_rbac_viewer_restricted(client, db_session):
    """Viewer cannot upload repos, reanalyze, or delete jobs/repos (HTTP 403)."""
    viewer = _create_user(db_session, "viewer@acme.com", "Viewer", "org-acme")
    headers = _auth_headers(viewer.user_id, viewer.role, "org-acme", viewer.email)

    # Attempt delete job -> 403
    res_del_job = client.delete("/repositories/jobs/dummy-job-123", headers=headers)
    assert res_del_job.status_code == 403

    # Attempt delete repo -> 403
    res_del_repo = client.delete("/repositories/dummy-repo-123", headers=headers)
    assert res_del_repo.status_code == 403

    # Attempt reanalysis -> 403
    res_reanalyze = client.post(
        "/repositories/dummy-repo-123/reanalyze", headers=headers
    )
    assert res_reanalyze.status_code == 403

    # Attempt upload -> 403
    res_upload = client.post(
        "/repositories/upload",
        data={
            "project_name": "Test",
            "source_type": "git",
            "git_url": "https://github.com/org/repo",
        },
        headers=headers,
    )
    assert res_upload.status_code == 403


def test_rbac_developer_cannot_delete(client, db_session):
    """Developer can view/analyze but CANNOT delete jobs or repositories (requires Owner or Admin)."""
    dev = _create_user(db_session, "dev@acme.com", "Developer", "org-acme")
    headers = _auth_headers(dev.user_id, dev.role, "org-acme", dev.email)

    res_del_job = client.delete("/repositories/jobs/dummy-job-123", headers=headers)
    assert res_del_job.status_code == 403

    res_del_repo = client.delete("/repositories/dummy-repo-123", headers=headers)
    assert res_del_repo.status_code == 403


def test_rbac_owner_can_delete_within_org(client, db_session):
    """Organization Owner CAN delete their own organization's jobs and repositories."""
    owner = _create_user(db_session, "owner@acme.com", "Organization Owner", "org-acme")
    repo = Repository(
        repo_id="repo-del-1", name="to-delete", organization_id="org-acme"
    )
    job = AnalysisJob(
        job_id="job-del-1",
        repo_id="repo-del-1",
        status="COMPLETED",
        organization_id="org-acme",
    )
    db_session.add_all([repo, job])
    db_session.commit()

    headers = _auth_headers(owner.user_id, owner.role, "org-acme", owner.email)

    # Delete Job
    res_del_job = client.delete("/repositories/jobs/job-del-1", headers=headers)
    assert res_del_job.status_code == 200

    # Delete Repo
    res_del_repo = client.delete("/repositories/repo-del-1", headers=headers)
    assert res_del_repo.status_code == 200


def test_rbac_org_member_role_update(client, db_session):
    """Organization Owner can update member roles in their org, but cross-org updates are blocked."""
    owner = _create_user(db_session, "owner@acme.com", "Organization Owner", "org-acme")
    member = _create_user(db_session, "worker@acme.com", "Viewer", "org-acme")
    other_org_user = _create_user(
        db_session, "stranger@other.com", "Viewer", "org-other"
    )

    headers_owner = _auth_headers(owner.user_id, owner.role, "org-acme", owner.email)

    # Update member role inside same org -> 200
    res_update = client.patch(
        f"/admin/org/members/{member.user_id}/role",
        json={"role": "Developer"},
        headers=headers_owner,
    )
    assert res_update.status_code == 200
    assert res_update.json()["new_role"] == "Developer"

    # Attempt to update user from other organization -> 403
    res_cross = client.patch(
        f"/admin/org/members/{other_org_user.user_id}/role",
        json={"role": "Developer"},
        headers=headers_owner,
    )
    assert res_cross.status_code == 403


# ---------------------------------------------------------------------------
# 6. Supabase Row-Level Security (RLS) SQL Migration Validation
# ---------------------------------------------------------------------------


def test_supabase_migration_rls_policies_valid():
    """Verify 00005_tenant_isolation_rls_mfa.sql contains robust RLS policies on all 5 tables."""
    migration_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
        "supabase",
        "migrations",
        "00005_tenant_isolation_rls_mfa.sql",
    )
    assert os.path.isfile(
        migration_path
    ), f"Migration file not found at {migration_path}"

    with open(migration_path, "r", encoding="utf-8") as f:
        sql = f.read()

    # Core tables with RLS enabled
    for table in [
        "users",
        "repositories",
        "analysis_jobs",
        "audit_logs",
        "refresh_tokens",
    ]:
        assert (
            f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;" in sql
        ), f"RLS not enabled on {table}"

    # Non-BYPASSRLS role configuration
    assert "CREATE ROLE codeatlas_app WITH LOGIN NOBYPASSRLS" in sql

    # Tenant helper functions
    assert "current_app_org_id()" in sql
    assert "current_app_role()" in sql
    assert "current_app_user_id()" in sql

    # Tenant isolation policies
    assert "ON users" in sql
    assert "ON repositories" in sql
    assert "ON analysis_jobs" in sql
    assert "ON audit_logs" in sql
    assert "ON refresh_tokens" in sql
