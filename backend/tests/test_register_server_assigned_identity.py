"""
Regression tests: /auth/register must never let the client choose its role
or tenant. Previously `role` and `organization_id` were read from the request
body, so anyone could sign up as Admin inside an existing organization.

New users always get the default role (Developer) and a fresh,
server-generated personal workspace ID. Client-sent values are ignored.
"""

import re
import uuid

import pytest
from fastapi.testclient import TestClient

from auth.auth_handler import decode_jwt
from auth.dependencies import ROLE_DEVELOPER
from auth.routes import get_password_hash, new_personal_org_id
from database.connection import Base, SessionLocal, engine, get_db
from database.models import AuditLog, User
from main import app

PERSONAL_ORG = re.compile(r"^org-[0-9a-f]{32}$")
VICTIM_ORG = "org-victim01"


@pytest.fixture
def db_session():
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def victim(db_session):
    """An existing user in an existing organization."""
    user = User(
        user_id=str(uuid.uuid4()),
        email=f"owner-{uuid.uuid4().hex[:6]}@victim.example",
        name="Victim Owner",
        password=get_password_hash("Password123!"),
        role="Organization Owner",
        organization_id=VICTIM_ORG,
        consent_given=True,
    )
    db_session.add(user)
    db_session.commit()
    return user


def register(client, **overrides):
    payload = {
        "name": "New User",
        "email": f"new-{uuid.uuid4().hex[:8]}@example.com",
        "password": "Password123!",
        "consent_given": True,
    }
    payload.update(overrides)
    return client.post("/auth/register", json=payload), payload["email"]


class TestRegisterIgnoresClientRoleAndOrg:
    @pytest.mark.parametrize(
        "sent_role", ["Admin", "Organization Owner", "Viewer", "superuser"]
    )
    def test_client_sent_role_is_ignored(self, client, db_session, sent_role):
        res, email = register(client, role=sent_role)
        assert res.status_code == 200, res.text
        assert res.json()["role"] == ROLE_DEVELOPER

        stored = db_session.query(User).filter(User.email == email).one()
        assert stored.role == ROLE_DEVELOPER

    def test_client_cannot_join_an_existing_organization(
        self, client, db_session, victim
    ):
        res, email = register(client, role="Admin", organization_id=VICTIM_ORG)
        assert res.status_code == 200, res.text

        body = res.json()
        assert body["organization_id"] != VICTIM_ORG
        assert PERSONAL_ORG.match(body["organization_id"])

        stored = db_session.query(User).filter(User.email == email).one()
        assert stored.organization_id != VICTIM_ORG
        assert stored.role == ROLE_DEVELOPER
        # The victim's org still has exactly one member.
        assert (
            db_session.query(User).filter(User.organization_id == VICTIM_ORG).count()
            == 1
        )

    def test_issued_tokens_carry_server_assigned_role_and_org(self, client, victim):
        res, _ = register(client, role="Admin", organization_id=VICTIM_ORG)
        assert res.status_code == 200, res.text

        access = client.cookies.get("access_token")
        assert access, "register should set the access_token cookie"
        claims = decode_jwt(access)
        assert claims["role"] == ROLE_DEVELOPER
        assert claims["organization_id"] == res.json()["organization_id"]
        assert claims["organization_id"] != VICTIM_ORG

    def test_each_new_user_gets_their_own_workspace(self, client):
        first, _ = register(client)
        second, _ = register(client)
        assert first.status_code == second.status_code == 200
        assert first.json()["organization_id"] != second.json()["organization_id"]

    def test_audit_log_records_assigned_role_not_requested_one(
        self, client, db_session
    ):
        res, email = register(client, role="Admin")
        assert res.status_code == 200, res.text
        entry = (
            db_session.query(AuditLog)
            .filter(
                AuditLog.user_id == res.json()["user_id"], AuditLog.action == "register"
            )
            .one()
        )
        assert entry.details["role"] == ROLE_DEVELOPER

    def test_registration_without_role_or_org_still_works(self, client):
        res, _ = register(client)
        assert res.status_code == 200, res.text
        assert res.json()["role"] == ROLE_DEVELOPER
        assert PERSONAL_ORG.match(res.json()["organization_id"])


def test_personal_org_ids_are_long_and_unique():
    ids = {new_personal_org_id() for _ in range(2000)}
    assert len(ids) == 2000
    assert all(PERSONAL_ORG.match(i) for i in ids)
