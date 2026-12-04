"""
Admin Bootstrapping & Default Credential Lock Down for CodeAtlas.
Enforces secure administrative bootstrapping via environment variables:
- BOOTSTRAP_ADMIN_EMAIL
- BOOTSTRAP_ADMIN_PASSWORD
Enforces password complexity, hashes using Argon2id, and sets must_change_password=True.
Guarantees default credentials are never hardcoded.
"""

import os
import uuid
from typing import Optional
from sqlalchemy.orm import Session
from database.connection import SessionLocal
from database.models import User
from auth.routes import get_password_hash, validate_password_complexity
from core.secret_validator import KNOWN_WEAK_PLACEHOLDERS
from core.logger import logger


def bootstrap_admin_user(db: Session = None) -> Optional[User]:
    """
    Seed/bootstrap an initial administrator account if BOOTSTRAP_ADMIN_EMAIL and
    BOOTSTRAP_ADMIN_PASSWORD environment variables are defined.
    Enforces password complexity, hashes using Argon2id, and sets must_change_password=True.
    """
    admin_email = os.getenv("BOOTSTRAP_ADMIN_EMAIL")
    admin_password = os.getenv("BOOTSTRAP_ADMIN_PASSWORD")

    if not admin_email or not admin_password:
        return None

    admin_email = admin_email.strip().lower()
    clean_password = admin_password.strip()

    # Reject known weak passwords
    if clean_password.lower() in KNOWN_WEAK_PLACEHOLDERS or clean_password.lower() in (
        "admin123",
        "password",
        "admin",
    ):
        raise ValueError(
            "BOOTSTRAP_ADMIN_PASSWORD cannot be a default or placeholder password."
        )

    # Enforce password complexity
    validate_password_complexity(clean_password)

    close_db = False
    if db is None:
        db = SessionLocal()
        close_db = True

    try:
        existing = db.query(User).filter(User.email == admin_email).first()
        if existing:
            return existing

        admin_user = User(
            user_id=f"admin-{uuid.uuid4().hex[:8]}",
            email=admin_email,
            name="System Administrator",
            password=get_password_hash(clean_password),
            role="Admin",
            organization_id=os.getenv("BOOTSTRAP_ADMIN_ORG_ID", "org-admin"),
            must_change_password=True,
            consent_given=True,
        )
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)
        logger.info(
            f"Bootstrap administrator created: {admin_email} (must_change_password=True)"
        )
        return admin_user
    except Exception as e:
        logger.error(f"Failed to bootstrap admin user: {e}")
        db.rollback()
        raise
    finally:
        if close_db:
            db.close()
