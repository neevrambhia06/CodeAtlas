#!/usr/bin/env python3
"""
Bundle and Source Secret Scanner for CodeAtlas Frontend
Scans frontend/src/ and frontend/.next/static/ for exposed API keys, private keys,
hardcoded database URLs, and forbidden NEXT_PUBLIC_ secret leaks.
"""

import os
import re
import sys
from pathlib import Path

# Paths to scan relative to repository root
REPO_ROOT = Path(__file__).resolve().parent.parent
FRONTEND_DIR = REPO_ROOT / "frontend"
TARGET_DIRS = [
    FRONTEND_DIR / "src",
    FRONTEND_DIR / ".next" / "static",
]

# Sensitive patterns that should never be present in frontend client bundles or source
FORBIDDEN_PATTERNS = [
    (r"sk-or-v1-[a-zA-Z0-9]{32,}", "OpenRouter API Key"),
    (r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----", "Private Cryptographic Key"),
    (r"postgresql?://[^:]+:[^@\s\"']+@[^\s\"']+", "PostgreSQL connection string with embedded password"),
    (r"NEXT_PUBLIC_.*(?:SECRET|PRIVATE|SERVICE_ROLE|ADMIN_PASSWORD)", "Forbidden NEXT_PUBLIC_ sensitive variable"),
    (r"SUPABASE_SERVICE_ROLE_KEY", "Supabase Service Role Key identifier"),
    (r"local_dev_jwt_secret_12345", "Hardcoded development JWT secret"),
    (r"dev-secret-key-123", "Hardcoded development secret placeholder"),
]

COMPILED_PATTERNS = [(re.compile(p), desc) for p, desc in FORBIDDEN_PATTERNS]

# File extensions to inspect
VALID_EXTENSIONS = {".js", ".jsx", ".ts", ".tsx", ".json", ".html", ".css", ".env", ".env.local", ".env.production"}


def scan_file(file_path: Path):
    violations = []
    try:
        content = file_path.read_text(encoding="utf-8", errors="ignore")
    except Exception as e:
        return [f"Could not read {file_path}: {e}"]

    for pattern, desc in COMPILED_PATTERNS:
        matches = pattern.findall(content)
        if matches:
            violations.append(f"Found {desc} in {file_path} (match count: {len(matches)})")

    return violations


def main():
    print("=== CodeAtlas Frontend Bundle Secret Scanner ===")
    total_scanned = 0
    all_violations = []

    for target in TARGET_DIRS:
        if not target.exists():
            print(f"Skipping non-existent directory: {target}")
            continue

        print(f"Scanning directory: {target}")
        for root, _, files in os.walk(target):
            for file_name in files:
                file_path = Path(root) / file_name
                if file_path.suffix.lower() in VALID_EXTENSIONS or file_name.startswith(".env"):
                    total_scanned += 1
                    violations = scan_file(file_path)
                    if violations:
                        all_violations.extend(violations)

    print(f"\nTotal files scanned: {total_scanned}")
    if all_violations:
        print("\n[!] SECURITY VIOLATIONS DETECTED IN FRONTEND SOURCE / BUNDLE:")
        for v in all_violations:
            print(f"  - {v}")
        print("\nBuild check FAILED: Sensitive credentials or server keys found in frontend code.")
        sys.exit(1)

    print("[OK] Verification PASSED: No exposed secrets, private keys, or server credentials found.")
    sys.exit(0)


if __name__ == "__main__":
    main()
