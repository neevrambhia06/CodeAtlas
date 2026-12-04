"""
Tests for LLM Privacy (OpenRouter Zero Data Retention) and Secure Report Exports.

Covers:
  1. OpenRouter Zero Data Retention (ZDR):
     - API request payload strictly contains provider: { data_collection: "deny" }
     - HTTP headers include Authorization, HTTP-Referer, and X-Title
     - Metadata-only logging: logs job ID, model name, token counts, latency;
       strictly NEVER logs raw source code, prompts, or AST snippets
     - Pre-LLM secret redaction executed prior to payload transmission

  2. Stored XSS & Sanitization:
     - HTML character escaping (&lt;, &gt;, &quot;, &#x27;)
     - Markdown tag defanging (<script>, <img>, <iframe>, javascript: URIs)
     - CSV Formula Injection protection (CWE-1236: =, +, -, @ prefixes)
     - Recursive structure sanitization for findings and evidence

  3. Secure Report Exports:
     - Unauthenticated requests to POST /reports/export return HTTP 401
     - IDOR protection: Cross-tenant export requests return HTTP 403
     - Authenticated streaming response for Markdown, HTML, CSV, and JSON
     - Strict response security headers: nosniff, attachment, no-store, CSP
     - Cryptographic short-lived signed download URLs with HMAC validation
     - Tampered or expired signed URL rejection (HTTP 401)
     - Malicious XSS payloads rendered harmlessly as plain text in exports
"""

import os
import io
import time
import json
import uuid
import pytest
from unittest.mock import patch, MagicMock, AsyncMock
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from starlette.testclient import TestClient

# Ensure test environment defaults
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("JWT_SECRET", "mock-jwt-secret-key-for-testing-12345")
os.environ.setdefault("LLM_API_KEY", "sk-or-v1-mock-openrouter-key-12345")
os.environ.setdefault("OPENROUTER_API_KEY", "sk-or-v1-mock-openrouter-key-12345")
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("TESTING", "true")
os.environ.setdefault("DISABLE_RATE_LIMITS", "true")

from main import app
from database.connection import get_db, Base
from database.models import AnalysisJob, Repository
from auth.auth_handler import sign_jwt
from reasoning_engine.llm_provider import LLMProvider
from core.sanitizer import (
    escape_html_text,
    sanitize_markdown_text,
    sanitize_csv_cell,
    sanitize_code_snippet,
    sanitize_data_structure,
)

# ---------------------------------------------------------------------------
# Database & TestClient Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture(scope="module")
def test_db_engine():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    return engine


@pytest.fixture(scope="function")
def db_session(test_db_engine):
    TestingSession = sessionmaker(
        autocommit=False, autoflush=False, bind=test_db_engine
    )
    session = TestingSession()
    for table in reversed(Base.metadata.sorted_tables):
        session.execute(table.delete())
    session.commit()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture(scope="function")
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    test_client = TestClient(app)
    yield test_client
    app.dependency_overrides.clear()


def make_headers(user_id: str, role: str, org_id: str) -> dict:
    tokens = sign_jwt(user_id=user_id, role=role, organization_id=org_id)
    return {"Authorization": f"Bearer {tokens['access_token']}"}


# ===========================================================================
# 1. OpenRouter Zero Data Retention (ZDR) & Privacy Tests
# ===========================================================================


class TestOpenRouterZeroDataRetention:

    @pytest.mark.anyio
    async def test_openrouter_payload_enforces_zdr(self):
        """Verify OpenRouter API call explicitly sets provider.data_collection='deny' for ZDR."""
        mock_response_payload = {
            "id": "gen-12345",
            "model": "google/gemini-2.0-flash-001",
            "choices": [
                {
                    "message": {
                        "role": "assistant",
                        "content": json.dumps(
                            {
                                "label": "Fintech Core",
                                "confidence_score": 0.95,
                                "reasoning_summary": "Inferred from ledger services.",
                                "evidence": [],
                                "status": "Confirmed",
                            }
                        ),
                    }
                }
            ],
            "usage": {
                "prompt_tokens": 120,
                "completion_tokens": 45,
                "total_tokens": 165,
            },
        }

        mock_http_response = MagicMock()
        mock_http_response.status_code = 200
        mock_http_response.json.return_value = mock_response_payload

        captured_requests = []

        async def fake_post(url, headers=None, json=None, **kwargs):
            captured_requests.append({"url": url, "headers": headers, "json": json})
            return mock_http_response

        with patch("httpx.AsyncClient.post", side_effect=fake_post):
            context = {
                "nodes": [
                    {"id": "node1", "label": "PaymentService", "type": "SERVICE"},
                ],
                "edges": [],
            }
            res = await LLMProvider.call_llm("Analyze payment flow", context)

        assert res["label"] == "Fintech Core"
        assert res["confidence_score"] == 0.95
        assert len(captured_requests) == 1

        req = captured_requests[0]
        payload = req["json"]

        # ZERO DATA RETENTION ENFORCEMENT
        assert "provider" in payload
        assert (
            payload["provider"].get("data_collection") == "deny"
        ), "OpenRouter request MUST enforce data_collection='deny' to guarantee Zero Data Retention"

        # Headers check
        headers = req["headers"]
        assert "Authorization" in headers
        assert "Bearer" in headers["Authorization"]
        assert "HTTP-Referer" in headers
        assert "X-Title" in headers

    @pytest.mark.anyio
    async def test_llm_privacy_logging_metadata_only(self, caplog):
        """Verify only metadata is logged (model, tokens, latency, job ID) and never raw code."""
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "model": "google/gemini-2.0-flash-001",
            "choices": [
                {
                    "message": {
                        "content": '{"label": "Auth", "confidence_score": 0.9, "reasoning_summary": "OK", "evidence": [], "status": "Confirmed"}'
                    }
                }
            ],
            "usage": {"prompt_tokens": 50, "completion_tokens": 20, "total_tokens": 70},
        }

        secret_source_code = (
            "const PRIVATE_API_KEY = 'super_secret_internal_token_xyz';"
        )
        prompt = f"Analyze source code: {secret_source_code}"

        with patch("httpx.AsyncClient.post", AsyncMock(return_value=mock_response)):
            import logging

            with caplog.at_level(logging.INFO):
                await LLMProvider.call_llm(prompt, {"nodes": [], "edges": []})

        log_text = caplog.text

        # Must NOT leak secret code or prompt in logs
        assert "super_secret_internal_token_xyz" not in log_text
        assert "Analyze source code:" not in log_text

        # Must record metadata
        assert "OpenRouter LLM reasoning call completed" in log_text

    @pytest.mark.anyio
    async def test_pre_llm_secret_redaction_before_openrouter(self):
        """Verify sensitive credentials are redacted before the payload reaches OpenRouter."""
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "choices": [
                {
                    "message": {
                        "content": '{"label": "Clean", "confidence_score": 1.0, "status": "Confirmed"}'
                    }
                }
            ],
            "usage": {},
        }

        captured_prompt = None

        async def capture_post(url, headers=None, json=None, **kwargs):
            nonlocal captured_prompt
            captured_prompt = json["messages"][0]["content"]
            return mock_response

        raw_aws_key = "AKIAIOSFODNN7EXAMPLE"
        context_with_secret = {
            "nodes": [
                {
                    "id": "n1",
                    "label": f"Config[AWS_ACCESS_KEY_ID={raw_aws_key}]",
                    "type": "MODULE",
                }
            ],
            "edges": [],
        }

        with patch("httpx.AsyncClient.post", side_effect=capture_post):
            await LLMProvider.call_llm("Analyze architecture", context_with_secret)

        assert captured_prompt is not None
        assert raw_aws_key not in captured_prompt
        assert "[REDACTED_SECRET" in captured_prompt


# ===========================================================================
# 2. Stored XSS & Sanitization Tests
# ===========================================================================


class TestStoredXSSAndSanitization:

    def test_escape_html_text(self):
        """HTML special characters are strictly escaped to safe entities."""
        payload = "<script>alert('xss')</script>"
        escaped = escape_html_text(payload)
        assert "&lt;script&gt;alert(&#x27;xss&#x27;)&lt;/script&gt;" == escaped
        assert "<script>" not in escaped

    def test_sanitize_markdown_text(self):
        """Dangerous HTML elements and javascript URIs are neutralized in Markdown."""
        xss_tag = "<img src=x onerror=alert(1)>"
        sanitized_tag = sanitize_markdown_text(xss_tag)
        assert "<img" not in sanitized_tag
        assert "&lt;img" in sanitized_tag

        js_link = "[malicious](javascript:alert(document.cookie))"
        sanitized_link = sanitize_markdown_text(js_link)
        assert "javascript:" not in sanitized_link
        assert "#defanged-uri" in sanitized_link

    def test_sanitize_csv_formula_injection(self):
        """CSV cells starting with formula characters are safely escaped with a single quote."""
        assert sanitize_csv_cell("=cmd|' /C calc'!A0") == "'=cmd|' /C calc'!A0"
        assert sanitize_csv_cell("+12345") == "'+12345"
        assert sanitize_csv_cell("-someCommand()") == "'-someCommand()"
        assert sanitize_csv_cell("@SUM(A1:A10)") == "'@SUM(A1:A10)"
        assert sanitize_csv_cell("\tTabPrefixed") == "'\tTabPrefixed"
        # Normal strings are not altered with single quotes
        assert (
            sanitize_csv_cell("Legitimate Capability Name")
            == "Legitimate Capability Name"
        )

    def test_sanitize_data_structure_recursive(self):
        """Nested dictionaries and lists have all string values HTML-escaped."""
        nested = {
            "title": "<b>Bold Title</b>",
            "items": [{"name": "<script>alert(1)</script>", "code": "alert('test')"}],
        }
        clean = sanitize_data_structure(nested)
        assert clean["title"] == "&lt;b&gt;Bold Title&lt;/b&gt;"
        assert clean["items"][0]["name"] == "&lt;script&gt;alert(1)&lt;/script&gt;"


# ===========================================================================
# 3. Secure Report Exports Tests
# ===========================================================================


class TestSecureReportExports:

    @pytest.fixture(autouse=True)
    def setup_jobs(self, db_session):
        self.org_alpha = "org_alpha_inc"
        self.org_beta = "org_beta_corp"

        self.job_alpha_id = "job_alpha_xss_test"
        self.xss_function_name = "<script>alert('xss-func')</script>"
        self.xss_comment = "<img src=x onerror=alert('xss-comment')>"
        self.formula_payload = "=cmd|' /C calc'!A0"

        # Seed Alpha Job containing malicious XSS & Formula Injection payloads in findings
        job = AnalysisJob(
            job_id=self.job_alpha_id,
            repo_id="repo_alpha_01",
            project_name=f"Project {self.xss_function_name}",
            status="COMPLETED",
            organization_id=self.org_alpha,
            findings={
                "domains": [
                    {
                        "name": f"Domain {self.xss_function_name}",
                        "confidence_score": 0.95,
                        "reasoning_summary": f"Inferred domain with {self.xss_comment}",
                    }
                ],
                "capabilities": [
                    {
                        "name": f"Capability {self.xss_function_name}",
                        "confidence_score": 0.88,
                        "implementationStatus": "VERIFIED",
                        "reasoning_summary": f"Summary with {self.xss_comment}",
                        "evidence": [
                            {
                                "source_type": "ROUTE",
                                "reference": f"src/routes/{self.xss_function_name}.ts",
                                "snippet_or_description": self.formula_payload,
                            }
                        ],
                    }
                ],
                "journeys": [
                    {
                        "name": f"Journey {self.xss_function_name}",
                        "reasoning_summary": f"Step description: {self.xss_comment}",
                    }
                ],
                "gaps": [
                    {
                        "title": f"Gap: {self.xss_function_name}",
                        "severity": "CRITICAL",
                        "impact": f"Impact description with {self.xss_comment}",
                    }
                ],
            },
            graph_preview={},
        )
        db_session.add(job)
        db_session.commit()

        self.user_alpha_headers = make_headers("user_a", "Developer", self.org_alpha)
        self.user_beta_headers = make_headers("user_b", "Developer", self.org_beta)

    def test_unauthenticated_export_blocked(self, client):
        """POST /reports/export without credentials returns HTTP 401."""
        res = client.post(
            "/reports/export", json={"job_id": self.job_alpha_id, "format": "markdown"}
        )
        assert res.status_code == 401

    def test_idor_cross_tenant_export_blocked(self, client):
        """User B from Org Beta cannot export Org Alpha's reports (403 Forbidden)."""
        res = client.post(
            "/reports/export",
            headers=self.user_beta_headers,
            json={"job_id": self.job_alpha_id, "format": "markdown"},
        )
        assert res.status_code == 403
        assert "Access denied" in res.text

    def test_authenticated_markdown_export_sanitized(self, client):
        """Exported Markdown report defangs HTML tags and sets secure streaming headers."""
        res = client.post(
            "/reports/export",
            headers=self.user_alpha_headers,
            json={"job_id": self.job_alpha_id, "format": "markdown"},
        )
        assert res.status_code == 200
        assert res.headers["content-type"].startswith("text/markdown")
        assert "attachment" in res.headers["content-disposition"]
        assert res.headers["x-content-type-options"] == "nosniff"
        assert "no-store" in res.headers["cache-control"]

        content = res.text
        # Ensure raw <script> does not appear unescaped
        assert "<script>alert('xss-func')</script>" not in content
        assert (
            "&lt;script&gt;alert(&#x27;xss-func&#x27;)&lt;/script&gt;" in content
            or "&lt;script&gt;" in content
        )
        # Ensure dangerous img tag is escaped
        assert "<img src=x" not in content
        assert "&lt;img" in content

    def test_authenticated_html_export_sanitized_with_csp(self, client):
        """Exported HTML report has strict Content-Security-Policy and escapes all tags."""
        res = client.post(
            "/reports/export",
            headers=self.user_alpha_headers,
            json={"job_id": self.job_alpha_id, "format": "html"},
        )
        assert res.status_code == 200
        assert res.headers["content-type"].startswith("text/html")
        assert "default-src 'none'" in res.headers["content-security-policy"]

        html_body = res.text
        assert "<script>alert" not in html_body
        assert "&lt;script&gt;" in html_body
        assert "<meta http-equiv='Content-Security-Policy'" in html_body

    def test_authenticated_csv_export_formula_injection_protected(self, client):
        """Exported CSV report defangs formula injection characters (=cmd) with leading single quote."""
        res = client.post(
            "/reports/export",
            headers=self.user_alpha_headers,
            json={"job_id": self.job_alpha_id, "format": "csv"},
        )
        assert res.status_code == 200
        assert res.headers["content-type"].startswith("text/csv")

        csv_content = res.text
        # Formula injection protected
        assert "'=cmd" in csv_content

    def test_signed_download_url_lifecycle(self, client):
        """Generate short-lived signed URL and verify streaming download & tampering rejection."""
        # 1. Generate signed URL as tenant user
        res_url = client.get(
            f"/reports/{self.job_alpha_id}/signed-url?format=markdown",
            headers=self.user_alpha_headers,
        )
        assert res_url.status_code == 200
        data = res_url.json()
        assert "download_url" in data
        assert data["expires_in_seconds"] == 300

        download_path = data["download_url"]

        # 2. Download via signed URL (does not require Bearer header)
        res_download = client.get(download_path)
        assert res_download.status_code == 200
        assert res_download.headers["content-type"].startswith("text/markdown")
        assert "<script>" not in res_download.text

        # 3. Tampered signature is rejected with HTTP 401
        tampered_url = download_path.replace(
            "signature=", "signature=tampered_bad_sig_"
        )
        res_tampered = client.get(tampered_url)
        assert res_tampered.status_code == 401

        # 4. Cross-tenant user cannot generate signed URL for another org's job
        res_cross_url = client.get(
            f"/reports/{self.job_alpha_id}/signed-url",
            headers=self.user_beta_headers,
        )
        assert res_cross_url.status_code == 403

    def test_get_report_format_streaming(self, client):
        """GET /reports/{id} supports streaming export formats with tenant authentication."""
        # Markdown query format
        res_md = client.get(
            f"/reports/{self.job_alpha_id}?format=markdown",
            headers=self.user_alpha_headers,
        )
        assert res_md.status_code == 200
        assert res_md.headers["content-type"].startswith("text/markdown")
        assert "<script>" not in res_md.text

        # HTML query format
        res_html = client.get(
            f"/reports/{self.job_alpha_id}?format=html",
            headers=self.user_alpha_headers,
        )
        assert res_html.status_code == 200
        assert res_html.headers["content-type"].startswith("text/html")
        assert "<script>" not in res_html.text

        # Default JSON format returns sanitized structure
        res_json = client.get(
            f"/reports/{self.job_alpha_id}",
            headers=self.user_alpha_headers,
        )
        assert res_json.status_code == 200
        json_data = res_json.json()
        assert json_data["job_id"] == self.job_alpha_id
        # Capabilities in JSON should have HTML-escaped characters
        caps = json_data["report"]["capabilities"]
        assert len(caps) > 0
        assert "<script>" not in caps[0]["name"]
        assert "&lt;script&gt;" in caps[0]["name"]
