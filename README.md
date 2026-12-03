# CodeAtlas

**Software that understands software.**

Point CodeAtlas at a repository and it tells you what the application does, which capabilities exist, how users move through it, and where the logic has gaps — with every claim tied to the files and functions it came from.

<!-- Add a screenshot of the graph view or a gap report here -->

## Why

Code generators write code. Very little helps you *read* it. Onboarding, code review and audits all start with the same question — "what does this system actually do?" — and the answer usually lives in someone's head.

## How it works

```
upload ─► parse ─► knowledge graph ─► reasoning passes ─► report
                    (Neo4j)            domain · capabilities ·
                                       journeys · architecture ·
                                       logic gaps
```

1. **Parse** — walks the repo and extracts entities from JS/TS, Python, Go, Java, C#, PHP, Ruby and SQL
2. **Graph** — files, functions, routes and models become nodes and edges in Neo4j
3. **Reason** — separate passes infer domain, capabilities, user journeys, architecture and logic gaps
4. **Never guess** — if there's no evidence for a finding, it's returned as `Insufficient-Evidence` with zero confidence instead of a plausible-sounding answer

Analysis runs as a background job; the UI shows progress and keeps a history.

## Features

- Interactive architecture graph (React Flow + dagre)
- Capability, journey and logic-gap views with evidence
- PDF report export
- JWT and Google sign-in, admin console with audit logs and org members
- Rate limiting, Sentry, Postgres connection pooling

## Stack

`Python` `FastAPI` `SQLAlchemy` · `Neo4j` `PostgreSQL` · `Gemini` · `Next.js` `React Flow` `GSAP` · `Docker Compose` · `GitHub Actions`

## Run locally

```bash
git clone https://github.com/neevrambhia06/CodeAtlas.git
cd CodeAtlas
printf 'LLM_API_KEY=...\nJWT_SECRET=...\n' > backend/.env   # Gemini key, any long random string
docker compose up --build
```

Frontend at `localhost:3000`, API at `localhost:8000`, Neo4j browser at `localhost:7474`.

## API

| | |
|:--|:--|
| `POST /auth/register`, `/auth/login` | auth (plus Google OAuth) |
| `POST /repositories/upload` | submit a repository |
| `GET /repositories/jobs/{id}` | job status |
| `GET /capabilities/{job_id}` | detected capabilities |
| `GET /journeys/{job_id}` | reconstructed user journeys |
| `GET /logic-gaps/{job_id}` | gaps with evidence |

## Repo layout

```
backend/
  parser/            source → entities
  knowledge_graph/   Neo4j builder and client
  reasoning_engine/  domain, capability, journey, architecture, gap passes
  workers/           background job runner
  auth/ admin/ repositories/
frontend/            Next.js app
database/            SQL migrations
tests/               test suite and benchmark fixtures
```

CI runs ESLint, Black and pytest on every push. Commits follow Conventional Commits (enforced by commitlint).
