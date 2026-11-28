"""
CodeAtlas Firestore Database Layer
Direct integration with Google Cloud Firestore (Firebase Project: codeatlas-ai-app).
Provides document-based repository methods with tenant-isolation support.
"""

import os
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from google.cloud import firestore
from google.cloud.firestore_v1.base_query import FieldFilter

PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "codeatlas-ai-app")

_client: Optional[firestore.Client] = None


def get_firestore_client() -> firestore.Client:
    """Singleton getter for the Firestore client."""
    global _client
    if _client is None:
        _client = firestore.Client(project=PROJECT_ID)
    return _client


# ---------------------------------------------------------------------------
# USERS COLLECTION
# ---------------------------------------------------------------------------

def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    db = get_firestore_client()
    doc = db.collection("users").document(user_id).get()
    return doc.to_dict() if doc.exists else None


def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    db = get_firestore_client()
    query = db.collection("users").where(filter=FieldFilter("email", "==", email)).limit(1)
    docs = list(query.stream())
    return docs[0].to_dict() if docs else None


def save_user(user_data: Dict[str, Any]) -> Dict[str, Any]:
    db = get_firestore_client()
    user_id = user_data["user_id"]
    if "created_at" not in user_data or not user_data["created_at"]:
        user_data["created_at"] = datetime.now(timezone.utc).isoformat()
    if "organization_id" not in user_data or not user_data["organization_id"]:
        user_data["organization_id"] = "default_org"
    db.collection("users").document(user_id).set(user_data, merge=True)
    return user_data


# ---------------------------------------------------------------------------
# REPOSITORIES COLLECTION
# ---------------------------------------------------------------------------

def get_repository_by_id(repo_id: str) -> Optional[Dict[str, Any]]:
    db = get_firestore_client()
    doc = db.collection("repositories").document(repo_id).get()
    return doc.to_dict() if doc.exists else None


def list_repositories(organization_id: Optional[str] = None, limit: int = 50) -> List[Dict[str, Any]]:
    db = get_firestore_client()
    query = db.collection("repositories")
    if organization_id:
        query = query.where(filter=FieldFilter("organization_id", "==", organization_id))
    docs = query.limit(limit).stream()
    return [d.to_dict() for d in docs]


def save_repository(repo_data: Dict[str, Any]) -> Dict[str, Any]:
    db = get_firestore_client()
    repo_id = repo_data["repo_id"]
    if "created_at" not in repo_data or not repo_data["created_at"]:
        repo_data["created_at"] = datetime.now(timezone.utc).isoformat()
    if "organization_id" not in repo_data or not repo_data["organization_id"]:
        repo_data["organization_id"] = "default_org"
    db.collection("repositories").document(repo_id).set(repo_data, merge=True)
    return repo_data


def delete_repository(repo_id: str) -> bool:
    db = get_firestore_client()
    db.collection("repositories").document(repo_id).delete()
    return True


# ---------------------------------------------------------------------------
# ANALYSIS JOBS COLLECTION
# ---------------------------------------------------------------------------

def get_job_by_id(job_id: str) -> Optional[Dict[str, Any]]:
    db = get_firestore_client()
    doc = db.collection("analysis_jobs").document(job_id).get()
    return doc.to_dict() if doc.exists else None


def list_jobs(organization_id: Optional[str] = None, repo_id: Optional[str] = None, limit: int = 50) -> List[Dict[str, Any]]:
    db = get_firestore_client()
    query = db.collection("analysis_jobs")
    if organization_id:
        query = query.where(filter=FieldFilter("organization_id", "==", organization_id))
    if repo_id:
        query = query.where(filter=FieldFilter("repo_id", "==", repo_id))
    docs = query.limit(limit).stream()
    return [d.to_dict() for d in docs]


def save_job(job_data: Dict[str, Any]) -> Dict[str, Any]:
    db = get_firestore_client()
    job_id = job_data["job_id"]
    now_iso = datetime.now(timezone.utc).isoformat()
    if "created_at" not in job_data or not job_data["created_at"]:
        job_data["created_at"] = now_iso
    job_data["updated_at"] = now_iso
    if "organization_id" not in job_data or not job_data["organization_id"]:
        job_data["organization_id"] = "default_org"
    db.collection("analysis_jobs").document(job_id).set(job_data, merge=True)
    return job_data


# ---------------------------------------------------------------------------
# AUDIT LOGS COLLECTION
# ---------------------------------------------------------------------------

def log_audit(user_id: str, action: str, details: Optional[Dict[str, Any]] = None, organization_id: str = "default_org") -> Dict[str, Any]:
    db = get_firestore_client()
    log_data = {
        "user_id": user_id,
        "action": action,
        "details": details or {},
        "organization_id": organization_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    doc_ref = db.collection("audit_logs").document()
    log_data["id"] = doc_ref.id
    doc_ref.set(log_data)
    return log_data
