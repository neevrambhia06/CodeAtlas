# Changelog

All notable changes to the **CodeAtlas** Software Reasoning Engine are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Planned Production Upgrades & Horizon Features

#### Added
- **Neo4j Persistent Graph Backend:** Transitioning from serialized JSONB graph previews to a dedicated, horizontally-scalable Neo4j AuraDB graph cluster with Cypher traversal algorithms.
- **Asynchronous Task Workers (Celery & Redis):** Replacing in-process `BackgroundTasks` with distributed Celery workers and Redis broker for enterprise-scale repository analysis queues.
- **Horizon Feature 1: Ghost Features Detection:** Surfaces orphaned API endpoints, dead routes, and backend logic that have no corresponding frontend triggers or caller entry points.
- **Horizon Feature 2: Product Completion Score:** Generates a real-time 0–100 completeness metric comparing detected business capabilities against planned user stories and specifications.
- **Horizon Feature 3: Architecture Drift Monitoring:** Automatically detects structural deviations between planned design contracts and actual codebase dependency graphs across Git branches.
- **Horizon Feature 4: Dependency Explosion Analysis:** Highlights cyclical module dependencies, deep package coupling, and high-blast-radius architectural bottlenecks.
- **Horizon Feature 5: AI Time Machine:** Tracks historical architectural evolution across repository commits to visualize when technical debt and logic gaps were introduced.
- **Asynchronous Export Service (`POST /reports/export`):** Server-side PDF and compliance document generator supporting scheduled exports and webhook delivery.
- **GitHub App & GitLab CI Integration:** Automated PR bot commenting on architectural regressions and newly detected logic gaps directly within pull requests.

#### Changed
- Migration of client-side PDF synthesis to dedicated headless Chrome rendering workers.
- Upgrading rate limiter backend to Redis sliding-window algorithm for sub-millisecond response latency.

---

## [0.1.0] - 2026-08-15

### Buildathon 2026 MVP Release

The initial production release of **CodeAtlas — Software Reasoning Engine**, providing automated repository ingestion, multi-language AST extraction, knowledge graph construction, and evidence-backed LLM reasoning.

#### Added
- **Multi-Language AST Parsing Engine:**
  - Automated directory walking and project dependency detection (`package.json`, `requirements.txt`, `pom.xml`, `go.mod`, `Cargo.toml`).
  - Polyglot source parsing covering TypeScript, JavaScript, Python, Go, Java, Rust, Ruby, and PHP.
  - Identification of entry points, route handlers, controllers, service layers, and database queries.
- **Three-Pillar Reasoning Pipeline:**
  - **Business Capabilities Explorer:** Clusters source entities into understandable business features with `HIGH`, `MEDIUM`, or `LOW` confidence.
  - **End-to-End User Journeys:** Traces full user workflows across 10 step types (`ENTRY`, `UI`, `ACTION`, `FUNCTION`, `API`, `DATABASE`, `EXTERNAL_SERVICE`, `REDIRECT`, `DECISION`, `EXIT`).
  - **Architectural Logic Gaps:** Identifies missing business flows, unhandled error cases, missing database rollbacks, and security vulnerabilities across 11 architectural categories.
- **The Evidence Panel & Never-Guess Rule:**
  - Every capability, journey step, and logic gap is backed by concrete file paths and AST line citations.
  - Hard Pydantic validator enforcement: models reject any finding with a non-zero confidence score lacking verifiable evidence.
- **Modern Next.js 16 Web Dashboard:**
  - Interactive knowledge graph visualization powered by `@xyflow/react` and Dagre hierarchical layout algorithms.
  - Responsive tabbed navigation across Dashboard, Repository Upload, Analysis History, Capability Explorer, Journey Explorer, and Logic Gaps.
  - Export utilities supporting tabular CSV and executive-ready summary formats.
- **Enterprise Security & Identity:**
  - Salted PBKDF2-SHA256 password hashing.
  - Stateless HS256 JWT tokens with 1-hour expiration.
  - Google OAuth 2.0 OpenID Connect authentication flow with profile syncing.
  - Role-Based Access Control (RBAC) supporting `Admin`, `Organization Owner`, `Developer`, and `Viewer` roles.
  - Immutable audit logging recorded in PostgreSQL (`audit_logs` table).
- **PostgreSQL Database & Supabase Integration:**
  - Relational schema tracking `users`, `repositories`, `analysis_jobs`, `audit_logs`, and `api_rate_limits`.
  - Full Alembic database migration suite with baseline migration and schema verification utilities.
  - Row-Level Security (RLS) enforcement scripts.
- **Reliability & Telemetry:**
  - Persistent, database-backed rate limiting with RFC 6585 `Retry-After` headers.
  - Startup orphan job sweeper to clear stuck non-terminal jobs following server crashes.
  - Standardized JSON error response envelope across all HTTP status codes.
  - Liveness probe (`/health`) and deep readiness probe (`/health/ready`) verifying PostgreSQL, Neo4j, and storage volume availability.
  - Sentry instrumentation for both frontend and backend runtime crash capture.
