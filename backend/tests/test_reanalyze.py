import pytest
from fastapi.testclient import TestClient
from main import app
from database.connection import get_db, Base
from auth.dependencies import get_current_user
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from database.models import Repository, AnalysisJob
import uuid

# Use in-memory SQLite for testing to avoid touching production DB
engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


def override_get_current_user():
    return {
        "sub": "test-user-id",
        "email": "test@example.com",
        "role": "Developer",
        "organization_id": "org-default",
    }


app.dependency_overrides[get_db] = override_get_db
app.dependency_overrides[get_current_user] = override_get_current_user

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_db():
    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.pop(get_db, None)
    app.dependency_overrides.pop(get_current_user, None)


from unittest.mock import patch


def test_reanalyze_existing_project():
    repo_id = str(uuid.uuid4())
    job_id_1 = str(uuid.uuid4())
    db = TestingSessionLocal()
    repo = Repository(
        repo_id=repo_id, name="TestRepo", url="https://github.com/example/repo"
    )
    job = AnalysisJob(
        job_id=job_id_1, repo_id=repo_id, project_name="TestRepo", status="COMPLETED"
    )
    db.add(repo)
    db.add(job)
    db.commit()
    db.close()

    with patch("repositories.routes.clone_git_repository"), patch(
        "repositories.routes.enqueue_job"
    ):
        response = client.post(f"/repositories/{repo_id}/reanalyze")
    assert response.status_code == 200
    data = response.json()
    assert data["message"] == "Re-analysis started"
    assert "job_id" in data
    assert data["job_id"] != job_id_1

    # Verify both jobs exist in the DB
    db = TestingSessionLocal()
    jobs = db.query(AnalysisJob).filter_by(repo_id=repo_id).all()
    assert len(jobs) == 2
    statuses = [j.status for j in jobs]
    assert "COMPLETED" in statuses
    assert "QUEUED" in statuses
    db.close()


def test_prevent_duplicate_reanalyze():
    repo_id = str(uuid.uuid4())
    job_id_1 = str(uuid.uuid4())
    db = TestingSessionLocal()
    repo = Repository(
        repo_id=repo_id, name="TestRepo", url="https://github.com/example/repo"
    )
    # First job is still running
    job = AnalysisJob(
        job_id=job_id_1, repo_id=repo_id, project_name="TestRepo", status="REASONING"
    )
    db.add(repo)
    db.add(job)
    db.commit()
    db.close()

    response = client.post(f"/repositories/{repo_id}/reanalyze")
    assert response.status_code == 400
    assert (
        response.json()["error"]["message"]
        == "Repository analysis is already in progress"
    )


def test_reanalyze_not_found():
    response = client.post(f"/repositories/invalid-repo-id/reanalyze")
    assert response.status_code == 404
    assert response.json()["error"]["message"] == "Repository not found"
