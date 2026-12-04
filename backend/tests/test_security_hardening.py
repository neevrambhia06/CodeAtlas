"""
Security hardening tests for the CodeAtlas ingestion pipeline.

Covers:
  - Task 1: ZIP Upload Hardening
      * File magic byte validation (rejects fake .zip, disguised files)
      * Random UUID renaming of uploaded archives
      * Strict compressed size limits (HTTP 413)
      * ZIP bomb protection (uncompressed total size & file count limits)
      * Zip-Slip path traversal payloads (relative '..', absolute paths)
      * Symlink entry rejection
  - Task 2: Git URL Cloning Hardening
      * Strict https:// scheme requirement (rejects http, ssh, file, ftp)
      * Disallowed host blocking
      * DNS-level SSRF blocking against localhost, 127.0.0.1, RFC1918 private ranges,
        and cloud metadata IP (169.254.169.254)
      * Git clone execution with --depth 1 and core.hooksPath=/dev/null
      * Try...finally cleanup of temporary workspace
  - Task 3: Pre-LLM Secret Redaction
      * Redaction of AWS keys (AKIA... access key ID & secret key)
      * Redaction of mock .env file secrets (JWT_SECRET, API_KEY, DB_PASSWORD, etc.)
      * Redaction of JWT tokens
      * Redaction of Database connection URLs with credentials
      * Redaction of PEM-encoded private keys
      * Redaction of GitHub, GitLab, and Slack tokens
      * High-entropy random secret detection via Shannon entropy
      * Recursive redaction of nested dictionaries and lists (JSONB evidence column)
      * Preservation of benign code and variable identifiers
"""

import io
import os
import shutil
import socket
import stat
import zipfile
from unittest.mock import patch, MagicMock

# Set required environment variables before importing backend modules
os.environ.setdefault(
    "DATABASE_URL", "postgresql://mock_user:mock_pass@localhost:5432/mock_db"
)
os.environ.setdefault("LLM_API_KEY", "mock-llm-api-key-for-testing")
os.environ.setdefault("JWT_SECRET", "mock-jwt-secret-key-for-testing-12345")

import pytest
from fastapi import HTTPException

# ---------------------------------------------------------------------------
# 1. Storage Adapter Tests (ZIP Hardening)
# ---------------------------------------------------------------------------
from repositories.storage_adapter import (
    LocalStorageAdapter,
    ZipValidationError,
    ZipBombError,
    ZipSlipError,
)


@pytest.fixture
def storage(tmp_path):
    """Create a LocalStorageAdapter backed by an isolated temporary directory."""
    return LocalStorageAdapter(base_path=str(tmp_path))


class _FakeUploadFile:
    """Minimal stand-in for FastAPI's UploadFile."""

    def __init__(self, content: bytes, filename: str = "test.zip"):
        self.file = io.BytesIO(content)
        self.filename = filename
        self.size = len(content)


def _make_zip(files: dict[str, bytes]) -> bytes:
    """Create an in-memory ZIP archive from a {name: content} dict."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for name, content in files.items():
            zf.writestr(name, content)
    return buf.getvalue()


class TestMagicByteValidation:
    def test_reject_non_zip_file(self, storage):
        """A file with wrong magic bytes must be rejected regardless of extension."""
        fake = _FakeUploadFile(
            b"This is plain text disguised as a zip", filename="evil.zip"
        )
        with pytest.raises(ZipValidationError, match="magic byte mismatch"):
            storage.save_zip(fake, "test-repo-1")

    def test_accept_valid_zip(self, storage):
        """A genuine ZIP file with PK\\x03\\x04 passes magic byte validation."""
        zip_bytes = _make_zip({"hello.txt": b"world"})
        fake = _FakeUploadFile(zip_bytes)
        path = storage.save_zip(fake, "test-repo-2")
        assert os.path.exists(path)
        # Verify archive is saved as {repo_id}.zip (UUID-renamed), not the original filename
        assert os.path.basename(path) == "test-repo-2.zip"

    def test_reject_png_disguised_as_zip(self, storage):
        """A PNG file renamed to .zip must be caught by magic bytes."""
        png_header = b"\x89PNG\r\n\x1a\n" + b"\x00" * 100
        fake = _FakeUploadFile(png_header, filename="image.zip")
        with pytest.raises(ZipValidationError, match="magic byte mismatch"):
            storage.save_zip(fake, "test-repo-3")

    def test_reject_empty_file(self, storage):
        """An empty file (0 bytes) must be rejected."""
        fake = _FakeUploadFile(b"", filename="empty.zip")
        with pytest.raises(ZipValidationError, match="magic byte mismatch"):
            storage.save_zip(fake, "test-repo-empty")


class TestCompressedSizeLimit:
    def test_reject_oversized_compressed_archive(self, storage):
        """Archives exceeding MAX_COMPRESSED_SIZE should raise ZipBombError."""
        import repositories.storage_adapter as sa

        original = sa.MAX_COMPRESSED_SIZE
        sa.MAX_COMPRESSED_SIZE = 100
        try:
            big_content = b"A" * 500
            zip_bytes = _make_zip({"big.txt": big_content})
            fake = _FakeUploadFile(zip_bytes)
            with pytest.raises(ZipBombError, match="compressed size limit"):
                storage.save_zip(fake, "test-repo-4")
        finally:
            sa.MAX_COMPRESSED_SIZE = original


class TestZipBombDetection:
    def test_reject_too_many_files(self, storage, tmp_path):
        """A ZIP with more entries than max_files must be rejected during extraction."""
        files = {f"file_{i}.txt": b"x" for i in range(20)}
        zip_bytes = _make_zip(files)
        zip_path = str(tmp_path / "bomb.zip")
        with open(zip_path, "wb") as f:
            f.write(zip_bytes)

        with pytest.raises(ZipBombError, match="too many files"):
            storage.extract_zip(zip_path, "test-repo-5", max_files=5)

    def test_reject_oversized_uncompressed(self, storage, tmp_path):
        """A ZIP whose uncompressed content exceeds the limit must be rejected."""
        files = {"huge.txt": b"X" * 2000}
        zip_bytes = _make_zip(files)
        zip_path = str(tmp_path / "big.zip")
        with open(zip_path, "wb") as f:
            f.write(zip_bytes)

        with pytest.raises(ZipBombError, match="uncompressed size exceeds limit"):
            storage.extract_zip(zip_path, "test-repo-6", max_uncompressed_size=500)


class TestZipSlipPrevention:
    def _make_malicious_zip(
        self, entry_name: str, content: bytes = b"payload"
    ) -> bytes:
        """Create a ZIP with an entry that tests path traversal or symlinks."""
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as zf:
            zf.writestr(entry_name, content)
        return buf.getvalue()

    def test_reject_dot_dot_in_path(self, storage, tmp_path):
        """Entries with '../' leading path must be blocked."""
        zip_bytes = self._make_malicious_zip("../../etc/passwd")
        zip_path = str(tmp_path / "slip1.zip")
        with open(zip_path, "wb") as f:
            f.write(zip_bytes)

        with pytest.raises(ZipSlipError, match="Path traversal detected"):
            storage.extract_zip(zip_path, "test-repo-slip-1")

    def test_reject_dot_dot_mid_path(self, storage, tmp_path):
        """Entries with '..' in the middle of the path must be blocked."""
        zip_bytes = self._make_malicious_zip("subfolder/../../../etc/shadow")
        zip_path = str(tmp_path / "slip2.zip")
        with open(zip_path, "wb") as f:
            f.write(zip_bytes)

        with pytest.raises(ZipSlipError, match="Path traversal detected"):
            storage.extract_zip(zip_path, "test-repo-slip-2")

    def test_reject_windows_style_dot_dot(self, storage, tmp_path):
        """Entries with backslash '..\\..\\' must be blocked."""
        zip_bytes = self._make_malicious_zip("..\\..\\windows\\system32\\calc.exe")
        zip_path = str(tmp_path / "slip3.zip")
        with open(zip_path, "wb") as f:
            f.write(zip_bytes)

        with pytest.raises(ZipSlipError, match="Path traversal detected"):
            storage.extract_zip(zip_path, "test-repo-slip-3")

    def test_reject_symlink_entry(self, storage, tmp_path):
        """Entries with symlink attributes (S_IFLNK) must be blocked."""
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as zf:
            info = zipfile.ZipInfo("symlink_pointer")
            # Set Unix file mode attribute for a symbolic link: 0120000 (S_IFLNK)
            info.external_attr = (stat.S_IFLNK | 0o777) << 16
            zf.writestr(info, "/etc/passwd")

        zip_path = str(tmp_path / "symlink.zip")
        with open(zip_path, "wb") as f:
            f.write(buf.getvalue())

        with pytest.raises(ZipSlipError, match="Symlink entry rejected"):
            storage.extract_zip(zip_path, "test-repo-symlink")

    def test_allow_safe_nested_paths(self, storage, tmp_path):
        """Legitimate nested project structure must extract cleanly."""
        zip_bytes = _make_zip(
            {
                "src/index.ts": b"console.log('hi')",
                "src/utils/helpers.ts": b"export const add = (a, b) => a + b;",
                "README.md": b"# Project Documentation",
            }
        )
        zip_path = str(tmp_path / "safe.zip")
        with open(zip_path, "wb") as f:
            f.write(zip_bytes)

        result = storage.extract_zip(zip_path, "test-repo-safe")
        assert os.path.isdir(result)
        assert os.path.exists(os.path.join(result, "src", "index.ts"))
        assert os.path.exists(os.path.join(result, "src", "utils", "helpers.ts"))
        assert os.path.exists(os.path.join(result, "README.md"))


# ---------------------------------------------------------------------------
# 2. Git URL Validation & SSRF Blocking Tests
# ---------------------------------------------------------------------------
from repositories.routes import (
    validate_git_url,
    clone_git_repository,
    _is_private_ip,
)


class TestGitUrlValidation:
    def test_reject_http_scheme(self):
        with pytest.raises(HTTPException) as exc_info:
            validate_git_url("http://github.com/torvalds/linux.git")
        assert exc_info.value.status_code == 400
        assert "https" in exc_info.value.detail.lower()

    def test_reject_ssh_scheme(self):
        with pytest.raises(HTTPException) as exc_info:
            validate_git_url("git@github.com:torvalds/linux.git")
        assert exc_info.value.status_code == 400

    def test_reject_ftp_scheme(self):
        with pytest.raises(HTTPException) as exc_info:
            validate_git_url("ftp://github.com/torvalds/linux.git")
        assert exc_info.value.status_code == 400

    def test_reject_file_scheme(self):
        with pytest.raises(HTTPException) as exc_info:
            validate_git_url("file:///etc/passwd")
        assert exc_info.value.status_code == 400

    def test_reject_disallowed_host(self):
        with pytest.raises(HTTPException) as exc_info:
            validate_git_url("https://malicious-internal.corp/repo.git")
        assert exc_info.value.status_code == 400
        assert "allow-list" in exc_info.value.detail.lower()

    def test_ssrf_blocks_localhost_dns(self):
        """DNS returning 127.0.0.1 must be rejected with 400."""
        with patch("socket.getaddrinfo") as mock_dns:
            mock_dns.return_value = [
                (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", 443))
            ]
            with pytest.raises(HTTPException) as exc_info:
                validate_git_url("https://github.com/attacker/repo.git")
            assert exc_info.value.status_code == 400
            assert "SSRF" in exc_info.value.detail

    def test_ssrf_blocks_cloud_metadata_ip(self):
        """DNS returning AWS/GCP/Azure metadata IP 169.254.169.254 must be rejected with 400."""
        with patch("socket.getaddrinfo") as mock_dns:
            mock_dns.return_value = [
                (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("169.254.169.254", 443))
            ]
            with pytest.raises(HTTPException) as exc_info:
                validate_git_url("https://github.com/attacker/repo.git")
            assert exc_info.value.status_code == 400
            assert "SSRF" in exc_info.value.detail

    def test_ssrf_blocks_rfc1918_private_ranges(self):
        """DNS returning RFC1918 internal IPs must be rejected."""
        private_ips = ["10.0.0.1", "172.16.5.10", "192.168.1.1"]
        for priv_ip in private_ips:
            with patch("socket.getaddrinfo") as mock_dns:
                mock_dns.return_value = [
                    (socket.AF_INET, socket.SOCK_STREAM, 6, "", (priv_ip, 443))
                ]
                with pytest.raises(HTTPException) as exc_info:
                    validate_git_url("https://gitlab.com/internal/repo.git")
                assert exc_info.value.status_code == 400
                assert "SSRF" in exc_info.value.detail

    def test_allow_valid_public_git_url(self):
        """Valid HTTPS URL resolving to a public IP must pass."""
        with patch("socket.getaddrinfo") as mock_dns:
            mock_dns.return_value = [
                (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("140.82.121.4", 443))
            ]
            result = validate_git_url("https://github.com/torvalds/linux.git")
            assert result == "https://github.com/torvalds/linux.git"


class TestGitCloneSecurity:
    def test_gitpython_clone_enforces_depth_and_hooks_disabled(self, tmp_path):
        """Git clone must pass depth=1 and core.hooksPath=/dev/null."""
        target_dir = str(tmp_path / "cloned_repo")

        with patch("git.Repo.clone_from") as mock_clone:
            clone_git_repository("https://github.com/user/repo.git", target_dir)
            mock_clone.assert_called_once_with(
                "https://github.com/user/repo.git",
                target_dir,
                depth=1,
                c=[
                    "core.hooksPath=/dev/null",
                    "http.followRedirects=false",
                    "protocol.file.allow=never",
                    "core.symlinks=false",
                ],
                allow_unsafe_options=True,
                kill_after_timeout=120,
            )

    def test_git_clone_failure_cleans_target_directory(self, tmp_path):
        """On clone failure, the target directory must be wiped."""
        target_dir = str(tmp_path / "failed_repo")
        os.makedirs(target_dir, exist_ok=True)
        (tmp_path / "failed_repo" / "partial.txt").write_text("partial clone")

        with patch("git.Repo.clone_from", side_effect=Exception("Connection refused")):
            with pytest.raises(HTTPException) as exc_info:
                clone_git_repository("https://github.com/user/repo.git", target_dir)
            assert exc_info.value.status_code == 400
            assert not os.path.exists(target_dir)


# ---------------------------------------------------------------------------
# 3. Pre-LLM Secret Redaction Tests
# ---------------------------------------------------------------------------
from core.secret_redactor import (
    redact_secrets,
    redact_dict,
    REDACTION_PLACEHOLDER,
    _shannon_entropy,
    _is_high_entropy_token,
)


class TestSecretRedaction:
    def test_redact_aws_access_key_id(self):
        text = 'AWS_ACCESS_KEY_ID = "AKIAIOSFODNN7EXAMPLE"'
        result = redact_secrets(text)
        assert "AKIAIOSFODNN7EXAMPLE" not in result
        assert REDACTION_PLACEHOLDER in result

    def test_redact_aws_secret_key(self):
        text = "aws_secret_access_key = wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
        result = redact_secrets(text)
        assert "wJalrXUtnFEMI" not in result
        assert REDACTION_PLACEHOLDER in result

    def test_redact_jwt_token(self):
        jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U"
        result = redact_secrets(f"Authorization: Bearer {jwt}")
        assert jwt not in result
        assert REDACTION_PLACEHOLDER in result

    def test_redact_database_url_credentials(self):
        url = "postgres://admin_user:SuperSecretP@ssw0rd!@db.internal.corp:5432/production"
        result = redact_secrets(url)
        assert "SuperSecretP@ssw0rd!" not in result
        assert REDACTION_PLACEHOLDER in result

    def test_redact_private_key_pem(self):
        pem = """-----BEGIN RSA PRIVATE KEY-----
MIIEowIBAAKCAQEA0Z3VS5JJcds3xfn/ygWwF067x5mBMLgScHAfLUGvOS0C
b0kL9P/zG2k58P6o7G8w9T4+2...
-----END RSA PRIVATE KEY-----"""
        result = redact_secrets(pem)
        assert "MIIEowIBAAKCAQEA0Z3VS5JJcds3xfn" not in result
        assert REDACTION_PLACEHOLDER in result

    def test_redact_mock_env_file(self):
        """Test redaction on a full realistic .env file snippet."""
        mock_env = """
# Application Configuration
APP_NAME=CodeAtlas
PORT=8000
ENVIRONMENT=production

# Secrets and Credentials
JWT_SECRET=super_secret_jwt_key_that_must_not_leak_12345
API_KEY=sk-proj-live-1234567890abcdef
DATABASE_URL=postgres://atlas_admin:atlas_db_pass_9988@prod-db.internal:5432/atlas
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
OPENROUTER_API_KEY=sk-or-v1-abcdef1234567890abcdef1234567890
SLACK_BOT_TOKEN=xoxb-123456789-abcdefghijk
GITHUB_TOKEN=ghp_ABC123DEF456GHI789JKL012MNO345PQR678
"""
        result = redact_secrets(mock_env)

        # Confirm all secrets are absent
        assert "super_secret_jwt_key" not in result
        assert "sk-proj-live" not in result
        assert "atlas_db_pass_9988" not in result
        assert "AKIAIOSFODNN7EXAMPLE" not in result
        assert "wJalrXUtnFEMI" not in result
        assert "sk-or-v1-abcdef" not in result
        assert "xoxb-123456789" not in result
        assert "ghp_ABC123DEF" not in result

        # Confirm non-secret variables are preserved
        assert "APP_NAME=CodeAtlas" in result
        assert "PORT=8000" in result
        assert "ENVIRONMENT=production" in result

    def test_redact_dict_deep_tree(self):
        """Test recursive redaction for JSONB evidence payloads."""
        evidence_tree = {
            "entity": "database_module",
            "findings": [
                {
                    "snippet": "const conn = 'postgres://user:secretpass@host:5432/db';",
                    "line": 42,
                },
                {
                    "snippet": "const token = 'ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZ123456';",
                    "line": 88,
                },
            ],
            "metadata": {
                "env": "JWT_SECRET=super-jwt-secret-value",
                "verified": True,
                "confidence": 0.95,
            },
        }

        redacted = redact_dict(evidence_tree)

        # Original is untouched
        assert "secretpass" in evidence_tree["findings"][0]["snippet"]

        # Redacted copy is clean
        assert "secretpass" not in redacted["findings"][0]["snippet"]
        assert REDACTION_PLACEHOLDER in redacted["findings"][0]["snippet"]
        assert "ghp_ABCDEF" not in redacted["findings"][1]["snippet"]
        assert REDACTION_PLACEHOLDER in redacted["findings"][1]["snippet"]
        assert "super-jwt-secret-value" not in redacted["metadata"]["env"]
        assert REDACTION_PLACEHOLDER in redacted["metadata"]["env"]

        # Scalar non-string fields are preserved
        assert redacted["metadata"]["verified"] is True
        assert redacted["metadata"]["confidence"] == 0.95
        assert redacted["findings"][0]["line"] == 42

    def test_preserve_normal_code_and_syntax(self):
        """Ensure standard code, variable names, and functions are not mangled."""
        code = """
import os
from fastapi import FastAPI

app = FastAPI(title="SafeApp")

@app.get("/items/{item_id}")
def read_item(item_id: int):
    message = "Welcome to CodeAtlas!"
    count = 100
    return {"id": item_id, "message": message, "active": True}
"""
        result = redact_secrets(code)
        assert 'message = "Welcome to CodeAtlas!"' in result
        assert "read_item(item_id: int):" in result
        assert "count = 100" in result


class TestEntropyDetection:
    def test_high_entropy_random_string_flagged(self):
        """Randomly generated tokens have high Shannon entropy and must be flagged."""
        import base64

        random_bytes = os.urandom(32)
        token = base64.b64encode(random_bytes).decode()
        assert _is_high_entropy_token(token) is True

    def test_low_entropy_english_not_flagged(self):
        """Regular English text tokens must not be flagged by entropy detection."""
        assert _is_high_entropy_token("configurationfile") is False
        assert _is_high_entropy_token("standardlowercase") is False

    def test_short_tokens_exempt_from_entropy(self):
        """Short identifiers (< 16 chars) must be exempt to avoid false positives."""
        assert _is_high_entropy_token("xyz123!") is False
        assert _is_high_entropy_token("aB3$kL") is False

    def test_shannon_entropy_calculation(self):
        """Check known theoretical values of Shannon entropy."""
        assert _shannon_entropy("") == 0.0
        assert _shannon_entropy("aaaa") == 0.0
        assert abs(_shannon_entropy("ab") - 1.0) < 0.001


# ---------------------------------------------------------------------------
# 4. Workspace Cleanup Tests
# ---------------------------------------------------------------------------
class TestWorkspaceCleanup:
    def test_cleanup_removes_both_zip_and_extracted_directory(self, storage, tmp_path):
        """storage.cleanup() must remove both the archive and extraction directory."""
        repo_id = "test-cleanup-repo"
        zip_file = tmp_path / f"{repo_id}.zip"
        zip_file.write_bytes(b"PK\x03\x04fake")
        extract_dir = tmp_path / repo_id
        extract_dir.mkdir()
        (extract_dir / "index.js").write_text("console.log(1);")

        assert zip_file.exists()
        assert extract_dir.exists()

        storage.cleanup(repo_id)

        assert not zip_file.exists()
        assert not extract_dir.exists()

    def test_cleanup_idempotent_when_files_do_not_exist(self, storage):
        """cleanup() should execute cleanly even if files have already been removed."""
        storage.cleanup("non-existent-repo-uuid")
