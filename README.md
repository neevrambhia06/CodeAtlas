# CodeAtlas — Software Reasoning Engine

<div align="center">

**Software that understands software.**  
*An AI-powered reasoning platform that reconstructs business capabilities, end-to-end user journeys, and architectural logic gaps directly from source code.*

[![FastAPI](https://img.shields.io/badge/FastAPI-0.111+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-16.2.11-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.2.4-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-4169E1?logo=postgresql&logoColor=white)](https://supabase.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![Alembic](https://img.shields.io/badge/Migrations-Alembic-red)](https://alembic.sqlalchemy.org)
[![OpenAPI](https://img.shields.io/badge/OpenAPI-3.1.0-green?logo=openapi-initiative&logoColor=white)](docs/openapi.json)

</div>

---

## Overview

Modern software engineering teams frequently inherit legacy codebases, onboard engineers across microservices, and review complex pull requests without complete architectural context.

**CodeAtlas** does not generate code. Instead, it analyzes existing repositories to answer foundational engineering questions:
- **What business capabilities does this application deliver?**
- **How do users navigate through the system from UI trigger to database mutation?**
- **Where are the hidden logic gaps, broken error paths, and missing rollbacks?**

Using multi-language AST extraction, graph modeling, and evidence-backed LLM reasoning, CodeAtlas transforms raw code into interactive architectural maps with line-level code citations.

---

## Core Pillars

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CodeAtlas Reasoning Triad                       │
└────────────────────────────────────────────────────────────────────────┘
          │                                 │                    │
          ▼                                 ▼                    ▼
┌──────────────────┐               ┌──────────────────┐  ┌──────────────────┐
│   Capabilities   │               │   User Journeys  │  │    Logic Gaps    │
│  Inferred from   │               │ 10-step flow from│  │ Missing rollbacks│
│  AST clusters &  │               │ UI triggers to   │  │ unhandled errors │
│  service layers  │               │ DB transactions  │  │ & auth omissions │
└─────────┬────────┘               └────────┬─────────┘  └────────┬─────────┘
          │                                 │                     │
          └────────────────────────┬────────┴─────────────────────┘
                                   │
                                   ▼
          ┌──────────────────────────────────────────────────┐
          │             The Evidence Panel Invariant         │
          │  Every claim cites file paths and AST line lines │
          │         Zero Hallucinations · Never-Guess        │
          └──────────────────────────────────────────────────┘
```

1. **Business Capabilities Explorer:** Detects and clusters discrete business domains (e.g., *User Checkout*, *Subscription Billing*, *Authentication Pipeline*) with confidence ratings (`HIGH`, `MEDIUM`, `LOW`).
2. **End-to-End User Journeys:** Visualizes sequential transitions across 10 step types (`ENTRY`, `UI`, `ACTION`, `FUNCTION`, `API`, `DATABASE`, `EXTERNAL_SERVICE`, `REDIRECT`, `DECISION`, `EXIT`).
3. **Logic Gap Alerts:** Surfaces architectural omissions, missing error handlers, uncommitted transactions, and security oversights before code reaches production.
4. **The Evidence Panel:** Every finding is grounded in verifiable code lines. If evidence is missing, the engine strictly rejects the finding under the **Never-Guess Rule**.

---

## Quick Start

### Option 1: Docker Compose (All-in-One)

The fastest way to spin up the entire CodeAtlas stack (PostgreSQL, Neo4j, FastAPI, and Next.js):

```bash
# 1. Clone the repository
git clone https://github.com/your-org/CodeAtlas.git
cd CodeAtlas

# 2. Launch containerized services
docker compose up --build
```

- **Web Dashboard:** [http://localhost:3000](http://localhost:3000)
- **Interactive API Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **Neo4j Browser:** [http://localhost:7474](http://localhost:7474)

---

### Option 2: Host Development Mode

#### Backend Setup (Python 3.12 / FastAPI)
```bash
cd backend
python -m venv venv

# Windows
.\venv\Scripts\Activate.ps1
# Linux / macOS
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env

# Apply database migrations
alembic upgrade head

# Run development server
uvicorn main:app --reload --port 8000
```

#### Frontend Setup (Next.js 16 / React 19)
```bash
cd frontend
npm install
cp .env.example .env.local

# Run Next.js App Router
npm run dev
```

---

## Central Documentation Index

The table below catalogs all architectural, operational, API, and historical specifications across the `docs/` directory:

### Core Architecture & Technical Reference

| Document | Format | Description |
| :--- | :---: | :--- |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Markdown | **Staff Architect System Guide:** System topology, data flow sequence, module breakdown, MVP vs. Target Production table, and 5 Horizon features. |
| [DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) | Markdown | **Database Lead Guide:** Mermaid ER diagrams, PostgreSQL column definitions, constraints, indexes, DDL script, and exact JSONB schemas. |
| [API_REFERENCE.md](docs/API_REFERENCE.md) | Markdown | **REST API Manual:** Complete 9-domain endpoint reference with request/response schemas, RBAC rules, rate limits, and TypeScript/Python SDK clients. |
| [openapi.json](docs/openapi.json) | JSON | **OpenAPI 3.1.0 Specification:** Machine-readable specification with security schemes and tag metadata for Swagger/Postman imports. |
| [sitemap.xml](docs/sitemap.xml) | XML | **Information Architect Guide:** Next.js route inventory, Zone flowcharts (Public, Authenticated, Admin), transition paths, and orphan route analysis. |
| [USER_MANUAL.md](docs/USER_MANUAL.md) | Markdown | **Production User Manual:** 5-minute quick start, screen walkthroughs, Evidence Panel usage, export guides, RBAC matrix, and troubleshooting FAQ. |

---

### Engineering & DevOps Operations

| Document | Format | Description |
| :--- | :---: | :--- |
| [DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md) | Markdown | **Contributor Guide:** Toolchain prerequisites, local setup methods, Alembic migrations, linters (Black, Ruff, ESLint), complete env var matrix, and Conventional Commits. |
| [DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) | Markdown | **DevOps Guide:** Production deployment checklist (Supabase, FastAPI, Next.js), health probes (`/health/ready`), backups, rollbacks, and secret rotation runbooks. |
| [PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md) | Markdown | **Production Audit:** Verification checklist covering database pooling, CORS policies, rate-limiting, and error handling. |
| [ROADMAP.md](docs/ROADMAP.md) | Markdown | **Project Roadmap:** Strategic delivery phases from MVP foundation through Enterprise Graph scaling. |
| [CHANGELOG.md](CHANGELOG.md) | Markdown | **Version History:** Keep a Changelog document logging `v0.1.0` (Buildathon MVP) and upcoming `[Unreleased]` production upgrades. |

---

### Security & Database Migration Reports

| Document | Format | Description |
| :--- | :---: | :--- |
| [SUPABASE_SECURITY.md](docs/SUPABASE_SECURITY.md) | Markdown | Row-Level Security (RLS) policies, database roles, and access controls for Supabase PostgreSQL. |
| [SUPABASE_MIGRATION_FINAL_REPORT.md](docs/SUPABASE_MIGRATION_FINAL_REPORT.md) | Markdown | Final audit certifying the complete migration from local SQLite to Supabase PostgreSQL. |
| [DATABASE_MIGRATION_AUDIT.md](docs/DATABASE_MIGRATION_AUDIT.md) | Markdown | Detailed schema parity analysis, column mapping, and data migration audit. |
| [DATABASE_MIGRATION_REPORT.md](docs/DATABASE_MIGRATION_REPORT.md) | Markdown | Executive summary of database migration milestones and performance tests. |
| [DATABASE_FOLLOWUP_VERIFICATION.md](docs/DATABASE_FOLLOWUP_VERIFICATION.md) | Markdown | Post-migration verification of foreign key constraints, sequences, and indexes. |
| [SQLITE_REMOVAL_REPORT.md](docs/SQLITE_REMOVAL_REPORT.md) | Markdown | Documentation of the complete decommissioning of legacy SQLite code and dependencies. |
| [FINAL_VERIFICATION_REPORT.md](docs/FINAL_VERIFICATION_REPORT.md) | Markdown | Comprehensive end-to-end regression and verification audit report. |

---

### Accuracy, Testing & Benchmark Artifacts

| Document | Format | Description |
| :--- | :---: | :--- |
| [accuracy_test_matrix_report.md](docs/accuracy_test_matrix_report.md) | Markdown | Multi-language parsing accuracy benchmarks across benchmark repositories. |
| [benchmark-report.md](docs/benchmark-report.md) | Markdown | Execution latency and throughput benchmarks for AST parsing and LLM reasoning. |
| [test-results.md](docs/test-results.md) | Markdown | Historical test suite execution logs and pass/fail statistics. |
| [requirements.md](docs/requirements.md) | Markdown | Product requirements specification and functional acceptance criteria. |
| [RELEASE_NOTES_v1.md](docs/RELEASE_NOTES_v1.md) | Markdown | Initial v1.0 release notes and feature highlights. |
| [architecture-overview.md](docs/architecture-overview.md) | Markdown | Early architecture overview and conceptual system design. |

---

### Buildathon 2026 Core Proposals & Specifications

| Document | Format | Description |
| :--- | :---: | :--- |
| [CodeAtlas_Buildathon_2026_Idea_Proposal.txt](docs/CodeAtlas_Buildathon_2026_Idea_Proposal.txt) | Plain Text / Word | Original Buildathon 2026 proposal, problem statement, and solution vision. |
| [CodeAtlas_PRD_Document_1.txt](docs/CodeAtlas_PRD_Document_1.txt) | Plain Text / Word | Product Requirements Document (PRD): User personas, feature scopes, and success metrics. |
| [CodeAtlas_TRD_Document_2.txt](docs/CodeAtlas_TRD_Document_2.txt) | Plain Text / Word | Technical Requirements Document (TRD): Data pipeline, AST parsing, and AI model routing. |
| [CodeAtlas_Application_Flow_Document_3.txt](docs/CodeAtlas_Application_Flow_Document_3.txt) | Plain Text / Word | User interaction flows, state transitions, and UI wireframes. |
| [CodeAtlas_UI_UX_Design_Specification_Document_4.txt](docs/CodeAtlas_UI_UX_Design_Specification_Document_4.txt) | Plain Text / Word | Design specification: Color tokens, typography, component states, and accessibility rules. |
| [CodeAtlas_Backend_Schema_Document_5.txt](docs/CodeAtlas_Backend_Schema_Document_5.txt) | Plain Text / Word | Backend database schema, entity models, and API contract specifications. |
| [CodeAtlas_Implementation_Plan_Document_6.txt](docs/CodeAtlas_Implementation_Plan_Document_6.txt) | Plain Text / Word | Phased engineering implementation plan, work breakdown, and milestones. |
| [CodeAtlas_Antigravity_Prompts.md](docs/CodeAtlas_Antigravity_Prompts.md) | Markdown | Engineered prompt library used for AST reasoning and logic gap synthesis. |
| [CodeAtlas_7_Core_Features_Detailed.docx](docs/CodeAtlas_7_Core_Features_Detailed.docx) | Word Document | Detailed technical breakdown of the 7 core reasoning and visualization features. |
| [CodeAtlas_Round_2_Demo_Presentation_Playbook.docx](docs/CodeAtlas_Round_2_Demo_Presentation_Playbook.docx) | Word Document | Round 2 presentation playbook and live demonstration script. |
| [Software-that-understands-software.pptx](docs/Software-that-understands-software.pptx) | PowerPoint | Executive pitch deck and architectural slide presentation. |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16.2.11 (App Router), React 19.2.4, Tailwind CSS v4, `@xyflow/react`, Framer Motion, Lucide Icons |
| **Backend API** | FastAPI 0.111+, Uvicorn, Pydantic v2, Python 3.12 |
| **Relational Database**| PostgreSQL (Supabase), SQLAlchemy 2.0, Alembic Migrations |
| **Knowledge Graph** | Neo4j 5.x / JSONB Graph Structure |
| **Reasoning Engine** | Google Gemini 1.5 Pro / OpenRouter, Polyglot AST Extractor |
| **Security & Auth** | PBKDF2-SHA256, HS256 JWT, Google OAuth 2.0, Database-backed Rate Limiting |
| **Monitoring** | Sentry (Frontend + Backend), Structured JSON Logging |

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
