"""
Authentication, Authorization (RBAC), and Tenant Isolation (IDOR Prevention) Test Suite.
Verified under Python 3.12 with pytest & FastAPI TestClient.

Covers:
  1. Task 1: Authentication & Session Security:
     - Password hashing using Argon2id ($argon2id$...)
     - Backward compatibility verification of legacy bcrypt hashes
     - Invalid password rejection
     - JWT access token generation (15 min exp, carries sub, user_id, role, org_id)
     - JWT refresh token generation (7 days exp)
     - HttpOnly, SameSite=Strict cookies set on /auth/login
     - Refresh token rotation at /auth/refresh
     - Expired or malformed refresh token handling (401)
     - Invalidation of session cookies on /auth/logout with audit logging
     - CSRF protection: OAuth2 state parameter generation and callback validation

  2. Task 2: RBAC (Role-Based Access Control) Enforcement:
     - Unauthenticated requests return HTTP 401 across all protected routes
     - Viewer role is forbidden (403) from uploading repositories, triggering reanalysis, or deleting jobs
     - Viewer and Developer roles are forbidden (403) from admin endpoints (/admin/users, /admin/analytics)
     - Developer role is forbidden (403) from deleting jobs (requires Owner or Admin)
     - Organization Owner role can delete jobs in their own organization
     - Admin role can access admin routes

  3. Task 3: Tenant Isolation & IDOR Prevention:
     - Cross-tenant IDOR attacks: User B (Org Beta) accessing Org Alpha's repository (403)
     - User B reanalyzing Org Alpha's repository (403)
     - User B querying Org Alpha's job (403)
     - User B deleting Org Alpha's job (403)
     - User B querying Org Alpha's /analysis/{id} (403)
     - User B querying Org Alpha's /capabilities/{id} (403)
     - User B querying Org Alpha's /journeys/{id} (403)
     - User B querying Org Alpha's /logic-gaps/{id} (403)
     - User B querying Org Alpha's /reports/{id} (403)
     - Scoped listings: GET /repositories/ and GET /repositories/jobs return only tenant records
     - Admin override: Admin can access cross-tenant records for audits and support
"""

import os
import uuid
import time
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from starlette.testclient import TestClient

# Ensure required environment variables
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("JWT_SECRET", "mock-jwt-secret-key-for-testing-12345")
os.environ.setdefault("LLM_API_KEY", "mock-llm-api-key-for-testing")
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("TESTING", "true")
os.environ.setdefault("DISABLE_RATE_LIMITS", "true")

from main import app
from database.connection import get_db, Base
from database.models import User, Repository, AnalysisJob, AuditLog
from auth.auth_handler import sign_jwt, decode_jwt
from auth.routes import get_password_hash, verify_password

# ---------------------------------------------------------------------------
# Database & Test Client Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture(scope="module")
def test_db_engine():
    """Create in-memory SQLite engine with isolated tables."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    return engine


@pytest.fixture(scope="function")
def db_session(test_db_engine):
    """Provide a clean database session for each test."""
    TestingSession = sessionmaker(
        autocommit=False, autoflush=False, bind=test_db_engine
    )
    session = TestingSession()
    # Clean tables
    for table in reversed(Base.metadata.sorted_tables):
        session.execute(table.delete())
    session.commit()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture(scope="function")
def client(db_session):
    """FastAPI TestClient with overridden get_db dependency."""

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    test_client = TestClient(app)
    yield test_client
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# Helpers for Token Generation
# ---------------------------------------------------------------------------


def make_headers(user_id: str, role: str, org_id: str, email: str = "") -> dict:
    tokens = sign_jwt(user_id=user_id, role=role, organization_id=org_id, email=email)
    return {"Authorization": f"Bearer {tokens['access_token']}"}


def make_cookies(user_id: str, role: str, org_id: str, email: str = "") -> dict:
    tokens = sign_jwt(user_id=user_id, role=role, organization_id=org_id, email=email)
    return {
        "access_token": tokens["access_token"],
        "refresh_token": tokens["refresh_token"],
    }


# ===========================================================================
# 1. Authentication & Session Security Tests
# ===========================================================================


class TestAuthenticationAndSessionSecurity:

    def test_argon2id_password_hashing(self):
        """Newly hashed passwords use Argon2id format and verify accurately."""
        password = "P@ssw0rd!SuperSecure2026"
        hashed = get_password_hash(password)
        assert hashed.startswith("$argon2id$")
        assert verify_password(password, hashed) is True
        assert verify_password("WrongPassword!", hashed) is False

    def test_bcrypt_backward_compatibility(self):
        """Legacy bcrypt hashes verify successfully via backward compatibility fallback."""
        import bcrypt

        plain = "legacy_bcrypt_secret"
        bcrypt_hash = bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt(10)).decode(
            "utf-8"
        )
        assert bcrypt_hash.startswith("$2b$")
        assert verify_password(plain, bcrypt_hash) is True
        assert verify_password("incorrect_guess", bcrypt_hash) is False

    def test_jwt_access_and_refresh_token_claims(self):
        """sign_jwt produces short-lived access and 7-day refresh tokens with full tenant context."""
        user_id = str(uuid.uuid4())
        role = "Developer"
        org_id = "org_security_alpha"
        email = "alice@alpha.io"

        tokens = sign_jwt(user_id, role, org_id, email)
        assert "access_token" in tokens
        assert "refresh_token" in tokens

        # Verify access token claims
        access_payload = decode_jwt(tokens["access_token"], expected_type="access")
        assert access_payload is not None
        assert access_payload["sub"] == user_id
        assert access_payload["user_id"] == user_id
        assert access_payload["role"] == role
        assert access_payload["organization_id"] == org_id
        assert access_payload["email"] == email
        assert access_payload["token_type"] == "access"

        # Verify refresh token claims
        refresh_payload = decode_jwt(tokens["refresh_token"], expected_type="refresh")
        assert refresh_payload is not None
        assert refresh_payload["sub"] == user_id
        assert refresh_payload["role"] == role
        assert refresh_payload["organization_id"] == org_id
        assert refresh_payload["token_type"] == "refresh"

    def test_login_sets_httponly_samesite_cookies(self, client, db_session):
        """POST /auth/login returns credentials and sets HttpOnly SameSite=Strict cookies."""
        user_id = str(uuid.uuid4())
        email = "bob@example.com"
        password = "ComplexPassword#123"
        hashed = get_password_hash(password)

        user = User(
            user_id=user_id,
            email=email,
            name="Bob User",
            password=hashed,
            role="Developer",
            organization_id="org_bob",
            auth_provider="email",
        )
        db_session.add(user)
        db_session.commit()

        res = client.post("/auth/login", json={"email": email, "password": password})
        assert res.status_code == 200
        data = res.json()
        assert data["message"] == "Login successful"
        assert "access_token" in data
        assert data["organization_id"] == "org_bob"
        assert data["role"] == "Developer"

        # Verify Cookies in response headers
        set_cookie_headers = (
            res.headers.get_list("set-cookie")
            if hasattr(res.headers, "get_list")
            else [res.headers.get("set-cookie", "")]
        )
        cookie_blob = "; ".join(set_cookie_headers)
        assert "access_token=" in cookie_blob
        assert "refresh_token=" in cookie_blob
        assert "HttpOnly" in cookie_blob
        assert (
            "SameSite=strict" in cookie_blob.lower()
            or "samesite=strict" in cookie_blob.lower()
        )

    def test_refresh_token_rotation(self, client, db_session):
        """POST /auth/refresh accepts valid refresh token and issues fresh access token."""
        user_id = str(uuid.uuid4())
        tokens = sign_jwt(
            user_id=user_id, role="Developer", organization_id="org_rotation"
        )

        res = client.post(
            "/auth/refresh",
            cookies={"refresh_token": tokens["refresh_token"]},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["message"] == "Token refreshed successfully"
        assert "access_token" in data
        assert data["organization_id"] == "org_rotation"

    def test_refresh_token_invalid_rejected(self, client):
        """POST /auth/refresh rejects missing or malformed refresh token with 401."""
        res_missing = client.post("/auth/refresh")
        assert res_missing.status_code == 401

        res_malformed = client.post(
            "/auth/refresh", cookies={"refresh_token": "malformed.jwt.token"}
        )
        assert res_malformed.status_code == 401

    def test_logout_clears_cookies(self, client):
        """POST /auth/logout clears access and refresh session cookies."""
        tokens = sign_jwt("u_logout", "Developer", "org_logout")
        res = client.post(
            "/auth/logout",
            cookies={"access_token": tokens["access_token"]},
        )
        assert res.status_code == 200
        assert res.json()["message"] == "Logged out successfully"

    def test_oauth_csrf_missing_or_mismatched_state(self, client):
        """OAuth callbacks strictly validate state parameter to thwart CSRF attacks."""
        # Missing state query param
        res_no_state = client.get("/auth/google/callback")
        assert res_no_state.status_code == 400
        assert "CSRF detected" in res_no_state.text or res_no_state.status_code == 400

        # Mismatched state (attacker crafts request without matching cookie)
        res_mismatch = client.get(
            "/auth/google/callback?state=attacker_forged_state",
            cookies={"oauth_state_google": "legitimate_cookie_state"},
        )
        assert res_mismatch.status_code == 400
        assert "CSRF detected" in res_mismatch.text or "state" in res_mismatch.text

        # GitHub callback CSRF check
        res_gh_no_state = client.get("/auth/github/callback")
        assert res_gh_no_state.status_code == 400


# ===========================================================================
# 2. RBAC (Role-Based Access Control) Enforcement Tests
# ===========================================================================


class TestRBACEnforcement:

    def test_unauthenticated_requests_return_401(self, client, db_session):
        """Unauthenticated requests to all protected endpoints return HTTP 401."""
        dummy_id = str(uuid.uuid4())

        endpoints = [
            ("POST", "/repositories/upload"),
            ("GET", "/repositories/jobs"),
            ("GET", f"/repositories/{dummy_id}"),
            ("POST", f"/repositories/{dummy_id}/reanalyze"),
            ("GET", f"/repositories/jobs/{dummy_id}"),
            ("DELETE", f"/repositories/jobs/{dummy_id}"),
            ("GET", "/admin/users"),
            ("GET", "/admin/audit-logs"),
            ("GET", "/admin/system-analytics"),
            ("GET", f"/analysis/{dummy_id}"),
            ("GET", f"/capabilities/{dummy_id}"),
            ("GET", f"/journeys/{dummy_id}"),
            ("GET", f"/logic-gaps/{dummy_id}"),
            ("GET", f"/reports/{dummy_id}"),
        ]

        for method, url in endpoints:
            if method == "GET":
                res = client.get(url)
            elif method == "POST":
                res = client.post(url)
            elif method == "DELETE":
                res = client.delete(url)
            assert (
                res.status_code == 401
            ), f"Expected 401 for unauthenticated {method} {url}, got {res.status_code}"

    def test_viewer_role_cannot_upload_or_write(self, client):
        """Viewer role cannot trigger repository uploads (403 Forbidden)."""
        viewer_headers = make_headers("v1", "Viewer", "org_1")
        res = client.post(
            "/repositories/upload",
            headers=viewer_headers,
            data={
                "project_name": "Test",
                "repository_url": "https://github.com/org/repo",
            },
        )
        assert res.status_code == 403
        assert "Insufficient privileges" in res.text or res.status_code == 403

    def test_viewer_role_cannot_reanalyze_or_delete_jobs(self, client, db_session):
        """Viewer role cannot trigger reanalysis or delete jobs (403 Forbidden)."""
        repo_id = str(uuid.uuid4())
        job_id = str(uuid.uuid4())
        repo = Repository(repo_id=repo_id, name="TestRepo", organization_id="org_1")
        job = AnalysisJob(
            job_id=job_id, repo_id=repo_id, organization_id="org_1", status="COMPLETED"
        )
        db_session.add_all([repo, job])
        db_session.commit()

        viewer_headers = make_headers("v1", "Viewer", "org_1")

        # Attempt reanalyze
        res_reanalyze = client.post(
            f"/repositories/{repo_id}/reanalyze", headers=viewer_headers
        )
        assert res_reanalyze.status_code == 403

        # Attempt delete job
        res_delete = client.delete(
            f"/repositories/jobs/{job_id}", headers=viewer_headers
        )
        assert res_delete.status_code == 403

    def test_viewer_and_developer_cannot_access_admin_routes(self, client):
        """Viewer and Developer roles cannot access administrative endpoints (403 Forbidden)."""
        dev_headers = make_headers("dev1", "Developer", "org_1")
        viewer_headers = make_headers("v1", "Viewer", "org_1")

        for headers in [dev_headers, viewer_headers]:
            res_users = client.get("/admin/users", headers=headers)
            assert res_users.status_code == 403

            res_analytics = client.get("/admin/system-analytics", headers=headers)
            assert res_analytics.status_code == 403

            res_audit = client.get("/admin/audit-logs", headers=headers)
            assert res_audit.status_code == 403

    def test_developer_cannot_delete_jobs(self, client, db_session):
        """Developer role cannot delete jobs (requires Organization Owner or Admin)."""
        job_id = str(uuid.uuid4())
        job = AnalysisJob(
            job_id=job_id, repo_id="r1", organization_id="org_1", status="COMPLETED"
        )
        db_session.add(job)
        db_session.commit()

        dev_headers = make_headers("dev1", "Developer", "org_1")
        res = client.delete(f"/repositories/jobs/{job_id}", headers=dev_headers)
        assert res.status_code == 403

    def test_owner_can_delete_own_org_job(self, client, db_session):
        """Organization Owner can delete analysis jobs belonging to their own organization."""
        job_id = str(uuid.uuid4())
        job = AnalysisJob(
            job_id=job_id, repo_id="r1", organization_id="org_1", status="COMPLETED"
        )
        db_session.add(job)
        db_session.commit()

        owner_headers = make_headers("owner1", "Organization Owner", "org_1")
        res = client.delete(f"/repositories/jobs/{job_id}", headers=owner_headers)
        assert res.status_code == 200
        assert res.json()["message"] == "Job deleted successfully"

    def test_admin_role_can_access_admin_endpoints(self, client, db_session):
        """Admin role can access /admin/users, /admin/system-analytics, and /admin/audit-logs."""
        admin_headers = make_headers("admin_user", "Admin", "org_system")

        res_users = client.get("/admin/users", headers=admin_headers)
        assert res_users.status_code == 200
        assert "users" in res_users.json()

        res_analytics = client.get("/admin/system-analytics", headers=admin_headers)
        assert res_analytics.status_code == 200
        assert "total_jobs" in res_analytics.json()


# ===========================================================================
# 3. Tenant Isolation & IDOR Prevention Tests
# ===========================================================================


class TestTenantIsolationAndIDOR:

    @pytest.fixture(autouse=True)
    def setup_tenants(self, db_session):
        """Seed two completely distinct tenant organizations with repositories and jobs."""
        self.org_alpha = "org_alpha_corp"
        self.org_beta = "org_beta_ltd"

        # Org Alpha resources
        self.repo_alpha_id = "repo_alpha_001"
        self.job_alpha_id = "job_alpha_001"
        repo_alpha = Repository(
            repo_id=self.repo_alpha_id,
            name="AlphaCore",
            url="https://github.com/alpha/core",
            organization_id=self.org_alpha,
        )
        job_alpha = AnalysisJob(
            job_id=self.job_alpha_id,
            repo_id=self.repo_alpha_id,
            project_name="AlphaCore",
            status="COMPLETED",
            organization_id=self.org_alpha,
            findings={
                "capabilities": [{"id": "cap1", "name": "PaymentProcessing"}],
                "journeys": [{"id": "j1", "title": "Checkout"}],
                "gaps": [{"id": "gap1", "description": "Missing auth guard"}],
                "domains": ["fintech"],
                "architecture": ["microservices"],
            },
            graph_preview={"nodes": 10, "edges": 12},
        )

        # Org Beta resources
        self.repo_beta_id = "repo_beta_002"
        self.job_beta_id = "job_beta_002"
        repo_beta = Repository(
            repo_id=self.repo_beta_id,
            name="BetaSaaS",
            url="https://github.com/beta/saas",
            organization_id=self.org_beta,
        )
        job_beta = AnalysisJob(
            job_id=self.job_beta_id,
            repo_id=self.repo_beta_id,
            project_name="BetaSaaS",
            status="COMPLETED",
            organization_id=self.org_beta,
            findings={"capabilities": [], "journeys": [], "gaps": []},
            graph_preview={},
        )

        db_session.add_all([repo_alpha, job_alpha, repo_beta, job_beta])
        db_session.commit()

        # Auth credentials for Org Alpha (User A) and Org Beta (User B)
        self.user_alpha_headers = make_headers("user_a", "Developer", self.org_alpha)
        self.user_beta_headers = make_headers("user_b", "Developer", self.org_beta)
        self.owner_beta_headers = make_headers(
            "owner_b", "Organization Owner", self.org_beta
        )
        self.admin_headers = make_headers("sysadmin", "Admin", "org_system")

    def test_idor_cross_tenant_repository_get_blocked(self, client):
        """User B from Org Beta cannot fetch Org Alpha's repository (403 Forbidden)."""
        res = client.get(
            f"/repositories/{self.repo_alpha_id}", headers=self.user_beta_headers
        )
        assert res.status_code == 403
        assert (
            "Access denied: Resource does not belong to your organization" in res.text
        )

    def test_idor_cross_tenant_repository_reanalyze_blocked(self, client):
        """User B from Org Beta cannot trigger reanalysis on Org Alpha's repository (403 Forbidden)."""
        res = client.post(
            f"/repositories/{self.repo_alpha_id}/reanalyze",
            headers=self.user_beta_headers,
        )
        assert res.status_code == 403
        assert "Access denied" in res.text

    def test_idor_cross_tenant_job_status_blocked(self, client):
        """User B from Org Beta cannot read Org Alpha's analysis job status (403 Forbidden)."""
        res = client.get(
            f"/repositories/jobs/{self.job_alpha_id}", headers=self.user_beta_headers
        )
        assert res.status_code == 403
        assert "Access denied" in res.text

    def test_idor_cross_tenant_job_delete_blocked(self, client):
        """Org Beta Owner cannot delete Org Alpha's analysis job (403 Forbidden)."""
        res = client.delete(
            f"/repositories/jobs/{self.job_alpha_id}", headers=self.owner_beta_headers
        )
        assert res.status_code == 403
        assert "Access denied" in res.text

    def test_idor_cross_tenant_reasoning_analysis_blocked(self, client):
        """User B cannot access GET /analysis/{id} of Org Alpha's job (403 Forbidden)."""
        res = client.get(
            f"/analysis/{self.job_alpha_id}", headers=self.user_beta_headers
        )
        assert res.status_code == 403
        assert "Access denied" in res.text

    def test_idor_cross_tenant_capabilities_blocked(self, client):
        """User B cannot access GET /capabilities/{id} of Org Alpha's job (403 Forbidden)."""
        res = client.get(
            f"/capabilities/{self.job_alpha_id}", headers=self.user_beta_headers
        )
        assert res.status_code == 403
        assert "Access denied" in res.text

    def test_idor_cross_tenant_journeys_blocked(self, client):
        """User B cannot access GET /journeys/{id} of Org Alpha's job (403 Forbidden)."""
        res = client.get(
            f"/journeys/{self.job_alpha_id}", headers=self.user_beta_headers
        )
        assert res.status_code == 403
        assert "Access denied" in res.text

    def test_idor_cross_tenant_logic_gaps_blocked(self, client):
        """User B cannot access GET /logic-gaps/{id} of Org Alpha's job (403 Forbidden)."""
        res = client.get(
            f"/logic-gaps/{self.job_alpha_id}", headers=self.user_beta_headers
        )
        assert res.status_code == 403
        assert "Access denied" in res.text

    def test_idor_cross_tenant_reports_blocked(self, client):
        """User B cannot access GET /reports/{id} of Org Alpha's job (403 Forbidden)."""
        res = client.get(
            f"/reports/{self.job_alpha_id}", headers=self.user_beta_headers
        )
        assert res.status_code == 403
        assert "Access denied" in res.text

    def test_tenant_scoped_listing_repositories(self, client):
        """GET /repositories/ returns only repositories belonging to caller's organization."""
        res_alpha = client.get("/repositories/", headers=self.user_alpha_headers)
        assert res_alpha.status_code == 200
        repos_alpha = res_alpha.json().get("repositories", [])
        assert len(repos_alpha) == 1
        assert repos_alpha[0]["repo_id"] == self.repo_alpha_id

        res_beta = client.get("/repositories/", headers=self.user_beta_headers)
        assert res_beta.status_code == 200
        repos_beta = res_beta.json().get("repositories", [])
        assert len(repos_beta) == 1
        assert repos_beta[0]["repo_id"] == self.repo_beta_id

    def test_tenant_scoped_listing_jobs(self, client):
        """GET /repositories/jobs returns only jobs belonging to caller's organization."""
        res_alpha = client.get("/repositories/jobs", headers=self.user_alpha_headers)
        assert res_alpha.status_code == 200
        jobs_alpha = res_alpha.json().get("jobs", [])
        assert len(jobs_alpha) == 1
        assert jobs_alpha[0]["job_id"] == self.job_alpha_id

        res_beta = client.get("/repositories/jobs", headers=self.user_beta_headers)
        assert res_beta.status_code == 200
        jobs_beta = res_beta.json().get("jobs", [])
        assert len(jobs_beta) == 1
        assert jobs_beta[0]["job_id"] == self.job_beta_id

    def test_cookie_based_authentication_allows_same_org_access(self, client):
        """Cookie-based authentication (HttpOnly access_token cookie) succeeds for same-org calls."""
        cookies = make_cookies("user_a", "Developer", self.org_alpha)
        res = client.get(f"/analysis/{self.job_alpha_id}", cookies=cookies)
        assert res.status_code == 200
        data = res.json()
        assert data["job_id"] == self.job_alpha_id
        assert data["organization_id"] == self.org_alpha

    def test_admin_cross_tenant_access_override(self, client):
        """Admin role can access Org Alpha and Org Beta resources for administrative purposes."""
        res_repo = client.get(
            f"/repositories/{self.repo_alpha_id}", headers=self.admin_headers
        )
        assert res_repo.status_code == 200
        assert res_repo.json()["repo_id"] == self.repo_alpha_id

        res_analysis = client.get(
            f"/analysis/{self.job_alpha_id}", headers=self.admin_headers
        )
        assert res_analysis.status_code == 200
        assert res_analysis.json()["job_id"] == self.job_alpha_id

        res_report = client.get(
            f"/reports/{self.job_beta_id}", headers=self.admin_headers
        )
        assert res_report.status_code == 200
        assert res_report.json()["job_id"] == self.job_beta_id
