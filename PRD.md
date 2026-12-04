# Product Requirements Document (PRD)

**Project:** CodeAtlas — Production SaaS Frontend Redesign & UI/UX Polish  
**Document Version:** 1.0.0  
**Target Milestone:** Production Release Candidate (SaaS Standards)  
**Authors:** Principal Product Designer & Lead Frontend Engineer  
**Status:** Approved for Implementation  
**Target Repository:** `frontend/` (Next.js 16 App Router, React 19, Tailwind CSS v4, `@xyflow/react`)

---

## 1. Executive Summary & Product Vision

### 1.1 Objective
Transform the CodeAtlas frontend from a functional buildathon prototype into an enterprise-grade, polished SaaS application matching modern production design benchmarks (Linear, Vercel, Stripe). The redesigned application must deliver intuitive repository exploration, high-density yet breathable information visualization, fluid responsive layouts across all device form factors, and verifiable reasoning through interactive evidence inspection.

### 1.2 Core Pillars
1. **Design System Consistency:** Enforce an intentional 8-point spatial grid, refined color tokens with high-contrast accessibility, bespoke typography pairing, and seamless light/dark theme transitions.
2. **Interactive Visual Reasoning:** Deliver fluid, performant dependency graphs and user journey flowcharts powered by React Flow (`@xyflow/react`) with custom node topologies and animated edge transitions.
3. **Evidence-First Verification:** Reinforce the "Never-Guess Rule" by wiring interactive nodes, capability clusters, and logic gaps directly to an inspectable slide-over Evidence Panel featuring syntax-highlighted code snippets, AST line citations, and accuracy feedback.
4. **Resilience & Inclusivity:** Implement skeleton loading states, actionable zero-data states, resilient error boundaries, and full WCAG 2.1 AA keyboard/screen-reader compliance.

---

## 2. Design System & Style Guide

### 2.1 Color Palette & Semantic Tokens

The design system adopts a modern SaaS palette designed for clean visual hierarchy, crisp readability, and full Tailwind CSS variable support.

| Token Name | Light Mode Hex | Dark Mode Hex | Usage & Semantics |
|---|---|---|---|
| `primary` | `#2563EB` (Blue 600) | `#3B82F6` (Blue 500) | Brand primary, active states, key interactive CTAs, graph accents |
| `primary-hover` | `#1D4ED8` (Blue 700) | `#60A5FA` (Blue 400) | Hover state for primary buttons and interactive elements |
| `secondary` | `#14B8A6` (Teal 500) | `#2DD4BF` (Teal 400) | Secondary brand tone, API/service badges, journey step highlights |
| `accent` | `#F59E0B` (Amber 500) | `#FBBF24` (Amber 400) | Warning badges, medium-severity logic gaps, attention highlights |
| `background` | `#F8FAFC` (Slate 50) | `#0B0F17` (Deep Slate) | App-level canvas background |
| `surface` | `#FFFFFF` (White) | `#151D2A` (Slate 900) | Cards, sidebars, modals, top navigation panels |
| `surface-raised`| `#F1F5F9` (Slate 100) | `#1E293B` (Slate 800) | Nested cards, node drawers, table headers, hovered list items |
| `border` | `#E2E8F0` (Slate 200) | `#243042` (Slate 700) | Card outlines, dividers, table borders, inactive node borders |
| `border-subtle` | `#F1F5F9` (Slate 100) | `#1B2433` (Slate 800) | Low-contrast inner borders and separators |
| `text-primary` | `#0F172A` (Slate 900) | `#F8FAFC` (Slate 50) | Primary typography, card headers, high-emphasis text |
| `text-secondary`| `#475569` (Slate 600) | `#94A3B8` (Slate 400) | Body copy, meta descriptions, secondary navigation labels |
| `text-muted` | `#94A3B8` (Slate 400) | `#64748B` (Slate 500) | Timestamps, placeholder text, disabled actions |
| `success` | `#22C55E` (Green 500) | `#4ADE80` (Green 400) | Analysis completed, low severity, accurate feedback confirmation |
| `error` | `#EF4444` (Red 500) | `#F87171` (Red 400) | Critical logic gaps, analysis failed, destructive actions |

#### Dark Mode Strategy
- Support an explicit manual toggle (`Light` / `Dark` / `System`) stored in `localStorage` (`theme`) with Tailwind class-based strategy (`dark:`).
- Render dark surfaces with subtle depth layering (`#0B0F17` canvas &rarr; `#151D2A` cards &rarr; `#1E293B` elevated components).

### 2.2 Typography Hierarchy

| Role | Font Family | Weight | Size (Desktop / Mobile) | Line Height | Usage |
|---|---|---|---|---|---|
| **Display** | Space Grotesk | 700 (Bold) | 48px / 36px | 1.15 | Landing Hero, Key Metric Numbers, Health Scores |
| **Heading 1** | Manrope | 700 (Bold) | 32px / 26px | 1.25 | Primary View Titles (Dashboard, Graph, Upload) |
| **Heading 2** | Manrope | 600 (SemiBold)| 24px / 20px | 1.30 | Section Headings, Drawer Headers, Card Titles |
| **Heading 3** | Manrope | 600 (SemiBold)| 18px / 16px | 1.35 | Sub-cards, Modal Titles, Table Column Headers |
| **Body Large** | DM Sans | 400 / 500 | 16px / 15px | 1.50 | Lead Paragraphs, Capability Summaries |
| **Body Regular**| DM Sans | 400 (Regular) | 14px / 14px | 1.50 | Standard Body, Form Labels, Table Cells |
| **Caption / Small**| DM Sans | 500 (Medium) | 12px / 11px | 1.40 | Badges, Timestamps, Breadcrumbs, Status Pills |
| **Code / AST** | JetBrains Mono / Fira Code | 400 / 500 | 13px / 12px | 1.60 | Evidence Panel AST Code, API Endpoints, File Paths |

### 2.3 Spatial Metrics, Radius & Elevation
- **Grid Scale:** Strict 8-point grid (`8px`, `16px`, `24px`, `32px`, `40px`, `48px`, `64px`).
- **Corner Radii:**
  - Cards & Containers: `rounded-2xl` (`16px`)
  - Modals & Slide-over Drawers: `rounded-2xl` (`16px`) on desktop, `rounded-t-2xl` on mobile sheets
  - Buttons & Form Inputs: `rounded-xl` (`12px`)
  - Badges & Status Pills: `rounded-full` (`9999px`)
- **Shadow System:**
  - Card Resting: `box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.05), 0 1px 2px -1px rgb(0 0 0 / 0.05)`
  - Card Hover: `box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.04)`
  - Slide-over Drawer / Modals: `box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25)`
- **Motion & Transitions:**
  - Standard ease: `transition-all duration-200 ease-in-out`
  - Drawer & Modal transitions: `transition-transform duration-300 cubic-bezier(0.16, 1, 0.3, 1)`

---

## 3. Responsive Navigation Framework

The application must seamlessly scale across three primary viewport tiers:

```mermaid
flowchart TD
    Viewport{Device Viewport Tier}
    Viewport -->|Desktop >= 1280px| DesktopNav[Persistent Left Sidebar 260px + Top Context Bar]
    Viewport -->|Tablet 768px - 1279px| TabletNav[Collapsible Mini Icon Rail 72px + Drawer]
    Viewport -->|Mobile <= 767px 390px| MobileNav[Bottom Tab Bar 5 Core Actions + Top Mobile Header]
```

### 3.1 Desktop Layout (&ge; 1280px)
- **Left Sidebar (260px Fixed):**
  - Brand header with animated logo mark.
  - Project context selector dropdown (active analyzed repository switcher).
  - Navigation groups:
    - *Workspace:* Dashboard Overview (`/dashboard`), Upload Repository (`/dashboard/upload`), Analysis History (`/dashboard/history`).
    - *Reasoning Explorers:* Architecture Map (`/dashboard/graph`), Capability Explorer (`/dashboard/capabilities`), User Journeys (`/dashboard/journeys`), Logic Gaps (`/dashboard/gaps`), Reports (`/dashboard/reports`).
    - *Administration:* Settings (`/settings`), Admin KPI (`/admin` - conditionally rendered for `role === 'Admin'`).
  - Bottom profile trigger card with avatar, role badge, theme toggle shortcut, and sign-out action.
- **Top Context Bar:**
  - Active breadcrumbs (`Projects > Repo Name > Architecture Map`).
  - Global Search trigger (`Cmd + K` / `Ctrl + K` quick switcher).
  - Live status indicator (API health / active reasoning job status).
  - Light/Dark theme toggle.

### 3.2 Tablet Layout (768px &ndash; 1279px)
- **Collapsible Rail (72px):**
  - Icon-only navigation with floating tooltip flyouts on hover.
  - Expandable to 260px drawer via header hamburger toggle.
  - Full-width content area with responsive auto-wrapping grid cards.

### 3.3 Mobile Layout (&le; 767px, baseline 390px iPhone Viewport)
- **Top Mobile Header (56px):**
  - Brand Logo + active screen title.
  - Hamburger menu button triggering full-height sheet for secondary links (`Settings`, `History`, `Profile`, `Admin`).
- **Bottom Navigation Bar (64px + safe-area-inset):**
  - 5 High-frequency actions:
    1. `Overview` (`/dashboard`)
    2. `Graph` (`/dashboard/graph`)
    3. `Upload` (`/dashboard/upload` - highlighted center accent button)
    4. `Gaps` (`/dashboard/gaps`)
    5. `Reports` (`/dashboard/reports`)
- Responsive touch targets: Minimum 44x44px for all mobile interactive elements.

---

## 4. The 16-Screen Flow Detailed Specifications

### Screen 1: Landing Page (`/`)
- **Purpose:** Public SaaS product showcase and conversion funnel.
- **Key Enhancements:**
  - Hero section featuring `Space Grotesk` display typography, dynamic value proposition ("Software that Understands Software"), and dual CTAs: "Analyze Your Repository" and "Explore Interactive Demo".
  - Interactive Preview Carousel showcasing live mock capabilities, AST graphs, and gap findings.
  - Value proposition grid: "AST Polyglot Parsing", "Deterministic Graph Construction", "Evidence-Backed Logic Gaps".
  - Sticky reveal footer (`FooterReveal.tsx`) with genuine route links (`/docs`, `/privacy`, `/terms`, `/login`).

### Screen 2: Sign In (`/login`)
- **Purpose:** User authentication via credentials or Google OAuth.
- **Key Enhancements:**
  - Centered elevated card (`max-w-md`) with CodeAtlas branding.
  - Dual login modes: Google OAuth 2.0 single-click button and standard Email/Password form.
  - Inline input validation with floating label states and show/hide password toggle.
  - Helpful error banners (e.g. invalid credentials, session expiration notices).

### Screen 3: Registration (`/register`)
- **Purpose:** New user account provisioning with role assignment.
- **Key Enhancements:**
  - Password strength meter (calculating length, numbers, symbols, capitalization).
  - Form password confirmation validation.
  - Team role selection dropdown with descriptive helper text (Developer, Viewer, Owner, Admin).
  - Terms of service consent checkbox and direct link back to `/login`.

### Screen 4: Dashboard Home / Projects Catalog (`/dashboard`)
- **Purpose:** Primary workspace hub displaying all analyzed repositories.
- **Key Enhancements:**
  - Top metric summary strip: Total Repositories, Total Capabilities Detected, Active Logic Gaps, Average Health Score.
  - Project Cards Grid: Repository name, primary language badges, analysis timestamp, health gauge (Security %, Completeness %, Maintainability %), and quick-action buttons.
  - Repository search input and status filter tabs (`All`, `Completed`, `Processing`, `Failed`).
  - Primary CTA button: "Upload Repository" leading to `/dashboard/upload`.

### Screen 5: Drag-and-Drop Repository Upload (`/dashboard/upload`)
- **Purpose:** Ingestion of source code via ZIP archive or remote Git URL.
- **Key Enhancements:**
  - Segmented control tabs (`SplitButton`) to toggle between **Upload ZIP Archive** and **Connect Git Repository**.
  - Drag-and-Drop Dropzone: Visual border pulse on drag over, file type validation (`.zip`, max 2GB), file size and file name display.
  - Git Ingestion Form: Input for repository URL (`github.com`, `gitlab.com`, `bitbucket.org`), branch selector (defaulting to `main`), and optional private access token field.
  - Pre-upload validation checks displaying clear warning alerts before dispatch.

### Screen 6: Upload & Analysis Progress Tracker (`/dashboard/upload/progress/[id]`)
- **Purpose:** Real-time feedback during multi-stage AST parsing and LLM reasoning.
- **Key Enhancements:**
  - Multi-stage animated stepper:
    1. `QUEUED`: Job scheduled.
    2. `PARSING`: Walking directories and compiling multi-language ASTs.
    3. `REASONING`: Deductive reasoning over capabilities, journeys, and logic gaps.
    4. `COMPLETED`: Knowledge graph constructed and indexed.
  - Real-time progress bar powered by Server-Sent Events (SSE) / 3-second polling fallback.
  - Animated `CodeAtlasLoader` with elapsed time counter and current activity status log.
  - Graceful failure state with explicit error messaging and a "Retry Analysis" CTA.
  - Automatic smooth redirect to `/dashboard/capabilities` upon job completion.

### Screen 7: Project Analysis Hub (`/dashboard/project/[id]`)
- **Purpose:** Central analytical cockpit for a specific repository run.
- **Key Enhancements:**
  - Hero header with repository name, Git commit hash, analysis timestamp, and re-analyze trigger modal.
  - Architecture Health Radar: Visual 3-pillar circular gauges (Security, Completeness, Maintainability).
  - Quick-navigation cards directly routing to the 5 sub-explorers with live counters:
    - Architecture Map (Nodes & Edges count)
    - Capabilities (Detected feature count)
    - User Journeys (Reconstructed workflows count)
    - Logic Gaps (Critical/High alert count)
    - Executive Reports (PDF/CSV download ready)

### Screen 8: Analysis Run History (`/dashboard/history`)
- **Purpose:** Historical audit ledger of all repository analysis jobs.
- **Key Enhancements:**
  - Comprehensive data table: Job ID, Repository, Commit/Branch, Timestamp, Status Pill, Execution Duration, Actions.
  - Two-stage deletion guard powered by `TimedUndoAction`: Clicking delete displays a 5-second countdown toast allowing instant cancellation before dispatching destructive DELETE.
  - Filterable by status and date range; search by repository name.

### Screen 9: Architecture Map (`/dashboard/graph`)
- **Purpose:** Interactive 2D topological software architecture visualization.
- **Key Enhancements:** Detailed in Section 5 (React Flow specifications).

### Screen 10: Capability Explorer (`/dashboard/capabilities`)
- **Purpose:** Domain-driven clustering of business features extracted from source code.
- **Key Enhancements:**
  - Domain cluster navigation sidebar or segmented tabs (e.g., `Authentication`, `Billing`, `Catalog`, `Notifications`).
  - Capability cards showing confidence badge (`HIGH`, `MEDIUM`, `LOW`), summary explanation, and linked AST symbols.
  - Cross-linking buttons: "View Related Journeys" and "View Related Gaps".
  - Direct trigger button on every card: "Inspect Evidence" to open the slide-over Evidence Panel.

### Screen 11: Journey Explorer (`/dashboard/journeys`)
- **Purpose:** Step-by-step tracing of end-to-end user workflows through the codebase.
- **Key Enhancements:**
  - Workflow selector dropdown (e.g., `User Checkout Journey`, `OAuth Registration Flow`).
  - Interactive horizontal step pipeline with step type badges (`ENTRY`, `UI`, `ACTION`, `FUNCTION`, `API`, `DATABASE`, `EXIT`).
  - Clicking any step displays input parameters, return values, executing source file, and AST line range.
  - Direct integration with Evidence Panel.

### Screen 12: Logic Gap Alerts (`/dashboard/gaps`)
- **Purpose:** Detection of missing business logic, unhandled errors, and security vulnerabilities.
- **Key Enhancements:**
  - Severity filter bar with color-coded count badges: `Critical` (Red), `High` (Orange), `Medium` (Amber), `Low` (Slate).
  - Gap Intelligence Cards:
    - Severity badge and gap classification category.
    - Title and plain-language reasoning explanation of what is missing.
    - Concrete remediation recommendation snippet.
    - Citation of affected files and caller methods.
    - Fixed outbound link: Correctly wired to `/dashboard/graph` to inspect surrounding architecture.
  - Evidence inspection trigger on every card.

### Screen 13: Reports & Exports (`/dashboard/reports`)
- **Purpose:** Client-side generation of executive deliverables and compliance exports.
- **Key Enhancements:**
  - Three pre-configured export cards:
    1. **Architecture Blueprint (PDF):** Full executive summary, domain breakdown, and topological summary via `jspdf` + `jspdf-autotable`.
    2. **Capability Heatmap (CSV):** Tabular CSV compilation of features, confidence, and source files.
    3. **Logic Gaps Summary (PDF):** Severity-sorted vulnerability audit report for engineering leadership.
  - In-browser instant download generation with animated button loading states.
  - Empty state warning banner if no completed analysis is active.

### Screen 14: User Profile (`/profile`)
- **Purpose:** Personal user account management and preferences.
- **Key Enhancements:**
  - User details card: Name, Title, Email, Role, Avatar upload.
  - Active session details and connected OAuth accounts (Google).
  - Theme preference selection (Light, Dark, System).
  - Persistent state synchronization connecting client inputs to backend `GET /users/me` and `PUT /users/me`.

### Screen 15: Settings & Organization Management (`/settings`)
- **Purpose:** Workspace configuration, team member management, and RBAC controls.
- **Key Enhancements:**
  - Tabbed settings navigation: `General`, `Members & Roles`, `Notifications`, `API Keys`.
  - Member management table: Name, Email, Assigned Role (`Admin`, `Developer`, `Viewer`), Last Active, Remove action.
  - Functional "Invite Member" modal with email input and role selector.
  - Connect to backend endpoint `GET /admin/org/members` and `POST /admin/org/invite`.

### Screen 16: Admin Control Center (`/admin`)
- **Purpose:** Global tenant operations, KPI analytics, job queues, and security audit logs.
- **Key Enhancements:**
  - RBAC Guard: Strictly accessible by users with `role === 'Admin'`.
  - Global KPI Cards: Total Registered Users, Global Jobs Processed, AST Parsing Success Rate, Active Workers.
  - Live Jobs Table: Real-time monitoring of all active and historical analysis jobs across all tenants.
  - Security Audit Log Table: Immutable audit trail (`timestamp`, `user_id`, `action`, `ip_address`, `resource_id`).
  - Discoverability fix: Add visible "Admin Console" link to Desktop Sidebar and Profile Menu for Admin users.

---

## 5. Interactive Graph Visualizations (React Flow)

Both the **Architecture Map** (`/dashboard/graph`) and the visual mode of the **Journey Explorer** (`/dashboard/journeys`) must be upgraded using React Flow (`@xyflow/react`).

```mermaid
flowchart LR
    FrontendNode["CustomNode: FRONTEND<br/>(Blue #2563EB)"] -->|HTTP / REST| ApiNode["CustomNode: API_ROUTE<br/>(Teal #14B8A6)"]
    ApiNode -->|Dispatch| ServiceNode["CustomNode: SERVICE<br/>(Indigo #6366F1)"]
    ServiceNode -->|SQL Query| DbNode["CustomNode: DATABASE<br/>(Amber #F59E0B)"]
    
    DbNode -.->|Click Node| EvidencePanel["Slide-over Evidence Panel<br/>AST Line Numbers + Code Snippets"]
```

### 5.1 Custom Node Topologies & Aesthetics
Create dedicated React Flow custom node components styled with Tailwind CSS:
1. **Frontend / UI Node:**
   - Visual: Blue border and header pill (`#2563EB`). Icon: Monitor / Layout.
   - Content: Component name, route path, exported props count.
2. **API & Route Node:**
   - Visual: Teal border and header pill (`#14B8A6`). Icon: Globe / Send.
   - Content: HTTP Method (`GET`, `POST`, `PUT`, `DELETE`), endpoint URL, controller handler.
3. **Service / Logic Node:**
   - Visual: Indigo/Purple border and header pill (`#6366F1`). Icon: Cpu / Server.
   - Content: Class / module name, primary exported functions, caller count.
4. **Database / Entity Node:**
   - Visual: Amber/Emerald border and header pill (`#F59E0B`). Icon: Database / HardDrive.
   - Content: Table / Collection name, schema model, query operations (`SELECT`, `INSERT`).

### 5.2 Graph Controls & Navigation
- **Auto-Layout Algorithms:** Support hierarchical top-to-bottom and left-to-right auto-layout via `dagre` or `@elkjs/elkjs` with configurable node and rank separation.
- **Interactive Controls:**
  - Floating control toolbar: Zoom In, Zoom Out, Fit View, Lock Canvas, and Layout Direction Switcher (Vertical &harr; Horizontal).
  - Responsive MiniMap in bottom-right corner with custom theme node coloring.
  - Search / Filter bar: Quick-filter nodes by tier (e.g. show only Database nodes or API nodes).
- **Edge Interactions:**
  - Animated bezier edge connections.
  - Edge highlighting on hover: Hovering any node or edge highlights the entire upstream and downstream dependency chain while dimming unrelated nodes to 20% opacity.

---

## 6. The Slide-Over Evidence Panel

The Evidence Panel (`EvidencePanel.tsx`) is the core manifestation of CodeAtlas's "Never-Guess Rule".

### 6.1 Triggering Mechanisms
Clicking any of the following interactive elements must dispatch an open event to the Evidence Panel:
- Any node in the Architecture Map.
- Any step pill in the Journey Explorer.
- The "Inspect Evidence" CTA on any Capability Card.
- The "View Evidence" button on any Logic Gap Alert Card.

### 6.2 Panel Structure & Features
- **Header:**
  - Entity Title & Type Pill (`CAPABILITY`, `JOURNEY_STEP`, `LOGIC_GAP`, `AST_NODE`).
  - Confidence Badge: `HIGH` (Green), `MEDIUM` (Amber), `LOW` (Red) with numerical percentage.
  - Close button (`Esc` key shortcut and outside click dismissal).
- **Evidence Citation Block:**
  - File path with copy-to-clipboard button (e.g. `backend/services/auth_service.py`).
  - Exact AST line citation (e.g. `Lines 142–168`).
- **Syntax-Highlighted Code Viewer:**
  - High-fidelity syntax highlighting (via Prism or highlight.js) with line number gutter.
  - Target code lines prominently highlighted with subtle amber/blue background tint.
- **Reasoning Explanation:**
  - Natural language summary detailing why the engine inferred this finding.
- **User Feedback & Accuracy Controls:**
  - Dual action buttons:
    - **Accurate** (Thumbs Up / Green outline): Logs user confirmation to the backend audit ledger.
    - **False Positive** (Flag / Red outline): Opens feedback modal to specify reason (e.g., "Mock test code", "Deprecated file").

---

## 7. Asynchronous UI States & Error Resilience

Every route must implement standard UI states to guarantee a flicker-free, responsive user experience:

### 7.1 Skeleton Loaders
- **Dashboard Skeleton:** Pulsing card grid skeletons matching exact dimensions of project cards.
- **Graph Canvas Skeleton:** Pulsing canvas grid placeholder with animated center spinner.
- **Table Skeletons:** Animated row strips for History, Settings, and Admin tables.
- **Text Skeletons:** Variable width bars (`w-3/4`, `w-1/2`) to simulate natural paragraph loading.

### 7.2 Actionable Empty States
- When a view contains zero records, it must render an intentional container with:
  - Custom SVG illustration.
  - Clear, explanatory heading (e.g., "No Projects Analyzed Yet").
  - Informative subtext explaining how data is populated.
  - Direct, high-contrast CTA button (e.g., "Upload Your First Repository" &rarr; `/dashboard/upload`).

### 7.3 Error Boundaries & Network Failure States
- **Inline Error Banners:** Rendered within cards when a specific API fails, featuring explicit error copy and an active **Retry** button.
- **Global Error Boundary (`error.tsx`):** Catch unhandled React exceptions, display friendly error message, report to Sentry, and provide `reset()` button.
- **Offline Detection:** Global toast notification appearing when the browser loses connectivity, automatically pausing polling timers.

---

## 8. Accessibility & Inclusivity Specifications (WCAG 2.1 AA)

1. **Color Contrast:**
   - All body typography must achieve a minimum contrast ratio of `4.5:1` against backgrounds.
   - Large headings and graphical interface components must achieve at least `3:1`.
2. **Keyboard Navigation & Focus Management:**
   - Full keyboard accessibility (`Tab`, `Shift + Tab`, `Enter`, `Space`, `Escape`).
   - High-visibility focus rings on all focusable elements: `focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none`.
   - Modals and slide-over drawers must trap focus while open and restore focus to the triggering element upon closure.
3. **Semantic HTML & Screen Reader Support:**
   - Semantic landmark elements (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`).
   - All icon-only buttons (close, zoom, filter) must include explicit `aria-label` attributes.
   - Interactive React Flow canvas must have `role="region"` and `aria-label="Interactive Architecture Diagram"`.
   - Dynamic counters and live progress bars must announce state changes using `aria-live="polite"`.

---

## 9. Technical Architecture & File Directory Plan

```
frontend/
├── public/
│   ├── favicon.ico
│   ├── sitemap.xml
│   └── icons/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── dashboard/
│   │   │   ├── layout.tsx              # Responsive App Shell (Sidebar + Topbar)
│   │   │   ├── page.tsx                # Dashboard Home
│   │   │   ├── upload/page.tsx
│   │   │   ├── upload/progress/[id]/page.tsx
│   │   │   ├── project/[id]/page.tsx
│   │   │   ├── history/page.tsx
│   │   │   ├── graph/page.tsx          # Architecture Map (React Flow)
│   │   │   ├── capabilities/page.tsx
│   │   │   ├── journeys/page.tsx       # Journey Explorer (React Flow / Pipeline)
│   │   │   ├── gaps/page.tsx           # Logic Gap Alerts
│   │   │   └── reports/page.tsx
│   │   ├── profile/page.tsx
│   │   ├── settings/page.tsx
│   │   ├── admin/page.tsx
│   │   ├── not-found.tsx               # Custom 404
│   │   ├── error.tsx                   # Sentry Error Boundary
│   │   ├── global-error.tsx
│   │   ├── layout.tsx                  # Root Layout with Font & Theme Providers
│   │   └── page.tsx                    # Landing Page
│   ├── components/
│   │   ├── navigation/
│   │   │   ├── DesktopSidebar.tsx
│   │   │   ├── MobileTabBar.tsx
│   │   │   └── TopContextBar.tsx
│   │   ├── graph/
│   │   │   ├── ArchitectureGraph.tsx
│   │   │   ├── CustomNodes.tsx
│   │   │   └── GraphToolbar.tsx
│   │   ├── evidence/
│   │   │   └── EvidencePanel.tsx
│   │   ├── ui/
│   │   │   ├── SkeletonLoaders.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── StatCard.tsx
│   │   │   ├── HealthGauge.tsx
│   │   │   └── ThemeToggle.tsx
│   │   └── ...
│   ├── lib/
│   │   ├── api.ts                      # Resilient fetch wrapper with 401 handling
│   │   ├── graph-layout.ts             # Dagre / Elk auto-layout utilities
│   │   └── sanitize.ts
│   └── styles/
│       └── globals.css                 # Tailwind v4 theme definitions
```

---

## 10. Verification & Quality Acceptance Matrix

Every deliverable in this PRD must meet the following strict validation gates before release:

| Verification Gate | Command / Test Protocol | Acceptance Criteria |
|---|---|---|
| **Production Build** | `npm run build` (in `frontend/`) | Builds cleanly with exit code `0`. Zero TypeScript (`tsc`) compilation errors. |
| **Linting & Code Style** | `npm run lint` | Zero ESLint warnings or errors. All hooks conform to standard rules. |
| **Desktop Viewport** | Chrome DevTools at `1440px` and `1280px` | Persistent sidebar visible. Cards arrange in multi-column grids. Graphs fill available workspace without horizontal scroll overflow. |
| **Tablet Viewport** | Chrome DevTools at `768px` | Sidebar collapses to mini icon rail or slide-out drawer. Graph controls remain accessible. |
| **Mobile Viewport** | Chrome DevTools at `390px` (iPhone 14/15/16) | Bottom navigation bar active. Modals render as mobile bottom sheets. Tables scroll horizontally without breaking container margins. |
| **React Flow Graph** | Navigate to `/dashboard/graph` | Nodes render cleanly with custom category icons. Minimap and zoom controls function smoothly. Clicking node opens Evidence Panel. |
| **Evidence Panel** | Click any node, capability, or gap | Slide-over drawer opens with code snippet, AST lines, and feedback buttons. Dismisses via `Esc` key. |
| **Accessibility Audit** | Axe DevTools / Lighthouse Accessibility | Accessibility score &ge; 95. Zero contrast or missing ARIA violations. |
