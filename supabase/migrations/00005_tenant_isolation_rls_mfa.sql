-- ============================================================================
-- CodeAtlas: Advanced Tenant Isolation, MFA, & Non-BYPASSRLS Migration
-- Target: Supabase PostgreSQL
-- Migration: 00005_tenant_isolation_rls_mfa.sql
-- ============================================================================
--
-- ARCHITECTURE & SECURITY CONTRACT:
-- ----------------------------------------------------------------------------
-- 1. Dual-Layer Defense:
--    - Layer 1 (Application Layer): FastAPI backend enforces RBAC (`Admin`,
--      `Organization Owner`, `Developer`, `Viewer`) and IDOR checks via dependency
--      injection (`verify_org_access()`) on every route.
--    - Layer 2 (Database Layer): Supabase PostgreSQL RLS policies enforce tenant
--      isolation at the database engine level based on `organization_id`.
--
-- 2. Non-BYPASSRLS Database Role (`codeatlas_app`):
--    - In production, application connections can execute under the non-superuser
--      role `codeatlas_app` (which does NOT possess the BYPASSRLS attribute).
--    - For every database transaction, the application sets the tenant session:
--        SET LOCAL app.current_org_id = '<user_org_id>';
--        SET LOCAL app.current_role = '<user_role>';
--        SET LOCAL app.current_user_id = '<user_id>';
--    - RLS policies seamlessly evaluate BOTH PostgREST JWT context (`auth.jwt()`)
--      AND session parameters (`current_setting('app.current_org_id', true)`).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- STEP 1: Add MFA Columns to users and Create refresh_tokens Table
-- ----------------------------------------------------------------------------
ALTER TABLE users 
    ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS mfa_secret TEXT NULL,
    ADD COLUMN IF NOT EXISTS mfa_recovery_codes JSONB DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS refresh_tokens (
    token_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    organization_id TEXT NOT NULL DEFAULT 'org-default',
    token_hash TEXT NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_org_id ON refresh_tokens (organization_id);

-- ----------------------------------------------------------------------------
-- STEP 2: Configure Non-BYPASSRLS Application Role
-- ----------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'codeatlas_app') THEN
        CREATE ROLE codeatlas_app WITH LOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO codeatlas_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO codeatlas_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO codeatlas_app;

-- ----------------------------------------------------------------------------
-- STEP 3: Ensure Row Level Security (RLS) is Enabled Across All Core Tables
-- ----------------------------------------------------------------------------
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE repositories ENABLE ROW LEVEL SECURITY;
ALTER TABLE analysis_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- STEP 4: Helper Functions for Current Tenant Context
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION current_app_org_id() 
RETURNS TEXT AS $$
BEGIN
    RETURN COALESCE(
        NULLIF(current_setting('app.current_org_id', true), ''),
        NULLIF(auth.jwt() ->> 'organization_id', '')
    );
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION current_app_role() 
RETURNS TEXT AS $$
BEGIN
    RETURN COALESCE(
        NULLIF(current_setting('app.current_role', true), ''),
        NULLIF(auth.jwt() ->> 'role', '')
    );
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION current_app_user_id() 
RETURNS TEXT AS $$
BEGIN
    RETURN COALESCE(
        NULLIF(current_setting('app.current_user_id', true), ''),
        NULLIF(auth.jwt() ->> 'sub', '')
    );
END;
$$ LANGUAGE plpgsql STABLE;

-- ----------------------------------------------------------------------------
-- STEP 5: Drop & Recreate Tenant-Isolation Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "tenant_isolation_users_select" ON users;
DROP POLICY IF EXISTS "tenant_isolation_users_update" ON users;
DROP POLICY IF EXISTS "tenant_isolation_repositories_all" ON repositories;
DROP POLICY IF EXISTS "tenant_isolation_analysis_jobs_all" ON analysis_jobs;
DROP POLICY IF EXISTS "tenant_isolation_audit_logs_select" ON audit_logs;
DROP POLICY IF EXISTS "tenant_isolation_audit_logs_insert" ON audit_logs;
DROP POLICY IF EXISTS "tenant_isolation_refresh_tokens_all" ON refresh_tokens;

-- 1. USERS:
-- Same-org users can view profiles; Admins have global visibility.
CREATE POLICY "tenant_isolation_users_select" 
    ON users 
    FOR SELECT 
    TO authenticated, codeatlas_app 
    USING (
        current_app_role() = 'Admin'
        OR organization_id = current_app_org_id()
        OR user_id = current_app_user_id()
    );

-- Users can update only their own profile; Org Owners / Admins can update same-org users.
CREATE POLICY "tenant_isolation_users_update" 
    ON users 
    FOR UPDATE 
    TO authenticated, codeatlas_app 
    USING (
        current_app_role() = 'Admin'
        OR (
            organization_id = current_app_org_id()
            AND (
                current_app_role() = 'Organization Owner'
                OR user_id = current_app_user_id()
            )
        )
    )
    WITH CHECK (
        current_app_role() = 'Admin'
        OR (
            organization_id = current_app_org_id()
            AND (
                current_app_role() = 'Organization Owner'
                OR user_id = current_app_user_id()
            )
        )
    );

-- 2. REPOSITORIES:
-- Strict tenant isolation for all CRUD operations.
CREATE POLICY "tenant_isolation_repositories_all" 
    ON repositories 
    FOR ALL 
    TO authenticated, codeatlas_app 
    USING (
        current_app_role() = 'Admin'
        OR organization_id = current_app_org_id()
    )
    WITH CHECK (
        current_app_role() = 'Admin'
        OR organization_id = current_app_org_id()
    );

-- 3. ANALYSIS JOBS:
-- Strict tenant isolation for all CRUD operations.
CREATE POLICY "tenant_isolation_analysis_jobs_all" 
    ON analysis_jobs 
    FOR ALL 
    TO authenticated, codeatlas_app 
    USING (
        current_app_role() = 'Admin'
        OR organization_id = current_app_org_id()
    )
    WITH CHECK (
        current_app_role() = 'Admin'
        OR organization_id = current_app_org_id()
    );

-- 4. AUDIT LOGS:
-- Append-only for current tenant; readable by same-org or Admin.
CREATE POLICY "tenant_isolation_audit_logs_select" 
    ON audit_logs 
    FOR SELECT 
    TO authenticated, codeatlas_app 
    USING (
        current_app_role() = 'Admin'
        OR organization_id = current_app_org_id()
    );

CREATE POLICY "tenant_isolation_audit_logs_insert" 
    ON audit_logs 
    FOR INSERT 
    TO authenticated, codeatlas_app 
    WITH CHECK (
        current_app_role() = 'Admin'
        OR organization_id = current_app_org_id()
    );

-- 5. REFRESH TOKENS:
-- Scoped to matching user_id and organization_id.
CREATE POLICY "tenant_isolation_refresh_tokens_all" 
    ON refresh_tokens 
    FOR ALL 
    TO authenticated, codeatlas_app 
    USING (
        current_app_role() = 'Admin'
        OR (
            organization_id = current_app_org_id()
            AND user_id = current_app_user_id()
        )
    )
    WITH CHECK (
        current_app_role() = 'Admin'
        OR (
            organization_id = current_app_org_id()
            AND user_id = current_app_user_id()
        )
    );
