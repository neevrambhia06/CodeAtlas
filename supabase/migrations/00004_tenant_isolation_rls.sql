-- ============================================================================
-- CodeAtlas: Tenant Isolation & Row Level Security (RLS) Migration
-- Target: Supabase PostgreSQL
-- Migration: 00004_tenant_isolation_rls.sql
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
-- 2. Service Role vs Scoped User Context:
--    - Backend Direct Connection: The FastAPI backend connects to PostgreSQL
--      via `DATABASE_URL` as the `postgres` / `service_role` user. In PostgreSQL,
--      roles with `BYPASSRLS` (like `postgres` / `service_role`) bypass RLS
--      checks by design to execute administrative tasks, scheduled workers,
--      and background AST ingestion.
--    - Scoped PostgREST / Client Requests: When requests arrive via Supabase's
--      PostgREST API or scoped database sessions, the active role is `authenticated`.
--      For these callers, PostgreSQL strictly evaluates RLS policies below.
--      The user's tenant identity is extracted from `auth.jwt() ->> 'organization_id'`.
--    - Administrative Override: Users with `(auth.jwt() ->> 'role') = 'Admin'`
--      are granted cross-tenant read/write visibility for maintenance & audits.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- STEP 1: Add organization_id column to core tables
-- ----------------------------------------------------------------------------
ALTER TABLE users 
    ADD COLUMN IF NOT EXISTS organization_id TEXT NOT NULL DEFAULT 'default_org';

ALTER TABLE repositories 
    ADD COLUMN IF NOT EXISTS organization_id TEXT NOT NULL DEFAULT 'default_org';

ALTER TABLE analysis_jobs 
    ADD COLUMN IF NOT EXISTS organization_id TEXT NOT NULL DEFAULT 'default_org';

ALTER TABLE audit_logs 
    ADD COLUMN IF NOT EXISTS organization_id TEXT NOT NULL DEFAULT 'default_org';

-- Indexes on organization_id for fast tenant-scoped queries
CREATE INDEX IF NOT EXISTS idx_users_org_id ON users (organization_id);
CREATE INDEX IF NOT EXISTS idx_repositories_org_id ON repositories (organization_id);
CREATE INDEX IF NOT EXISTS idx_analysis_jobs_org_id ON analysis_jobs (organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_org_id ON audit_logs (organization_id);

-- ----------------------------------------------------------------------------
-- STEP 2: Ensure Row Level Security (RLS) is enabled
-- ----------------------------------------------------------------------------
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE repositories ENABLE ROW LEVEL SECURITY;
ALTER TABLE analysis_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- STEP 3: Drop existing policies to guarantee idempotent re-application
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "tenant_isolation_users_select" ON users;
DROP POLICY IF EXISTS "tenant_isolation_users_update" ON users;
DROP POLICY IF EXISTS "tenant_isolation_repositories_all" ON repositories;
DROP POLICY IF EXISTS "tenant_isolation_analysis_jobs_all" ON analysis_jobs;
DROP POLICY IF EXISTS "tenant_isolation_audit_logs_select" ON audit_logs;
DROP POLICY IF EXISTS "tenant_isolation_audit_logs_insert" ON audit_logs;

-- ----------------------------------------------------------------------------
-- STEP 4: Define Tenant-Scoped Policies for `authenticated` users
-- ----------------------------------------------------------------------------

-- USERS:
-- Users can view profiles within their own organization, or if they are Admin.
CREATE POLICY "tenant_isolation_users_select" 
    ON users 
    FOR SELECT 
    TO authenticated 
    USING (
        (auth.jwt() ->> 'role') = 'Admin'
        OR organization_id = (auth.jwt() ->> 'organization_id')
        OR user_id = (auth.jwt() ->> 'sub')
    );

-- Users can update only their own profile, or Organization Owners/Admins can manage org members.
CREATE POLICY "tenant_isolation_users_update" 
    ON users 
    FOR UPDATE 
    TO authenticated 
    USING (
        (auth.jwt() ->> 'role') = 'Admin'
        OR (
            organization_id = (auth.jwt() ->> 'organization_id')
            AND (
                (auth.jwt() ->> 'role') = 'Organization Owner'
                OR user_id = (auth.jwt() ->> 'sub')
            )
        )
    )
    WITH CHECK (
        (auth.jwt() ->> 'role') = 'Admin'
        OR (
            organization_id = (auth.jwt() ->> 'organization_id')
            AND (
                (auth.jwt() ->> 'role') = 'Organization Owner'
                OR user_id = (auth.jwt() ->> 'sub')
            )
        )
    );

-- REPOSITORIES:
-- Scoped to matching organization_id for SELECT, INSERT, UPDATE, DELETE.
CREATE POLICY "tenant_isolation_repositories_all" 
    ON repositories 
    FOR ALL 
    TO authenticated 
    USING (
        (auth.jwt() ->> 'role') = 'Admin'
        OR organization_id = (auth.jwt() ->> 'organization_id')
    )
    WITH CHECK (
        (auth.jwt() ->> 'role') = 'Admin'
        OR organization_id = (auth.jwt() ->> 'organization_id')
    );

-- ANALYSIS JOBS:
-- Scoped to matching organization_id for SELECT, INSERT, UPDATE, DELETE.
CREATE POLICY "tenant_isolation_analysis_jobs_all" 
    ON analysis_jobs 
    FOR ALL 
    TO authenticated 
    USING (
        (auth.jwt() ->> 'role') = 'Admin'
        OR organization_id = (auth.jwt() ->> 'organization_id')
    )
    WITH CHECK (
        (auth.jwt() ->> 'role') = 'Admin'
        OR organization_id = (auth.jwt() ->> 'organization_id')
    );

-- AUDIT LOGS:
-- Append-only for all authenticated actors; readable only by same-org members or Admin.
CREATE POLICY "tenant_isolation_audit_logs_select" 
    ON audit_logs 
    FOR SELECT 
    TO authenticated 
    USING (
        (auth.jwt() ->> 'role') = 'Admin'
        OR organization_id = (auth.jwt() ->> 'organization_id')
    );

CREATE POLICY "tenant_isolation_audit_logs_insert" 
    ON audit_logs 
    FOR INSERT 
    TO authenticated 
    WITH CHECK (
        (auth.jwt() ->> 'role') = 'Admin'
        OR organization_id = (auth.jwt() ->> 'organization_id')
    );
