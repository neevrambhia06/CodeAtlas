"""
Comprehensive Test Suite for Privacy Controls, Rate Limiting, HTTP Security Headers, and Audit Logging.
Verifies compliance with India DPDP Act 2023 & GDPR Art. 17 requirements:
- Consent capture and timestamping on /auth/register
- DELETE /users/me complete cascade deletion and audit log anonymization
- Audit logging for all auth, repo uploads, role changes, and data deletions with IP and timestamp
- Redis/in-memory rate limiting with HTTP 429 and RFC-compliant Retry-After header
- Strict HTTP security headers (CSP, HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy)
"""

import os
import uuid
import time
import pytest
from fastapi.testclient import TestClient
from database.connection import get_db, SessionLocal, Base, engine
from database.models import User, Repository, AnalysisJob, AuditLog
from auth.auth_handler import sign_jwt
from auth.routes import get_password_hash
from core.rate_limit import reset_rate_limits
from main import app


@pytest.fixture
def db_session():
    """Create in-memory tables and yield session for isolated testing."""
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db_session):
    """Provide a TestClient connected to the in-memory database."""

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def make_headers(
    user_id: str, role: str = "Developer", org_id: str = "org-test", email: str = ""
) -> dict:
    tokens = sign_jwt(user_id=user_id, role=role, organization_id=org_id, email=email)
    return {"Authorization": f"Bearer {tokens['access_token']}"}


# ==============================================================================
# 1. Privacy & User Data Rights Tests (India DPDP Act & GDPR Aligned)
# ==============================================================================


class TestPrivacyAndDataRights:

    def test_register_requires_explicit_consent(self, client):
        """Registering without affirmative consent returns HTTP 400."""
        payload = {
            "name": "Consent Test User",
            "email": "no-consent@example.com",
            "password": "Password123!",
            "role": "Developer",
            "consent_given": False,  # Missing or false consent
        }
        res = client.post("/auth/register", json=payload)
        assert res.status_code == 400
        assert "consent" in res.text.lower()

    def test_register_stores_timestamped_consent(self, client, db_session):
        """Registering with affirmative consent stores consent flag and UTC timestamp."""
        payload = {
            "name": "Consent Success User",
            "email": "consent-success@example.com",
            "password": "Password123!",
            "role": "Developer",
            "consent_given": True,
            "consent_version": "v1.0",
        }
        res = client.post("/auth/register", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["consent_given"] is True

        user = (
            db_session.query(User)
            .filter(User.email == "consent-success@example.com")
            .first()
        )
        assert user is not None
        assert user.consent_given is True
        assert user.consent_timestamp is not None
        assert user.consent_version == "v1.0"

    def test_get_current_user_profile(self, client, db_session):
        """GET /users/me retrieves authenticated user profile and consent details."""
        user_id = str(uuid.uuid4())
        user = User(
            user_id=user_id,
            email="profile-check@example.com",
            name="Profile Tester",
            password=get_password_hash("Password123!"),
            role="Developer",
            organization_id="org-profile",
            consent_given=True,
            consent_version="v1.0",
        )
        db_session.add(user)
        db_session.commit()

        headers = make_headers(
            user_id, role="Developer", org_id="org-profile", email=user.email
        )
        res = client.get("/users/me", headers=headers)
        assert res.status_code == 200
        data = res.json()
        assert data["user_id"] == user_id
        assert data["email"] == "profile-check@example.com"
        assert data["consent_given"] is True

    def test_delete_account_and_all_data_cascades_cleanly(self, client, db_session):
        """
        DELETE /users/me permanently deletes user, owned repositories, and analysis jobs,
        while anonymizing past audit logs and recording an immutable data_deletion event.
        """
        user_id = str(uuid.uuid4())
        org_id = f"org-{uuid.uuid4().hex[:6]}"
        repo_id = f"repo-{uuid.uuid4().hex[:6]}"
        job_id = f"job-{uuid.uuid4().hex[:6]}"

        # 1. Seed user, repository, job, and previous audit log
        user = User(
            user_id=user_id,
            email="erasure-target@example.com",
            name="Erasure Subject",
            password=get_password_hash("Password123!"),
            role="Organization Owner",
            organization_id=org_id,
            consent_given=True,
        )
        repo = Repository(
            repo_id=repo_id,
            user_id=user_id,
            organization_id=org_id,
            name="Target Repo",
        )
        job = AnalysisJob(
            job_id=job_id,
            repo_id=repo_id,
            organization_id=org_id,
            project_name="Target Repo",
            status="COMPLETED",
        )
        prior_audit = AuditLog(
            user_id=user_id,
            action="login",
            organization_id=org_id,
            details={"email": "erasure-target@example.com"},
        )
        db_session.add_all([user, repo, job, prior_audit])
        db_session.commit()

        headers = make_headers(
            user_id, role="Organization Owner", org_id=org_id, email=user.email
        )

        # 2. Execute DELETE /users/me
        res = client.delete("/users/me", headers=headers)
        assert res.status_code == 200
        body = res.json()
        assert body["deleted_user_id"] == user_id
        assert body["deleted_repos_count"] == 1
        assert body["deleted_jobs_count"] == 1

        # 3. Verify permanent deletion of user, repo, and jobs
        assert db_session.query(User).filter(User.user_id == user_id).first() is None
        assert (
            db_session.query(Repository).filter(Repository.repo_id == repo_id).first()
            is None
        )
        assert (
            db_session.query(AnalysisJob).filter(AnalysisJob.job_id == job_id).first()
            is None
        )

        # 4. Verify previous audit log was anonymized
        updated_prior_audit = (
            db_session.query(AuditLog).filter(AuditLog.id == prior_audit.id).first()
        )
        assert updated_prior_audit.user_id != user_id
        assert "anonymized-" in updated_prior_audit.user_id
        assert updated_prior_audit.details.get("email") == "[ANONYMIZED_EMAIL]"

        # 5. Verify immutable data_deletion event was written
        deletion_log = (
            db_session.query(AuditLog)
            .filter(AuditLog.action == "data_deletion")
            .first()
        )
        assert deletion_log is not None
        assert deletion_log.details["status"] == "permanently_deleted"
        assert deletion_log.ip_address is not None


# ==============================================================================
# 2. Audit Logging Tests (Auth, Upload, Role Change, Deletion)
# ==============================================================================


class TestAuditLogging:

    def test_login_and_failed_login_audit_logs(self, client, db_session):
        """Failed and successful logins write audit log events with client IP."""
        user_id = str(uuid.uuid4())
        email = f"audit-test-{uuid.uuid4().hex[:6]}@example.com"
        user = User(
            user_id=user_id,
            email=email,
            password=get_password_hash("ValidPass123!"),
            role="Developer",
            organization_id="org-audit",
            consent_given=True,
        )
        db_session.add(user)
        db_session.commit()

        # Failed login attempt
        res_fail = client.post(
            "/auth/login",
            json={"email": email, "password": "WrongPassword!"},
            headers={"X-Forwarded-For": "203.0.113.195"},
        )
        assert res_fail.status_code == 401

        failed_log = (
            db_session.query(AuditLog)
            .filter(AuditLog.action == "failed_login")
            .order_by(AuditLog.id.desc())
            .first()
        )
        assert failed_log is not None
        assert failed_log.ip_address == "203.0.113.195"

        # Successful login
        res_ok = client.post(
            "/auth/login",
            json={"email": email, "password": "ValidPass123!"},
            headers={"X-Forwarded-For": "203.0.113.196"},
        )
        assert res_ok.status_code == 200

        success_log = (
            db_session.query(AuditLog)
            .filter(AuditLog.action == "login", AuditLog.user_id == user_id)
            .order_by(AuditLog.id.desc())
            .first()
        )
        assert success_log is not None
        assert success_log.ip_address == "203.0.113.196"

    def test_admin_role_change_logs_audit_event(self, client, db_session):
        """Admin updating user role writes role_change audit event with IP and old/new roles."""
        admin_id = str(uuid.uuid4())
        target_id = str(uuid.uuid4())

        admin = User(
            user_id=admin_id,
            email="admin@example.com",
            password=get_password_hash("AdminPass123!"),
            role="Admin",
            organization_id="org-admin",
            consent_given=True,
        )
        target = User(
            user_id=target_id,
            email="target@example.com",
            password=get_password_hash("UserPass123!"),
            role="Developer",
            organization_id="org-target",
            consent_given=True,
        )
        db_session.add_all([admin, target])
        db_session.commit()

        admin_headers = make_headers(admin_id, role="Admin", org_id="org-admin")
        admin_headers["X-Forwarded-For"] = "198.51.100.42"

        res = client.patch(
            f"/admin/users/{target_id}/role",
            headers=admin_headers,
            json={"role": "Organization Owner"},
        )
        assert res.status_code == 200
        assert res.json()["new_role"] == "Organization Owner"

        role_log = (
            db_session.query(AuditLog)
            .filter(AuditLog.action == "role_change")
            .order_by(AuditLog.id.desc())
            .first()
        )
        assert role_log is not None
        assert role_log.user_id == admin_id
        assert role_log.ip_address == "198.51.100.42"
        assert role_log.details["old_role"] == "Developer"
        assert role_log.details["new_role"] == "Organization Owner"


# ==============================================================================
# 3. Rate Limiting Tests (429 with Retry-After)
# ==============================================================================


class TestRateLimiting:

    def test_rate_limit_triggers_429_with_retry_after(self, client):
        """Exceeding endpoint rate limit returns HTTP 429 with RFC-compliant Retry-After header."""
        orig_disable = os.environ.get("DISABLE_RATE_LIMITS")
        try:
            # Enable rate limits for this test
            os.environ["DISABLE_RATE_LIMITS"] = "false"
            reset_rate_limits()

            client_ip = f"192.0.2.{uuid.uuid4().hex[:2]}"
            headers = {"X-Forwarded-For": client_ip}

            # /auth/register is configured with limit=5 per minute
            for _ in range(5):
                client.post("/auth/register", json={"name": "test"}, headers=headers)

            # 6th request should trigger HTTP 429
            res = client.post("/auth/register", json={"name": "test"}, headers=headers)
            assert res.status_code == 429
            assert "Retry-After" in res.headers
            assert int(res.headers["Retry-After"]) >= 1
            assert "Too Many Requests" in res.text

        finally:
            os.environ["DISABLE_RATE_LIMITS"] = orig_disable or "true"
            reset_rate_limits()


# ==============================================================================
# 4. HTTP Security Headers Tests
# ==============================================================================


class TestSecurityHeaders:

    def test_security_headers_present_on_responses(self, client):
        """Responses include CSP, HSTS, X-Content-Type-Options, X-Frame-Options, and Referrer-Policy."""
        res = client.get("/health")
        assert res.status_code == 200

        # Verify all mandatory security headers
        assert "Content-Security-Policy" in res.headers
        assert "default-src 'self'" in res.headers["Content-Security-Policy"]
        assert "frame-ancestors 'none'" in res.headers["Content-Security-Policy"]

        assert (
            res.headers.get("Strict-Transport-Security")
            == "max-age=31536000; includeSubDomains; preload"
        )
        assert res.headers.get("X-Content-Type-Options") == "nosniff"
        assert res.headers.get("X-Frame-Options") == "DENY"
        assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
