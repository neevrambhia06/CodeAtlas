"""
CodeAtlas Database Migration: SQLite / Postgres -> Cloud Firestore
Target Project: codeatlas-ai-app
"""

import os
import json
import sqlite3
from datetime import datetime
from google.cloud import firestore

PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "codeatlas-ai-app")
SQLITE_DB_PATH = os.path.join(os.path.dirname(__file__), "..", "backend", "codeatlas.db")


def get_firestore_client():
    return firestore.Client(project=PROJECT_ID)


def migrate_users(db, cursor):
    print("\n--- Migrating Users ---")
    cursor.execute("SELECT * FROM users")
    rows = cursor.fetchall()
    count = 0
    for row in rows:
        data = dict(row)
        user_id = data.get("user_id")
        if not user_id:
            continue
        if "organization_id" not in data or not data["organization_id"]:
            data["organization_id"] = "default_org"
        db.collection("users").document(user_id).set(data)
        count += 1
        print(f"  [OK] User migrated: {data.get('email')} ({user_id})")
    print(f"Total Users Migrated: {count}")


def migrate_repositories(db, cursor):
    print("\n--- Migrating Repositories ---")
    cursor.execute("SELECT * FROM repositories")
    rows = cursor.fetchall()
    count = 0
    for row in rows:
        data = dict(row)
        repo_id = data.get("repo_id")
        if not repo_id:
            continue
        if "organization_id" not in data or not data["organization_id"]:
            data["organization_id"] = "default_org"
        db.collection("repositories").document(repo_id).set(data)
        count += 1
        print(f"  [OK] Repo migrated: {data.get('name')} ({repo_id})")
    print(f"Total Repositories Migrated: {count}")


def migrate_analysis_jobs(db, cursor):
    print("\n--- Migrating Analysis Jobs ---")
    cursor.execute("SELECT * FROM analysis_jobs")
    rows = cursor.fetchall()
    count = 0
    for row in rows:
        data = dict(row)
        job_id = data.get("job_id")
        if not job_id:
            continue

        # Parse JSON fields if they are stringified
        for json_field in ("findings", "graph_preview"):
            val = data.get(json_field)
            if isinstance(val, str) and val.strip():
                try:
                    data[json_field] = json.loads(val)
                except Exception:
                    pass
            elif val is None:
                data[json_field] = {}

        if "organization_id" not in data or not data["organization_id"]:
            data["organization_id"] = "default_org"

        db.collection("analysis_jobs").document(job_id).set(data)
        count += 1
        print(f"  [OK] Job migrated: {data.get('project_name', 'Unknown')} ({job_id})")
    print(f"Total Analysis Jobs Migrated: {count}")


def migrate_audit_logs(db, cursor):
    print("\n--- Migrating Audit Logs ---")
    cursor.execute("SELECT * FROM audit_logs")
    rows = cursor.fetchall()
    count = 0
    for row in rows:
        data = dict(row)
        log_id = str(data.get("id", count + 1))
        details = data.get("details")
        if isinstance(details, str) and details.strip():
            try:
                data["details"] = json.loads(details)
            except Exception:
                pass
        elif details is None:
            data["details"] = {}

        if "organization_id" not in data or not data["organization_id"]:
            data["organization_id"] = "default_org"

        db.collection("audit_logs").document(log_id).set(data)
        count += 1
        print(f"  [OK] Audit log migrated: action={data.get('action')} (id={log_id})")
    print(f"Total Audit Logs Migrated: {count}")


def check_production_guard():
    env = os.getenv("ENVIRONMENT", "").lower() or os.getenv("ENV", "").lower()
    if env == "production":
        raise RuntimeError("Migration scripts cannot be executed in production environment without explicit approval")


def main():
    check_production_guard()
    print(f"Connecting to Firestore (project={PROJECT_ID})...")
    db = get_firestore_client()
    print("Connecting to local SQLite database...")
    sqlite_conn = sqlite3.connect(SQLITE_DB_PATH)
    sqlite_conn.row_factory = sqlite3.Row
    cursor = sqlite_conn.cursor()

    try:
        migrate_users(db, cursor)
        migrate_repositories(db, cursor)
        migrate_analysis_jobs(db, cursor)
        migrate_audit_logs(db, cursor)
        print("\nSUCCESS: All data successfully migrated to Firestore!")
    finally:
        sqlite_conn.close()


if __name__ == "__main__":
    main()
