"""Fail if a tracked file holds a hosted-database connection string with a password.

A live Supabase connection string was once committed inside a one-off
script. Local and test URLs (localhost, *.internal, user:password
placeholders) are fine; managed-database hosts with a password are not.
"""

import re
import shutil
import subprocess
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[2]

HOSTED_DB_URL = re.compile(
    r"postgres(?:ql)?(?:\+\w+)?://"
    r"[^:/\s\"'@]+:[^\s\"'@]+@"  # user:password@
    r"[^\s\"'/]*"
    r"(?:supabase\.co|supabase\.com|neon\.tech|rds\.amazonaws\.com"
    r"|render\.com|railway\.app|aivencloud\.com|elephantsql\.com)",
    re.IGNORECASE,
)


def tracked_files():
    if shutil.which("git") is None or not (REPO_ROOT / ".git").exists():
        pytest.skip("needs a git checkout")
    out = subprocess.run(
        ["git", "ls-files", "-z"],
        cwd=REPO_ROOT,
        capture_output=True,
        check=True,
    ).stdout
    return [REPO_ROOT / p for p in out.decode().split("\0") if p]


def test_pattern_catches_a_hosted_url_and_ignores_local_ones():
    assert HOSTED_DB_URL.search(
        "postgresql://postgres.abc:"
        + "s3cret@aws-1-x.pooler."
        + "supabase.com/db"
        # Split so this example doesn't match itself or trip secret scanners.
    )
    assert not HOSTED_DB_URL.search("postgresql://user:password@localhost:5432/db")
    assert not HOSTED_DB_URL.search(
        "postgres://admin_user:pw@db.internal.corp:5432/production"
    )


def test_no_hosted_database_credentials_in_tracked_files():
    offenders = []
    for path in tracked_files():
        try:
            text = path.read_text(encoding="utf-8")
        except (UnicodeDecodeError, FileNotFoundError, IsADirectoryError):
            continue
        for n, line in enumerate(text.splitlines(), 1):
            if HOSTED_DB_URL.search(line):
                offenders.append(f"{path.relative_to(REPO_ROOT)}:{n}")
    assert (
        not offenders
    ), "Hosted database URL with a password committed (move it to .env): " + ", ".join(
        offenders
    )
