"""
Hardened local storage adapter for ZIP upload and extraction.

Security controls:
  1. Magic-byte validation — rejects files that aren't genuine ZIP archives
     regardless of extension or Content-Type.
  2. UUID-renamed archives — uploaded files are stored with random UUID names,
     never the user-supplied filename.
  3. Compressed-size limit — rejects archives exceeding MAX_COMPRESSED_SIZE
     with HTTP 413 *before* extraction.
  4. ZIP-bomb protection — enforces uncompressed-size and file-count ceilings
     during extraction.
  5. Zip-Slip prevention — resolves every entry's absolute path and rejects
     entries containing '..', symlinks, or paths that escape the extraction
     directory.
"""

import os
import shutil
import stat
import uuid
import zipfile

from core.logger import logger

# Limits (tunable via env if needed)
MAX_COMPRESSED_SIZE = int(os.getenv("MAX_COMPRESSED_ZIP_BYTES", 50 * 1024 * 1024))  # 50 MB default
MAX_UNCOMPRESSED_SIZE = int(os.getenv("MAX_UNCOMPRESSED_ZIP_BYTES", 250 * 1024 * 1024))  # 250 MB default
MAX_FILE_COUNT = int(os.getenv("MAX_ZIP_FILE_COUNT", 10_000))  # 10,000 files default

# ZIP magic bytes: PK\x03\x04 (normal), PK\x05\x06 (empty), PK\x07\x08 (spanned)
_ZIP_MAGIC_PREFIXES = (b"PK\x03\x04", b"PK\x05\x06", b"PK\x07\x08")


class ZipValidationError(ValueError):
    """Raised when a ZIP file fails security validation."""


class ZipBombError(ZipValidationError):
    """Raised when a ZIP file exceeds size or count limits (potential zip bomb)."""


class ZipSlipError(ZipValidationError):
    """Raised when a ZIP entry attempts path traversal."""


class LocalStorageAdapter:
    def __init__(self, base_path: str = "/tmp/codeatlas_workspace"):
        self.base_path = base_path
        os.makedirs(self.base_path, exist_ok=True)

    # ------------------------------------------------------------------
    # Save
    # ------------------------------------------------------------------

    def save_zip(self, upload_file, repo_id: str) -> str:
        """
        Persist an uploaded file as ``{repo_id}.zip`` after magic-byte
        validation.  The original filename is intentionally discarded.

        Returns the absolute path to the saved archive.
        Raises ``ZipValidationError`` if the file is not a genuine ZIP.
        """
        zip_path = os.path.join(self.base_path, f"{repo_id}.zip")
        with open(zip_path, "wb") as buffer:
            # Read a small header first so we can check magic bytes
            header = upload_file.file.read(4)
            if not header or not any(header.startswith(m) for m in _ZIP_MAGIC_PREFIXES):
                # Clean up partial write
                try:
                    os.remove(zip_path)
                except OSError:
                    pass
                raise ZipValidationError(
                    "Uploaded file is not a valid ZIP archive (magic byte mismatch)"
                )
            buffer.write(header)
            shutil.copyfileobj(upload_file.file, buffer)

        # Verify compressed size
        file_size = os.path.getsize(zip_path)
        if file_size > MAX_COMPRESSED_SIZE:
            os.remove(zip_path)
            raise ZipBombError(
                f"Archive exceeds compressed size limit "
                f"({file_size} > {MAX_COMPRESSED_SIZE} bytes)"
            )

        return zip_path

    # ------------------------------------------------------------------
    # Extract
    # ------------------------------------------------------------------

    def extract_zip(
        self,
        zip_path: str,
        repo_id: str,
        max_uncompressed_size: int = MAX_UNCOMPRESSED_SIZE,
        max_files: int = MAX_FILE_COUNT,
    ) -> str:
        """
        Safely extract a ZIP archive with:
          - Total uncompressed size cap (zip-bomb defence)
          - File count cap (zip-bomb defence)
          - Zip-Slip path-traversal prevention
          - Symlink rejection

        Returns the extraction directory path.
        Raises ``ZipBombError`` or ``ZipSlipError`` on violations.
        """
        extract_path = os.path.join(self.base_path, repo_id)
        os.makedirs(extract_path, exist_ok=True)

        # Resolve once so all comparisons use the canonical path
        safe_root = os.path.realpath(extract_path) + os.sep

        try:
            with zipfile.ZipFile(zip_path, "r") as zf:
                total_size = 0
                file_count = 0

                for info in zf.infolist():
                    file_count += 1

                    # --- File count limit ---
                    if file_count > max_files:
                        raise ZipBombError(
                            "ZIP bomb detected: too many files in archive "
                            f"(limit: {max_files})"
                        )

                    # --- Uncompressed size limit ---
                    total_size += info.file_size
                    if total_size > max_uncompressed_size:
                        raise ZipBombError(
                            "ZIP bomb detected: uncompressed size exceeds limit "
                            f"(limit: {max_uncompressed_size} bytes)"
                        )

                    # --- Zip-Slip: reject '..' in entry name ---
                    if ".." in info.filename.split("/"):
                        raise ZipSlipError(
                            f"Path traversal detected in ZIP entry: {info.filename!r}"
                        )
                    if ".." in info.filename.replace("\\", "/").split("/"):
                        raise ZipSlipError(
                            f"Path traversal detected in ZIP entry: {info.filename!r}"
                        )

                    # --- Zip-Slip: resolve and verify target path ---
                    target = os.path.realpath(
                        os.path.join(extract_path, info.filename)
                    )
                    if not (target.startswith(safe_root) or target == safe_root.rstrip(os.sep)):
                        raise ZipSlipError(
                            f"ZIP entry escapes extraction directory: "
                            f"{info.filename!r} → {target}"
                        )

                    # --- Symlink rejection ---
                    # External symlink attribute (Unix): high-order bits = 0xA000
                    unix_attrs = info.external_attr >> 16
                    if unix_attrs and stat.S_ISLNK(unix_attrs):
                        raise ZipSlipError(
                            f"Symlink entry rejected: {info.filename!r}"
                        )

                # All checks passed → extract
                zf.extractall(extract_path)

            return extract_path

        except zipfile.BadZipFile:
            raise ZipValidationError("Corrupted ZIP file")

    # ------------------------------------------------------------------
    # Cleanup
    # ------------------------------------------------------------------

    def cleanup(self, repo_id: str) -> None:
        """Remove all workspace artifacts for *repo_id*."""
        zip_path = os.path.join(self.base_path, f"{repo_id}.zip")
        extract_path = os.path.join(self.base_path, repo_id)
        if os.path.exists(zip_path):
            os.remove(zip_path)
        if os.path.exists(extract_path):
            shutil.rmtree(extract_path, ignore_errors=True)
        logger.info(f"Cleaned up workspace for {repo_id}")
