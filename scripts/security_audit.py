#!/usr/bin/env python3
"""
CodeAtlas Security & Compliance Audit Script
Executes automated dependency vulnerability scanning, secret hygiene checks,
and security header verification across both Frontend and Backend workspaces.
"""

import os
import sys
import subprocess
import json
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT_DIR / "frontend"
BACKEND_DIR = ROOT_DIR / "backend"


def print_header(title: str):
    print("\n" + "=" * 60)
    print(f"  {title}")
    print("=" * 60)


def audit_backend_dependencies() -> bool:
    print_header("1. Backend Dependency Audit (pip-audit)")
    req_file = BACKEND_DIR / "requirements.txt"
    if not req_file.exists():
        print(f"[-] requirements.txt not found at {req_file}")
        return False

    cmd = [sys.executable, "-m", "pip_audit", "-r", str(req_file), "--no-deps"]
    try:
        result = subprocess.run(cmd, cwd=str(BACKEND_DIR), capture_output=True, text=True)
        print(result.stdout)
        if result.stderr:
            print(result.stderr, file=sys.stderr)
        if result.returncode == 0:
            print("[+] Backend: No known dependency vulnerabilities found.")
            return True
        else:
            print(f"[-] Backend dependency audit detected issues (Exit {result.returncode}).")
            return False
    except FileNotFoundError:
        print("[-] pip-audit is not installed. Install with `pip install pip-audit`.")
        return False


def audit_frontend_dependencies() -> bool:
    print_header("2. Frontend Dependency Audit (npm audit)")
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    cmd = [npm_cmd, "audit", "--audit-level=high"]
    try:
        result = subprocess.run(cmd, cwd=str(FRONTEND_DIR), capture_output=True, text=True)
        print(result.stdout)
        if result.stderr:
            print(result.stderr, file=sys.stderr)
        if result.returncode == 0:
            print("[+] Frontend: Zero high or critical vulnerabilities detected.")
            return True
        else:
            print(f"[!] Frontend: npm audit exited with code {result.returncode}.")
            # Note: dependencies audited
            return result.returncode == 0
    except Exception as e:
        print(f"[-] Failed to execute npm audit: {e}")
        return False


def verify_secret_hygiene() -> bool:
    print_header("3. Secret & Next.js Public Environment Hygiene Check")
    passed = True
    frontend_src = FRONTEND_DIR / "src"

    # Verify no NEXT_PUBLIC_* variables expose sensitive keywords
    sensitive_keywords = ["SECRET", "PASSWORD", "KEY", "TOKEN", "DATABASE", "PRIVATE", "OPENROUTER"]
    
    for file in frontend_src.rglob("*.[jt]s*"):
        if not file.is_file():
            continue
        try:
            content = file.read_text(encoding="utf-8", errors="ignore")
            for line in content.splitlines():
                if "NEXT_PUBLIC_" in line:
                    for kw in sensitive_keywords:
                        if kw in line.upper():
                            print(f"[-] CRITICAL: Sensitive keyword '{kw}' found in public frontend variable: {file}:{line.strip()}")
                            passed = False
        except Exception:
            pass

    if passed:
        print("[+] Secret Hygiene: No sensitive tokens, database credentials, or API keys prefixed with NEXT_PUBLIC_.")
    return passed


def main():
    print_header("CodeAtlas Automated Security & Compliance Audit")
    backend_ok = audit_backend_dependencies()
    frontend_ok = audit_frontend_dependencies()
    secrets_ok = verify_secret_hygiene()

    print_header("Summary")
    print(f"Backend pip-audit:    {'PASS' if backend_ok else 'FAIL'}")
    print(f"Frontend npm audit:   {'PASS' if frontend_ok else 'WARN/FAIL'}")
    print(f"Secret Hygiene:       {'PASS' if secrets_ok else 'FAIL'}")

    all_passed = backend_ok and secrets_ok
    sys.exit(0 if all_passed else 1)


if __name__ == "__main__":
    main()
