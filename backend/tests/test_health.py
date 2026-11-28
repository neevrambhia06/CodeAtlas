import pytest
from fastapi.testclient import TestClient
from main import app
import time
from unittest.mock import patch

client = TestClient(app)

def test_liveness_probe():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "version" in data
    assert "commit_sha" in data

@patch("os.access")
@patch("main.get_neo4j_client")
def test_readiness_probe_mocked(mock_get_neo4j_client, mock_os_access):
    # Mock PostgreSQL
    from database.connection import get_db
    
    def override_get_db():
        class MockDB:
            def execute(self, query):
                pass
        yield MockDB()
        
    app.dependency_overrides[get_db] = override_get_db

    # Mock Neo4j
    mock_get_neo4j_client.return_value.driver.verify_connectivity.return_value = True

    # Mock os.access
    mock_os_access.return_value = True

    try:
        response = client.get("/health/ready")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ready"
        assert data["checks"]["database"]["status"] == "healthy"
        assert data["checks"]["neo4j"]["status"] == "healthy"
        assert data["checks"]["storage"]["status"] == "healthy"
        assert "latency_ms" in data["checks"]["database"]
    finally:
        app.dependency_overrides.clear()

@patch("os.access")
@patch("main.get_neo4j_client")
def test_readiness_probe_unhealthy(mock_get_neo4j_client, mock_os_access):
    # Override get_db to throw an exception
    from database.connection import get_db
    def override_get_db():
        class MockDB:
            def execute(self, query):
                raise Exception("DB down")
        yield MockDB()
        
    app.dependency_overrides[get_db] = override_get_db

    # Mock Neo4j to be healthy
    mock_get_neo4j_client.return_value.driver.verify_connectivity.return_value = True

    mock_os_access.return_value = True

    try:
        response = client.get("/health/ready")
        # Should return 503 because one dependency is unhealthy
        assert response.status_code == 503
        data = response.json()
        assert data["status"] == "error"
        assert data["checks"]["database"]["status"] == "unhealthy"
        assert data["checks"]["database"]["error"] == "Database connection failed"
        assert data["checks"]["neo4j"]["status"] == "healthy"
    finally:
        app.dependency_overrides.clear()
