import time
from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from database.connection import get_db
from database.models import User, Repository, AnalysisJob, AuditLog
from auth.dependencies import get_current_user, log_audit_event
from auth.routes import clear_auth_cookies
from core.rate_limit import rate_limit, get_client_ip
from core.logger import logger

router = APIRouter(prefix="/users", tags=["Users"])


@router.get(
    "/me",
    dependencies=[Depends(rate_limit(limit=60, window_seconds=60))],
)
def get_current_user_profile(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Retrieve authenticated user profile, organization details, and privacy consent status.
    Aligned with India DPDP Act 2023 & GDPR transparency requirements.
    """
    user_id = current_user.get("user_id")
    db_user = db.query(User).filter(User.user_id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User profile not found")

    return {
        "user_id": db_user.user_id,
        "email": db_user.email,
        "name": db_user.name,
        "role": db_user.role,
        "organization_id": getattr(db_user, "organization_id", "org-default"),
        "auth_provider": db_user.auth_provider,
        "consent_given": getattr(db_user, "consent_given", False),
        "consent_timestamp": (
            db_user.consent_timestamp.isoformat()
            if getattr(db_user, "consent_timestamp", None)
            else None
        ),
        "consent_version": getattr(db_user, "consent_version", "v1.0"),
        "created_at": db_user.created_at.isoformat() if db_user.created_at else None,
    }


@router.delete(
    "/me",
    dependencies=[Depends(rate_limit(limit=5, window_seconds=60))],
)
def delete_user_account_and_all_data(
    request: Request,
    response: Response,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Right to Erasure / Delete Account & All Data:
    Permanently deletes user profile, owned repositories, and analysis jobs.
    Retains anonymized, immutable security records in audit_logs with IP and timestamp
    per GDPR Art. 17(3)(e) & India DPDP Act Sec. 12(3) compliance exceptions for legal claims/security.
    """
    user_id = current_user.get("user_id")
    org_id = current_user.get("organization_id", "org-default")
    client_ip = get_client_ip(request)

    db_user = db.query(User).filter(User.user_id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User account not found")

    try:
        # 1. Identify owned repositories
        # Repositories created by user or, for Owners/Admins, org-scoped repos
        if db_user.role in ("Admin", "Organization Owner"):
            owned_repos = (
                db.query(Repository)
                .filter(
                    (Repository.user_id == user_id)
                    | (Repository.organization_id == org_id)
                )
                .all()
            )
        else:
            owned_repos = (
                db.query(Repository).filter(Repository.user_id == user_id).all()
            )

        repo_ids = [r.repo_id for r in owned_repos]

        # 2. Delete all analysis jobs for those repositories
        deleted_jobs_count = 0
        if repo_ids:
            jobs = db.query(AnalysisJob).filter(AnalysisJob.repo_id.in_(repo_ids)).all()
            deleted_jobs_count = len(jobs)
            for j in jobs:
                db.delete(j)

        # 3. Delete owned repositories
        deleted_repos_count = len(owned_repos)
        for r in owned_repos:
            db.delete(r)

        # 4. Anonymize user_id on previous audit logs to preserve tamper-evident security history
        anonymized_user_id = f"anonymized-{user_id[:8]}"
        existing_logs = db.query(AuditLog).filter(AuditLog.user_id == user_id).all()
        for log in existing_logs:
            log.user_id = anonymized_user_id
            if log.details and isinstance(log.details, dict):
                clean_details = dict(log.details)
                if "email" in clean_details:
                    clean_details["email"] = "[ANONYMIZED_EMAIL]"
                log.details = clean_details

        # 5. Delete the user profile permanently
        db.delete(db_user)
        db.commit()

        # 6. Record immutable security event for account deletion in audit_logs
        log_audit_event(
            user_id=anonymized_user_id,
            action="data_deletion",
            ip_address=client_ip,
            organization_id=org_id,
            details={
                "deleted_user_id_hash": str(hash(user_id)),
                "deleted_repos_count": deleted_repos_count,
                "deleted_jobs_count": deleted_jobs_count,
                "status": "permanently_deleted",
                "timestamp": time.time(),
                "compliance": "India DPDP Act & GDPR Art. 17 Right to Erasure",
            },
        )

        # 7. Clear authentication cookies
        clear_auth_cookies(response)

        logger.info(
            f"Account deleted successfully: user={user_id}, repos={deleted_repos_count}, jobs={deleted_jobs_count}",
            extra={"operation": "Delete Account", "user_id": user_id, "ip": client_ip},
        )

        return {
            "message": "Account and all associated personal data permanently deleted.",
            "deleted_user_id": user_id,
            "deleted_repos_count": deleted_repos_count,
            "deleted_jobs_count": deleted_jobs_count,
        }

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to cascade delete user data: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to complete account deletion cascade.",
        )
