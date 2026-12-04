from fastapi import Request, HTTPException, Depends
from typing import List, Optional, Dict, Any
from .auth_handler import decode_jwt
from database.connection import SessionLocal
from database.models import AuditLog
from core.logger import logger

# Defined RBAC Roles
ROLE_ADMIN = "Admin"
ROLE_ORG_OWNER = "Organization Owner"
ROLE_DEVELOPER = "Developer"
ROLE_VIEWER = "Viewer"

ALL_ROLES = [ROLE_ADMIN, ROLE_ORG_OWNER, ROLE_DEVELOPER, ROLE_VIEWER]
WRITE_ROLES = [ROLE_ADMIN, ROLE_ORG_OWNER, ROLE_DEVELOPER]
ADMIN_ROLES = [ROLE_ADMIN]
OWNER_ROLES = [ROLE_ADMIN, ROLE_ORG_OWNER]


def log_audit_event(
    user_id: str,
    action: str,
    details: Optional[Dict[str, Any]] = None,
    organization_id: Optional[str] = None,
    ip_address: Optional[str] = None,
):
    """Persist security audit event with tenant context and client IP."""
    try:
        db = SessionLocal()
        payload = dict(details or {})
        if ip_address:
            payload["ip_address"] = ip_address
        new_log = AuditLog(
            user_id=user_id,
            action=action,
            ip_address=ip_address,
            details=payload,
            organization_id=organization_id or "org-default",
        )
        db.add(new_log)
        db.commit()
    except Exception as e:
        logger.error(f"Failed to write audit log: {e}")
    finally:
        db.close()
    logger.info(
        f"AUDIT_LOG - User: {user_id}, Org: {organization_id}, Action: {action}, IP: {ip_address}, Details: {details}"
    )


def get_token_from_request(request: Request) -> Optional[str]:
    """
    Extract JWT token prioritizing HttpOnly cookie, then falling back to
    the Authorization header (Bearer token) for CLI/API clients.
    """
    # 1. HttpOnly access_token cookie
    token = request.cookies.get("access_token")
    if token:
        return token

    # 2. Authorization header fallback
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        return auth_header[7:].strip()

    return None


def get_current_user(request: Request) -> Dict[str, Any]:
    """
    FastAPI dependency that extracts and validates the JWT from cookie or header.
    Returns the user payload dict and populates request.state.user.
    Raises HTTP 401 if token is missing or invalid.
    """
    token = get_token_from_request(request)
    if not token:
        log_audit_event(
            "Anonymous", "permission-denied", {"reason": "Missing authentication token"}
        )
        raise HTTPException(
            status_code=401, detail="Authentication credentials were not provided"
        )

    payload = decode_jwt(token, expected_type="access")
    if not payload:
        log_audit_event(
            "Anonymous", "permission-denied", {"reason": "Invalid or expired token"}
        )
        raise HTTPException(status_code=401, detail="Invalid or expired access token")

    # Normalize role for consistent RBAC checking
    raw_role = payload.get("role", ROLE_DEVELOPER)
    # Match standard case
    role_map = {
        "admin": ROLE_ADMIN,
        "organization owner": ROLE_ORG_OWNER,
        "org owner": ROLE_ORG_OWNER,
        "owner": ROLE_ORG_OWNER,
        "developer": ROLE_DEVELOPER,
        "viewer": ROLE_VIEWER,
    }
    normalized_role = role_map.get(str(raw_role).lower(), raw_role)
    payload["role"] = normalized_role
    payload["organization_id"] = payload.get("organization_id", "org-default")

    request.state.user = payload
    return payload


class RoleChecker:
    """
    Dependency for RBAC enforcement on routes.
    Allows specifying permissible roles, e.g. require_role([ROLE_ADMIN, ROLE_DEVELOPER]).
    """

    def __init__(self, allowed_roles: List[str]):
        # Store in lowercase for robust comparison
        self.allowed_roles = [r.lower() for r in allowed_roles]

    def __call__(
        self, user: Dict[str, Any] = Depends(get_current_user)
    ) -> Dict[str, Any]:
        user_role = str(user.get("role", "")).lower()
        user_id = user.get("user_id", "Unknown")
        org_id = user.get("organization_id", "org-default")

        # Admin always passes role checks
        if user_role == ROLE_ADMIN.lower() or user_role in self.allowed_roles:
            return user

        log_audit_event(
            user_id,
            "permission-denied",
            {
                "reason": "Insufficient role",
                "user_role": user.get("role"),
                "required_roles": self.allowed_roles,
            },
            organization_id=org_id,
        )
        raise HTTPException(
            status_code=403,
            detail=f"Operation not permitted. Required role: {', '.join(self.allowed_roles)}",
        )


def require_role(roles: List[str]):
    """Helper returning a RoleChecker dependency instance."""
    return RoleChecker(roles)


def verify_org_access(
    resource_org_id: str,
    user: Dict[str, Any],
    raise_404_on_mismatch: bool = False,
) -> None:
    """
    IDOR Prevention helper:
    Strictly verifies that a requested resource's organization matches the
    authenticated user's organization_id.
    Global Admin role is permitted cross-organization access for system oversight.
    """
    user_org = user.get("organization_id", "org-default")
    user_role = str(user.get("role", "")).lower()

    if user_role == ROLE_ADMIN.lower():
        return  # Admin access

    if not resource_org_id or resource_org_id != user_org:
        user_id = user.get("user_id", "Unknown")
        log_audit_event(
            user_id,
            "idor-blocked",
            {
                "user_org": user_org,
                "target_org": resource_org_id,
                "action": "cross-org-access-attempt",
            },
            organization_id=user_org,
        )
        if raise_404_on_mismatch:
            raise HTTPException(status_code=404, detail="Resource not found")
        raise HTTPException(
            status_code=403,
            detail="Access denied: Resource does not belong to your organization",
        )
