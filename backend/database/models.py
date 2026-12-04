from sqlalchemy import (
    Column,
    String,
    JSON,
    DateTime,
    Integer,
    Text,
    ForeignKey,
    Float,
    Boolean,
)
from sqlalchemy.sql import func
from .connection import Base


class User(Base):
    __tablename__ = "users"
    user_id = Column(String, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String)
    password = Column(String, nullable=False)
    role = Column(String, default="Developer")
    organization_id = Column(String, default="org-default", index=True, nullable=False)
    auth_provider = Column(String, default="email")
    consent_given = Column(Boolean, default=False, nullable=False)
    consent_timestamp = Column(DateTime(timezone=True), nullable=True)
    consent_version = Column(String, default="v1.0", nullable=True)
    mfa_enabled = Column(Boolean, default=False, nullable=False)
    mfa_secret = Column(String, nullable=True)  # Fernet encrypted TOTP secret
    mfa_recovery_codes = Column(
        JSON, default=list, nullable=True
    )  # SHA-256 hashed recovery codes
    must_change_password = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Repository(Base):
    __tablename__ = "repositories"
    repo_id = Column(String, primary_key=True, index=True)
    user_id = Column(String, index=True, nullable=True)
    organization_id = Column(String, default="org-default", index=True, nullable=False)
    name = Column(String)
    url = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class AnalysisJob(Base):
    __tablename__ = "analysis_jobs"
    job_id = Column(String, primary_key=True, index=True)
    organization_id = Column(String, default="org-default", index=True, nullable=False)
    repo_id = Column(String, ForeignKey("repositories.repo_id"), index=True)
    project_name = Column(String)
    status = Column(String, index=True)
    error = Column(String, nullable=True)
    findings = Column(JSON, default=dict)
    graph_preview = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    organization_id = Column(String, default="org-default", index=True, nullable=True)
    user_id = Column(String, index=True)
    action = Column(String)
    ip_address = Column(String, nullable=True)
    details = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ApiRateLimit(Base):
    __tablename__ = "api_rate_limits"
    key = Column(String, primary_key=True)
    hits = Column(Integer, default=1, nullable=False)
    expires_at = Column(Float, nullable=False)


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"
    token_id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.user_id"), index=True, nullable=False)
    organization_id = Column(String, default="org-default", index=True, nullable=False)
    token_hash = Column(String, nullable=False)
    revoked = Column(Boolean, default=False, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
