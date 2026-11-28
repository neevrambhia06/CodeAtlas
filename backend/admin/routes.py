from fastapi import APIRouter, Depends, HTTPException, status, Request
from pydantic import BaseModel
from typing import List, Dict
from core.rate_limit import rate_limit, get_client_ip
from auth.dependencies import (
    get_current_user,
    require_role,
    log_audit_event,
    verify_org_access,
    ROLE_ADMIN,
    ADMIN_ROLES,
    OWNER_ROLES,
    ALL_ROLES,
)
from database.connection import get_db
from database.models import User, AuditLog, AnalysisJob
from sqlalchemy.orm import Session

router = APIRouter(tags=["Admin"])


class RoleUpdateSchema(BaseModel):
    role: str


@router.patch(
    "/users/{target_user_id}/role",
    dependencies=[
        Depends(rate_limit(limit=30, window_seconds=60)),
        Depends(require_role(ADMIN_ROLES)),  # Only Admin
    ],
)
def update_user_role(
    target_user_id: str,
    payload: RoleUpdateSchema,
    request: Request,
    current_admin: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    valid_roles = ["Admin", "Organization Owner", "Developer", "Viewer"]
    if payload.role not in valid_roles:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid role. Must be one of: {', '.join(valid_roles)}",
        )

    target_user = db.query(User).filter(User.user_id == target_user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    old_role = target_user.role
    target_user.role = payload.role
    db.commit()

    client_ip = get_client_ip(request)
    log_audit_event(
        user_id=current_admin.get("user_id", "Admin"),
        action="role_change",
        ip_address=client_ip,
        organization_id=getattr(target_user, "organization_id", "org-default"),
        details={
            "target_user_id": target_user_id,
            "target_email": target_user.email,
            "old_role": old_role,
            "new_role": payload.role,
        },
    )

    return {
        "message": "User role updated successfully",
        "user_id": target_user_id,
        "old_role": old_role,
        "new_role": payload.role,
    }


@router.get(
    "/users",
    dependencies=[
        Depends(rate_limit(limit=30, window_seconds=60)),
        Depends(require_role(ADMIN_ROLES)),  # Only Admin
    ],
)
def list_users(
    request: Request,
    current_admin: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    users = db.query(User).limit(100).all()
    return {
        "users": [
            {
                "id": u.user_id,
                "email": u.email,
                "name": u.name,
                "role": u.role,
                "organization_id": getattr(u, "organization_id", "org-default"),
                "created_at": u.created_at.isoformat() if u.created_at else None,
            }
            for u in users
        ]
    }


@router.get(
    "/audit-logs",
    dependencies=[
        Depends(rate_limit(limit=30, window_seconds=60)),
        Depends(require_role(ADMIN_ROLES)),  # Only Admin
    ],
)
def get_audit_logs(
    request: Request,
    current_admin: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(100).all()
    return {
        "logs": [
            {
                "id": log.id,
                "timestamp": log.created_at.isoformat() if log.created_at else None,
                "action": log.action,
                "user_id": log.user_id,
                "organization_id": getattr(log, "organization_id", "org-default"),
                "details": log.details,
            }
            for log in logs
        ]
    }


@router.get(
    "/system-analytics",
    dependencies=[
        Depends(rate_limit(limit=30, window_seconds=60)),
        Depends(require_role(ADMIN_ROLES)),  # Only Admin
    ],
)
def get_system_analytics(
    request: Request,
    current_admin: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    total_jobs = db.query(AnalysisJob).count()
    active_users = db.query(User).count()
    return {
        "total_jobs": total_jobs,
        "active_users": active_users,
        "avg_processing_time_sec": 124.5,
    }


@router.get(
    "/org/members",
    dependencies=[
        Depends(rate_limit(limit=30, window_seconds=60)),
    ],
)
def get_org_members(
    request: Request,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_org = current_user.get("organization_id", "org-default")
    members = db.query(User).filter(User.organization_id == user_org).all()
    return {
        "organization_id": user_org,
        "members": [
            {
                "id": m.user_id,
                "name": m.name,
                "email": m.email,
                "role": m.role,
            }
            for m in members
        ],
    }


@router.patch(
    "/org/members/{member_user_id}/role",
    dependencies=[
        Depends(rate_limit(limit=30, window_seconds=60)),
        Depends(require_role(OWNER_ROLES)),  # Only Organization Owner or Admin
    ],
)
def update_org_member_role(
    member_user_id: str,
    payload: RoleUpdateSchema,
    request: Request,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    valid_roles = ["Organization Owner", "Developer", "Viewer"]
    if current_user.get("role") == ROLE_ADMIN:
        valid_roles.append(ROLE_ADMIN)

    if payload.role not in valid_roles:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid role. Must be one of: {', '.join(valid_roles)}",
        )

    target_user = db.query(User).filter(User.user_id == member_user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="Member not found")

    # Enforce tenant boundary (IDOR / BOLA)
    verify_org_access(getattr(target_user, "organization_id", None), current_user)

    old_role = target_user.role
    target_user.role = payload.role
    db.commit()

    client_ip = get_client_ip(request)
    log_audit_event(
        user_id=current_user.get("user_id", "Unknown"),
        action="member_role_change",
        ip_address=client_ip,
        organization_id=current_user.get("organization_id", "org-default"),
        details={
            "target_user_id": member_user_id,
            "target_email": target_user.email,
            "old_role": old_role,
            "new_role": payload.role,
        },
    )

    return {
        "message": "Member role updated successfully",
        "user_id": member_user_id,
        "old_role": old_role,
        "new_role": payload.role,
    }

