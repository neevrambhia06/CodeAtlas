from fastapi import APIRouter, Request, Response, HTTPException, Depends
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone
import re
from core.rate_limit import rate_limit, get_client_ip
from .auth_handler import sign_jwt, decode_jwt, sign_mfa_pending_token
from .dependencies import log_audit_event, get_current_user, ROLE_DEVELOPER
from .mfa_handler import (
    encrypt_mfa_secret,
    decrypt_mfa_secret,
    generate_recovery_codes,
    verify_recovery_code,
    verify_totp,
    generate_totp_setup_info,
)
import uuid
import time
import os
import secrets
import hmac
import argon2
import bcrypt
from database.connection import get_db
from database.models import User
from sqlalchemy.orm import Session
from authlib.integrations.starlette_client import OAuth
from fastapi.responses import RedirectResponse, JSONResponse

router = APIRouter()

# Argon2id password hasher (Industry recommended standard)
_argon2_hasher = argon2.PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=4,
    hash_len=32,
    type=argon2.Type.ID,
)

# Cookie security settings
COOKIE_SECURE = (
    os.getenv("COOKIE_SECURE", "false").lower() in ("true", "1", "yes")
    or os.getenv("ENVIRONMENT", "development").lower() == "production"
)

# OAuth Setup (Google & GitHub)
oauth = OAuth()
oauth.register(
    name="google",
    client_id=os.getenv("GOOGLE_CLIENT_ID", "dummy_google_client_id"),
    client_secret=os.getenv("GOOGLE_CLIENT_SECRET", "dummy_google_secret"),
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={"scope": "openid email profile"},
)

oauth.register(
    name="github",
    client_id=os.getenv("GITHUB_CLIENT_ID", "dummy_github_client_id"),
    client_secret=os.getenv("GITHUB_CLIENT_SECRET", "dummy_github_secret"),
    access_token_url="https://github.com/login/oauth/access_token",
    authorize_url="https://github.com/login/oauth/authorize",
    api_base_url="https://api.github.com/",
    client_kwargs={"scope": "user:email"},
)

# Rate limiting dictionary for email login attempts
email_login_attempts = {}


def set_auth_cookies(response: Response, token_data: dict) -> None:
    """
    Set short-lived access token and refresh token in HttpOnly, Secure,
    SameSite=Strict cookies to prevent XSS credential theft.
    Also issues a non-HttpOnly, SameSite=Strict csrf_token cookie for Double-Submit CSRF protection.
    """
    response.set_cookie(
        key="access_token",
        value=token_data["access_token"],
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="strict",
        max_age=900,  # 15 minutes
        path="/",
    )
    if "refresh_token" in token_data:
        response.set_cookie(
            key="refresh_token",
            value=token_data["refresh_token"],
            httponly=True,
            secure=COOKIE_SECURE,
            samesite="strict",
            max_age=604800,  # 7 days
            path="/auth",
        )
    csrf_token = secrets.token_hex(32)
    response.set_cookie(
        key="csrf_token",
        value=csrf_token,
        httponly=False,  # Accessible to client JavaScript to include in X-CSRF-Token header
        secure=COOKIE_SECURE,
        samesite="strict",
        max_age=604800,  # 7 days
        path="/",
    )


def clear_auth_cookies(response: Response) -> None:
    """Clear session cookies upon logout."""
    response.delete_cookie(key="access_token", path="/", samesite="strict")
    response.delete_cookie(key="refresh_token", path="/auth", samesite="strict")
    response.delete_cookie(key="csrf_token", path="/", samesite="strict")


class UserLoginSchema(BaseModel):
    email: EmailStr
    password: str


class UserRegisterSchema(BaseModel):
    """Self-service sign-up payload.

    `role` and `organization_id` are deliberately not fields: both are assigned
    by the server. Older clients that still send them are not rejected; pydantic
    drops unknown fields, so the values are simply ignored.
    """

    name: str
    email: EmailStr
    password: str
    consent_given: bool = False
    consent_version: Optional[str] = "v1.0"


def new_personal_org_id() -> str:
    """A fresh personal workspace ID for a new user.

    Uses the full 128-bit UUID: tenant isolation is keyed on this value, so a
    collision would silently merge two users' workspaces.
    """
    return f"org-{uuid.uuid4().hex}"


class RefreshTokenSchema(BaseModel):
    refresh_token: Optional[str] = None


class MfaVerifySchema(BaseModel):
    code: str


class MfaChallengeSchema(BaseModel):
    mfa_token: str
    code: str


class MfaDisableSchema(BaseModel):
    password: str
    code: str


class ChangePasswordSchema(BaseModel):
    current_password: str
    new_password: str


def validate_password_complexity(password: str) -> None:
    """
    Enforce password complexity:
    - Minimum 8 characters
    - At least 1 uppercase letter
    - At least 1 lowercase letter
    - At least 1 digit
    - At least 1 special character
    """
    if len(password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 8 characters long.",
        )
    if not re.search(r"[A-Z]", password):
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least one uppercase letter.",
        )
    if not re.search(r"[a-z]", password):
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least one lowercase letter.",
        )
    if not re.search(r"\d", password):
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least one digit.",
        )
    if not re.search(r"[!@#$%^&*()_+\-=\[\]{};':\"\\|,.<>\/?~`]", password):
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least one special character.",
        )


def get_password_hash(password: str) -> str:
    """Hash password using Argon2id."""
    return _argon2_hasher.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify password supporting Argon2id as primary and bcrypt as fallback.
    """
    if not hashed_password:
        return False
    if hashed_password.startswith("$argon2"):
        try:
            return _argon2_hasher.verify(hashed_password, plain_password)
        except argon2.exceptions.VerifyMismatchError:
            return False
        except Exception:
            return False
    elif hashed_password.startswith("$2"):  # bcrypt ($2a$, $2b$, $2y$)
        try:
            return bcrypt.checkpw(
                plain_password.encode("utf-8"), hashed_password.encode("utf-8")
            )
        except Exception:
            return False
    return False


@router.post(
    "/register", dependencies=[Depends(rate_limit(limit=5, window_seconds=60))]
)
def register(
    request: Request,
    response: Response,
    user: UserRegisterSchema,
    db: Session = Depends(get_db),
):
    client_ip = get_client_ip(request)

    # India DPDP Act 2023 & GDPR Art. 7 compliance: Consent must be affirmative and explicit
    if not user.consent_given:
        raise HTTPException(
            status_code=400,
            detail="Explicit, affirmative consent to the Privacy Policy and Data Processing Terms is required under India DPDP Act and GDPR.",
        )

    normalized_email = user.email.strip().lower()

    if db.query(User).filter(User.email == normalized_email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    validate_password_complexity(user.password)

    user_id = str(uuid.uuid4())
    # Server-assigned identity: never trust a client-chosen role or tenant.
    # Joining an existing organization will go through invites (later phase).
    role = ROLE_DEVELOPER
    org_id = new_personal_org_id()
    hashed_password = get_password_hash(user.password)

    new_user = User(
        user_id=user_id,
        email=normalized_email,
        name=user.name,
        password=hashed_password,
        role=role,
        organization_id=org_id,
        auth_provider="email",
        consent_given=True,
        consent_timestamp=datetime.now(timezone.utc),
        consent_version=user.consent_version or "v1.0",
    )
    db.add(new_user)
    db.commit()

    token_data = sign_jwt(user_id, role, org_id, normalized_email)
    set_auth_cookies(response, token_data)

    log_audit_event(
        user_id,
        "register",
        {
            "email": normalized_email,
            "role": role,
            "consent_version": user.consent_version or "v1.0",
        },
        organization_id=org_id,
        ip_address=client_ip,
    )
    return {
        "message": "User created successfully",
        "user_id": user_id,
        "organization_id": org_id,
        "role": role,
        "consent_given": True,
    }


@router.get("/csrf-token")
def get_csrf_token(response: Response):
    """
    Issue a fresh Double-Submit CSRF token in a cookie and response body.
    Safe for frontend clients to initialize before state-changing mutations.
    """
    token = secrets.token_hex(32)
    response.set_cookie(
        key="csrf_token",
        value=token,
        httponly=False,
        secure=COOKIE_SECURE,
        samesite="strict",
        max_age=604800,  # 7 days
        path="/",
    )
    return {"csrf_token": token}


@router.post("/login", dependencies=[Depends(rate_limit(limit=5, window_seconds=60))])
def login(
    request: Request,
    response: Response,
    user: UserLoginSchema,
    db: Session = Depends(get_db),
):
    client_ip = get_client_ip(request)
    normalized_email = user.email.strip().lower()

    # Rate limiting per email (max 5 attempts per 5 minutes)
    now = time.time()
    attempts = [
        t for t in email_login_attempts.get(normalized_email, []) if now - t < 300
    ]
    if len(attempts) >= 5:
        raise HTTPException(
            status_code=429, detail="Too many login attempts for this email"
        )
    attempts.append(now)
    email_login_attempts[normalized_email] = attempts

    db_user = db.query(User).filter(User.email == normalized_email).first()
    if not db_user:
        # Dummy Argon2id verification to prevent user enumeration via timing analysis
        _dummy_hash = "$argon2id$v=19$m=65536,t=3,p=4$dummySalt123456789012$dummyHashValueToConsumeVerificationTime12345="
        try:
            _argon2_hasher.verify(_dummy_hash, user.password)
        except Exception:
            pass
        log_audit_event(
            "Anonymous",
            "failed_login",
            {
                "email": normalized_email,
                "alert": "Failed login attempt",
                "reason": "user_not_found",
            },
            ip_address=client_ip,
        )
        raise HTTPException(status_code=401, detail="Invalid login credentials")

    if not verify_password(user.password, db_user.password):
        log_audit_event(
            "Anonymous",
            "failed_login",
            {
                "email": normalized_email,
                "alert": "Failed login attempt",
                "reason": "invalid_password",
            },
            ip_address=client_ip,
        )
        raise HTTPException(status_code=401, detail="Invalid login credentials")

    # Clear attempts on success
    if normalized_email in email_login_attempts:
        del email_login_attempts[normalized_email]

    org_id = getattr(db_user, "organization_id", "org-default") or "org-default"

    # MFA Protection: If TOTP 2FA is active, issue temporary challenge token
    if getattr(db_user, "mfa_enabled", False):
        mfa_token = sign_mfa_pending_token(db_user.user_id, db_user.email, org_id)
        log_audit_event(
            db_user.user_id,
            "login_mfa_challenge_issued",
            {"email": normalized_email},
            organization_id=org_id,
            ip_address=client_ip,
        )
        return {
            "mfa_required": True,
            "mfa_token": mfa_token,
            "message": "Two-factor authentication code required",
        }
    token_data = sign_jwt(db_user.user_id, db_user.role, org_id, db_user.email)
    set_auth_cookies(response, token_data)

    log_audit_event(
        db_user.user_id,
        "login",
        {"email": normalized_email},
        organization_id=org_id,
        ip_address=client_ip,
    )

    cookie_only = (
        os.getenv("COOKIE_ONLY_AUTH", "false").lower() in ("true", "1")
        or request.headers.get("X-Auth-Mode") == "cookie"
    )
    resp = {
        "message": "Login successful",
        "role": db_user.role,
        "name": db_user.name or "",
        "email": db_user.email or "",
        "organization_id": org_id,
        "must_change_password": getattr(db_user, "must_change_password", False),
    }
    if not cookie_only:
        resp["access_token"] = token_data["access_token"]
        resp["token_type"] = "bearer"
    return resp


@router.post("/mfa/setup")
def setup_mfa(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Generate a new TOTP secret, provisioning URI, and recovery codes.
    Temporarily stores the encrypted secret until verified.
    """
    user_id = current_user.get("user_id") or current_user.get("sub")
    db_user = db.query(User).filter(User.user_id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")

    if db_user.mfa_enabled:
        raise HTTPException(
            status_code=400, detail="MFA is already enabled on this account"
        )

    new_secret, provisioning_uri = generate_totp_setup_info(
        db_user.email, issuer="CodeAtlas"
    )
    plain_recovery_codes, hashed_recovery_codes = generate_recovery_codes(8)

    db_user.mfa_secret = encrypt_mfa_secret(new_secret)
    db_user.mfa_recovery_codes = hashed_recovery_codes
    db.commit()

    return {
        "secret": new_secret,
        "provisioning_uri": provisioning_uri,
        "recovery_codes": plain_recovery_codes,
    }


@router.post(
    "/mfa/verify",
    dependencies=[Depends(rate_limit(limit=5, window_seconds=60))],
)
def verify_mfa_setup(
    payload: MfaVerifySchema,
    request: Request,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Verify initial TOTP code to confirm authenticator app setup and activate MFA.
    """
    user_id = current_user.get("user_id") or current_user.get("sub")
    db_user = db.query(User).filter(User.user_id == user_id).first()
    if not db_user or not db_user.mfa_secret:
        raise HTTPException(status_code=400, detail="MFA setup has not been initiated")

    plain_secret = decrypt_mfa_secret(db_user.mfa_secret)
    if not verify_totp(plain_secret, payload.code):
        raise HTTPException(status_code=400, detail="Invalid MFA verification code")

    db_user.mfa_enabled = True
    db.commit()

    client_ip = get_client_ip(request)
    log_audit_event(
        db_user.user_id,
        "mfa_enabled",
        {"email": db_user.email},
        organization_id=getattr(db_user, "organization_id", "org-default"),
        ip_address=client_ip,
    )
    return {"message": "MFA enabled successfully"}


@router.post(
    "/mfa/challenge",
    dependencies=[Depends(rate_limit(limit=5, window_seconds=60))],
)
def challenge_mfa(
    payload: MfaChallengeSchema,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    """
    Complete login by presenting a TOTP code or a single-use recovery code.
    Issues final JWT tokens and session cookies upon verification.
    """
    client_ip = get_client_ip(request)
    mfa_payload = decode_jwt(payload.mfa_token, expected_type="mfa_pending")
    if not mfa_payload:
        raise HTTPException(
            status_code=401, detail="Invalid or expired MFA session token"
        )

    user_id = mfa_payload.get("sub")
    db_user = db.query(User).filter(User.user_id == user_id).first()
    if not db_user or not db_user.mfa_enabled or not db_user.mfa_secret:
        raise HTTPException(status_code=400, detail="MFA is not enabled for this user")

    plain_secret = decrypt_mfa_secret(db_user.mfa_secret)
    code = payload.code.strip()

    is_valid_totp = verify_totp(plain_secret, code)
    if not is_valid_totp:
        is_valid_recovery, updated_codes = verify_recovery_code(
            code, db_user.mfa_recovery_codes or []
        )
        if is_valid_recovery:
            db_user.mfa_recovery_codes = updated_codes
            db.commit()
            log_audit_event(
                db_user.user_id,
                "mfa_recovery_code_used",
                {"remaining_codes": len(updated_codes)},
                organization_id=getattr(db_user, "organization_id", "org-default"),
                ip_address=client_ip,
            )
        else:
            log_audit_event(
                db_user.user_id,
                "mfa_challenge_failed",
                {"reason": "invalid_code"},
                organization_id=getattr(db_user, "organization_id", "org-default"),
                ip_address=client_ip,
            )
            raise HTTPException(
                status_code=401, detail="Invalid MFA code or recovery code"
            )

    org_id = getattr(db_user, "organization_id", "org-default") or "org-default"
    token_data = sign_jwt(db_user.user_id, db_user.role, org_id, db_user.email)
    set_auth_cookies(response, token_data)

    log_audit_event(
        db_user.user_id,
        "login_mfa_success",
        {"email": db_user.email},
        organization_id=org_id,
        ip_address=client_ip,
    )

    cookie_only = (
        os.getenv("COOKIE_ONLY_AUTH", "false").lower() in ("true", "1")
        or request.headers.get("X-Auth-Mode") == "cookie"
    )
    resp = {
        "message": "Login successful",
        "role": db_user.role,
        "name": db_user.name or "",
        "email": db_user.email or "",
        "organization_id": org_id,
        "must_change_password": getattr(db_user, "must_change_password", False),
    }
    if not cookie_only:
        resp["access_token"] = token_data["access_token"]
        resp["token_type"] = "bearer"
    return resp


@router.post("/mfa/disable")
def disable_mfa(
    payload: MfaDisableSchema,
    request: Request,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Disable MFA on an account. Requires validating current password and a valid TOTP/recovery code.
    """
    user_id = current_user.get("user_id") or current_user.get("sub")
    db_user = db.query(User).filter(User.user_id == user_id).first()
    if not db_user or not db_user.mfa_enabled or not db_user.mfa_secret:
        raise HTTPException(
            status_code=400, detail="MFA is not enabled on this account"
        )

    if not verify_password(payload.password, db_user.password):
        raise HTTPException(status_code=401, detail="Invalid password")

    plain_secret = decrypt_mfa_secret(db_user.mfa_secret)
    code = payload.code.strip()
    is_valid_totp = verify_totp(plain_secret, code)
    if not is_valid_totp:
        is_valid_recovery, _ = verify_recovery_code(
            code, db_user.mfa_recovery_codes or []
        )
        if not is_valid_recovery:
            raise HTTPException(status_code=400, detail="Invalid MFA verification code")

    db_user.mfa_enabled = False
    db_user.mfa_secret = None
    db_user.mfa_recovery_codes = []
    db.commit()

    client_ip = get_client_ip(request)
    log_audit_event(
        db_user.user_id,
        "mfa_disabled",
        {"email": db_user.email},
        organization_id=getattr(db_user, "organization_id", "org-default"),
        ip_address=client_ip,
    )
    return {"message": "MFA disabled successfully"}


@router.get("/mfa/status")
def get_mfa_status(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return whether MFA is currently enabled for the authenticated user."""
    user_id = current_user.get("user_id") or current_user.get("sub")
    db_user = db.query(User).filter(User.user_id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    return {
        "mfa_enabled": bool(db_user.mfa_enabled),
        "recovery_codes_count": (
            len(db_user.mfa_recovery_codes or []) if db_user.mfa_enabled else 0
        ),
    }


@router.post("/refresh")
def refresh_token(
    request: Request,
    response: Response,
    body: Optional[RefreshTokenSchema] = None,
    db: Session = Depends(get_db),
):
    """
    Issue a new short-lived access token using a valid refresh token
    from HttpOnly cookie or request body.
    """
    raw_refresh = request.cookies.get("refresh_token") or (
        body.refresh_token if body else None
    )
    if not raw_refresh:
        raise HTTPException(status_code=401, detail="Missing refresh token")

    payload = decode_jwt(raw_refresh, expected_type="refresh")
    if not payload:
        clear_auth_cookies(response)
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")

    user_id = payload.get("user_id")
    role = payload.get("role", "Developer")
    org_id = payload.get("organization_id", "org-default")
    email = payload.get("email", "")

    new_tokens = sign_jwt(user_id, role, org_id, email)
    set_auth_cookies(response, new_tokens)

    cookie_only = (
        os.getenv("COOKIE_ONLY_AUTH", "false").lower() in ("true", "1")
        or request.headers.get("X-Auth-Mode") == "cookie"
    )
    resp = {
        "message": "Token refreshed successfully",
        "role": role,
        "organization_id": org_id,
    }
    if not cookie_only:
        resp["access_token"] = new_tokens["access_token"]
    return resp


@router.post("/change-password")
def change_password(
    payload: ChangePasswordSchema,
    request: Request,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Allow authenticated user to change password.
    Verifies current password, enforces complexity on new password,
    updates Argon2id hash, and clears must_change_password flag.
    """
    user_id = current_user.get("user_id") or current_user.get("sub")
    db_user = db.query(User).filter(User.user_id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")

    if not verify_password(payload.current_password, db_user.password):
        raise HTTPException(status_code=400, detail="Invalid current password")

    validate_password_complexity(payload.new_password)

    db_user.password = _argon2_hasher.hash(payload.new_password)
    db_user.must_change_password = False
    db.commit()

    client_ip = get_client_ip(request)
    log_audit_event(
        db_user.user_id,
        "change_password",
        {"email": db_user.email},
        organization_id=getattr(db_user, "organization_id", "org-default"),
        ip_address=client_ip,
    )
    return {"message": "Password changed successfully"}


@router.post("/logout")
def logout(request: Request, response: Response):
    """
    Invalidate session by purging HttpOnly cookies and logging audit event.
    """
    user_id = "Anonymous"
    org_id = "org-default"
    try:
        user = get_current_user(request)
        user_id = user.get("user_id", "Anonymous")
        org_id = user.get("organization_id", "org-default")
    except Exception:
        pass

    client_ip = get_client_ip(request)
    clear_auth_cookies(response)
    log_audit_event(
        user_id,
        "logout",
        {"timestamp": time.time()},
        organization_id=org_id,
        ip_address=client_ip,
    )
    return {"message": "Logged out successfully"}


# --- OAuth2 Routes with CSRF State Validation ------------------------------


@router.get("/google/login")
async def google_login(request: Request):
    """Initiate Google OAuth2 flow with cryptographically random state parameter."""
    state = secrets.token_urlsafe(32)
    redirect_uri = request.url_for("google_callback")
    response = await oauth.google.authorize_redirect(
        request, str(redirect_uri), state=state
    )
    # Store state in HttpOnly, SameSite=Lax cookie for 5 minutes
    response.set_cookie(
        key="oauth_state_google",
        value=state,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=300,
        path="/auth",
    )
    return response


@router.get("/google/callback")
async def google_callback(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    """
    Verify OAuth2 state parameter to defend against CSRF, then fetch user profile
    and establish session via HttpOnly cookies.
    """
    received_state = request.query_params.get("state")
    expected_state = request.cookies.get("oauth_state_google")

    if (
        not received_state
        or not expected_state
        or not hmac.compare_digest(received_state, expected_state)
    ):
        log_audit_event("Anonymous", "oauth-csrf-blocked", {"provider": "google"})
        raise HTTPException(
            status_code=400, detail="Invalid OAuth state parameter (CSRF detected)"
        )

    try:
        token = await oauth.google.authorize_access_token(request)
    except Exception as e:
        raise HTTPException(
            status_code=400, detail=f"OAuth authorization failed: {str(e)}"
        )

    user_info = token.get("userinfo")
    if not user_info:
        raise HTTPException(status_code=400, detail="Failed to fetch user info")

    if not user_info.get("email_verified"):
        raise HTTPException(status_code=400, detail="Unverified email")

    normalized_email = user_info["email"].strip().lower()
    db_user = db.query(User).filter(User.email == normalized_email).first()

    if not db_user:
        user_id = str(uuid.uuid4())
        org_id = new_personal_org_id()
        db_user = User(
            user_id=user_id,
            email=normalized_email,
            name=user_info.get("name", ""),
            password="OAUTH_NO_PASSWORD",
            role="Developer",
            organization_id=org_id,
            auth_provider="google",
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        log_audit_event(
            user_id,
            "register",
            {"email": normalized_email, "provider": "google"},
            organization_id=org_id,
        )
    else:
        if getattr(db_user, "auth_provider", "email") == "email":
            db_user.auth_provider = "google"
            db.commit()

    org_id = getattr(db_user, "organization_id", "org-default") or "org-default"
    token_data = sign_jwt(db_user.user_id, db_user.role, org_id, db_user.email)

    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
    redirect_resp = RedirectResponse(url=f"{frontend_url}/dashboard", status_code=302)
    set_auth_cookies(redirect_resp, token_data)
    # Clear the temporary state cookie
    redirect_resp.delete_cookie(key="oauth_state_google", path="/auth")

    log_audit_event(
        db_user.user_id,
        "login",
        {"email": normalized_email, "provider": "google"},
        organization_id=org_id,
    )
    return redirect_resp


@router.get("/github/login")
async def github_login(request: Request):
    """Initiate GitHub OAuth2 flow with state CSRF token."""
    state = secrets.token_urlsafe(32)
    redirect_uri = request.url_for("github_callback")
    response = await oauth.github.authorize_redirect(
        request, str(redirect_uri), state=state
    )
    response.set_cookie(
        key="oauth_state_github",
        value=state,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=300,
        path="/auth",
    )
    return response


@router.get("/github/callback")
async def github_callback(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    """Verify GitHub OAuth state parameter and sign in user."""
    received_state = request.query_params.get("state")
    expected_state = request.cookies.get("oauth_state_github")

    if (
        not received_state
        or not expected_state
        or not hmac.compare_digest(received_state, expected_state)
    ):
        log_audit_event("Anonymous", "oauth-csrf-blocked", {"provider": "github"})
        raise HTTPException(
            status_code=400, detail="Invalid OAuth state parameter (CSRF detected)"
        )

    try:
        token = await oauth.github.authorize_access_token(request)
        resp = await oauth.github.get("user", token=token)
        profile = resp.json()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"GitHub OAuth failed: {str(e)}")

    normalized_email = (
        (profile.get("email") or f"{profile.get('login')}@github.user").strip().lower()
    )
    db_user = db.query(User).filter(User.email == normalized_email).first()

    if not db_user:
        user_id = str(uuid.uuid4())
        org_id = new_personal_org_id()
        db_user = User(
            user_id=user_id,
            email=normalized_email,
            name=profile.get("name") or profile.get("login") or "",
            password="OAUTH_NO_PASSWORD",
            role="Developer",
            organization_id=org_id,
            auth_provider="github",
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)

    org_id = getattr(db_user, "organization_id", "org-default") or "org-default"
    token_data = sign_jwt(db_user.user_id, db_user.role, org_id, db_user.email)

    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
    redirect_resp = RedirectResponse(url=f"{frontend_url}/dashboard", status_code=302)
    set_auth_cookies(redirect_resp, token_data)
    redirect_resp.delete_cookie(key="oauth_state_github", path="/auth")

    log_audit_event(
        db_user.user_id,
        "login",
        {"email": normalized_email, "provider": "github"},
        organization_id=org_id,
    )
    return redirect_resp
