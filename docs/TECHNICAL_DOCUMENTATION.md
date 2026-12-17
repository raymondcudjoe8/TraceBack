# TraceBack PIR — Technical Documentation

**Package Name:** `pir-platform` (`v0.1.0`)  
**Purpose:** Centralized Post-Incident Review (PIR) platform enabling engineering, network, database, cloud infrastructure, operations, support, and incident management teams to document timelines, coordinate per-team findings, run structured Root Cause Analysis (RCA), track verified corrective actions, and oversee final Incident Manager sign-off.

---

## 1. Technology Stack Summary

### 1.1 Programming Languages
| Language | Version / Standard | Where Used |
| :--- | :--- | :--- |
| **TypeScript** | `^5.7.3` (`strict: true`, target `ES2022`) | Application pages, API route handlers, React components, domain utilities (`src/lib/*`), database seed (`prisma/seed.ts`), and unit tests |
| **TSX / JSX** | React 19 | Interactive client UI and Next.js App Router server/client views (`src/app/**/*.tsx`, `src/components/**/*.tsx`) |
| **SQL (via Prisma)** | SQLite dialect (portable to PostgreSQL) | Relational schema modeling (`prisma/schema.prisma`) and transactional persistence |
| **CSS** | Tailwind CSS + PostCSS | Styling, responsive layout, and Blue/Green/White design tokens (`src/app/globals.css`) |
| **JavaScript (ESM)** | ES Modules | PostCSS configuration (`postcss.config.mjs`) |

### 1.2 Frameworks & Core Libraries
| Package | Declared (`package.json`) | Installed | Role |
| :--- | :--- | :--- | :--- |
| **Next.js** | `^15.1.6` | `15.5.29` | Full-stack React framework (App Router, SSR/static pages, REST Route Handlers) |
| **React & React DOM** | `^19.0.0` | `19.3.1` | Component UI rendering, hooks, and Context state management |
| **Prisma Client (`@prisma/client`)** | `^6.2.1` | `6.19.3` | Type-safe database client for queries, relations, and transactions |
| **Tailwind CSS** | `^3.4.17` | `3.4.x` | Utility-first styling framework |
| **Lucide React** | `^0.475.0` | `0.475.0` | Operational SVG icon suite |
| **clsx** | `^2.1.1` | `2.1.1` | Conditional CSS class composition |

### 1.3 Software, Runtimes & Development Tools
| Tool / Software | Version / Details | Role |
| :--- | :--- | :--- |
| **Node.js** | `v26.15.0` | Server-side JavaScript runtime |
| **npm** | `11.21.3` | Dependency installation and script runner (`npm.cmd`) |
| **Prisma CLI (`prisma`)** | `^6.2.1` (`6.19.3`) | Schema validation, client codegen, `db push`, and Prisma Studio |
| **SQLite** | `file:./dev.db` | Embedded file-based relational database for zero-config local execution |
| **tsx** | `^4.19.2` | TypeScript execution runner for `prisma/seed.ts` and `node:test` suites |
| **Node.js Test Runner (`node:test`)** | Built-in (`assert/strict`) | Unit testing for the bulk timeline log parser (`src/lib/__tests__/timeline-parser.test.ts`) |
| **PostCSS & Autoprefixer** | `^8.5.1` / `^10.4.20` | CSS compilation and vendor prefixing |
| **ESLint & `eslint-config-next`** | `^9.19.0` / `^15.1.6` | Static code quality and Next.js rule checks |
| **Git for Windows & Git Credential Manager** | `C:\Program Files\Git\cmd\git.exe` | Source control and browser-based GitHub authentication |

---

## 2. System Architecture

```mermaid
flowchart TB
    UI["Next.js App Router Pages\n/ · /incidents/[id] · /actions · /archive"]
    Ctx["UserContext (Active Persona & Role Switcher)"]
    API["Next.js Route Handlers\n/api/incidents · /api/actions · /api/archive · /api/users"]
    Lib["Domain Modules\ntimeline-parser · metrics · templates · types"]
    ORM["Prisma Client (src/lib/prisma.ts)"]
    DB[("SQLite (prisma/dev.db)\nPortable to PostgreSQL")]

    UI --> Ctx
    UI --> API
    UI --> Lib
    API --> Lib
    API --> ORM
    ORM --> DB
```

### 2.1 Directory Layout
- `prisma/`
  - `schema.prisma` — 7 relational models with portable column types.
  - `seed.ts` — Seeds 5 team personas, 3 multi-severity incidents (including `PIR-2026-004` Network → Database/Cloud connection loss), team assignments, timelines, comments, sign-offs, and action items.
- `src/app/`
  - `layout.tsx` & `globals.css` — Root HTML shell, `UserProvider`, `AppShell`, and Tailwind base styles.
  - `page.tsx` — **PIR Dashboard & Incident Overview** (`/`).
  - `incidents/[id]/page.tsx` — **Incident Workspace** (`/incidents/[id]`) with 3-stage operational stepper and 5 tabs.
  - `actions/page.tsx` — **Global Action Items Tracker** (`/actions`).
  - `archive/page.tsx` — **Searchable Incident Archive & Pattern Analytics** (`/archive`).
  - `api/` — RESTful JSON Route Handlers.
- `src/components/`
  - `AppShell.tsx` — Responsive sidebar navigation, global keyboard shortcuts (`G D`, `G A`, `G K`), and top governance/persona bar.
  - `UserContext.tsx` — Client context persisting the active team member/role in `localStorage`.
  - `Badges.tsx` — Blue/Green/White status, severity, priority, team submission, and action due-health badges.
  - `CreateIncidentModal.tsx` — Guided PIR creation modal (blank or template preset, team multi-select, Incident Manager assignment).
  - `incident/` — Workspace modules:
    - `TeamAssignmentsPanel.tsx` — Per-team post-incident reports and Incident Manager oversight controls.
    - `StructuredReviewEditor.tsx` — Auto-saving Summary, Service Impact (MTTD/MTTR), RCA + 5-Whys builder, and Retrospective sections.
    - `TimelineBuilder.tsx` — Chronological event stream, single-entry form, and bulk log parser modal.
    - `CollaborationPanel.tsx` — Engineering/Operations/Support sign-off checklist and consolidated comment threads.
    - `IncidentActionsPanel.tsx` — Incident-scoped action item management.
    - `SectionComments.tsx` & `QuickActionModal.tsx` — Contextual inline discussion threads and quick task creation.
- `src/lib/`
  - `prisma.ts` — Singleton PrismaClient instance for hot-reload safety.
  - `types.ts` — Shared enums/unions, operational teams, root cause categories, and role helpers (`isIncidentManagerRole`).
  - `templates.ts` — `STANDARD`, `DEPLOYMENT`, and `INFRASTRUCTURE` PIR templates.
  - `metrics.ts` — `computeIncidentMetrics` (MTTD, MTTR, total duration) and `getActionDueHealth` (`OVERDUE`, `DUE_SOON`, `ON_TRACK`, `VERIFIED`).
  - `timeline-parser.ts` — Multi-format parser converting Slack/chat exports, ISO-8601 logs, and alert snippets into structured events.
  - `__tests__/timeline-parser.test.ts` — Unit tests for `parseBulkTimelineInput`.

---

## 3. Data Model (`prisma/schema.prisma`)

All array/list attributes (`affectedServices`, `fiveWhys`) are stored as JSON-encoded strings and enum-like fields as `String` so the schema works identically across **SQLite** and **PostgreSQL** without rewriting Prisma enums.

| Model | Purpose | Key Fields & Relations |
| :--- | :--- | :--- |
| **`User`** | Responders, team leads, and Incident Managers | `id`, `name`, `email`, `role` (`Incident Manager`, `Network`, `Database`, `Cloud Infrastructure`, `Support`, etc.), `avatarColor` |
| **`Incident`** | Core PIR document & lifecycle state | `incidentKey` (`PIR-YYYY-NNN`), `title`, `status` (`DRAFT`, `IN_REVIEW`, `FINALIZED`), `severity` (`SEV-1`–`SEV-4`), `rootCauseCategory`, `affectedServices`, `occurredAt`, `detectedAt`, `resolvedAt`, `executiveSummary`, `userImpact`, `detectionMethod`, `primaryRootCause`, `contributingFactors`, `fiveWhys`, `wentWell`, `couldBeImproved`, `gotLucky`, `leadId`, `incidentManagerId`, `managerReviewNotes`, `submittedForReviewAt`, `finalizedAt` |
| **`TeamAssignment`** | Per-team findings & Incident Manager review status | `incidentId`, `teamName`, `assigneeId`, `status` (`ASSIGNED`, `IN_PROGRESS`, `SUBMITTED`, `APPROVED`, `REVISION_REQUESTED`), `whatHappened`, `mitigationTaken`, `preventiveRecommendations`, `managerFeedback`, `submittedAt`, `reviewedAt` |
| **`TimelineEvent`** | Chronological incident log entries | `incidentId`, `timestamp`, `eventType` (`ALERT`, `STATUS_CHANGE`, `ACTION`, `MITIGATION`, `COMMUNICATION`, `NOTE`), `source`, `description`, `authorName`, `authorId` |
| **`Comment`** | Contextual review discussions | `incidentId`, `authorId`, `targetType` (`SECTION`, `TIMELINE_EVENT`), `targetSection`, `timelineEventId`, `body`, `resolved`, `resolvedById` |
| **`SignOff`** | Cross-team formal approvals | `incidentId`, `userId`, `team` (`Engineering`, `Operations`, `Support`), `status` (`PENDING`, `APPROVED`, `CHANGES_REQUESTED`), `note`, `signedAt` |
| **`ActionItem`** | Corrective & preventive tasks | `incidentId`, `title`, `description`, `sourceSection`, `ownerId`, `priority` (`P0`–`P3`), `status` (`OPEN`, `IN_PROGRESS`, `BLOCKED`, `VERIFIED`), `dueDate`, `verifiedAt` |

---

## 4. Governance & Role Workflow

1. **Incident Creation & Team Assignment:** An incident is created (from scratch or template) with assigned operational teams (e.g., `Network`, `Database`, `Cloud Infrastructure`, `Support`) and an overseeing **Incident Manager**.
2. **Team Contributions:** Each assigned team documents *What Happened at Our End*, *Mitigation & Recovery Steps*, and *Preventive Recommendations*, then clicks **Submit to IM** (`status = SUBMITTED`). Submitting on a `DRAFT` incident automatically moves the incident into `IN_REVIEW` (Manager Review).
3. **Incident Manager Oversight & Finalization Gate:**
   - The Incident Manager reviews each team's submission and can **Approve** (`APPROVED`) or **Request Revision** (`REVISION_REQUESTED`) with feedback.
   - Server-side authorization in `PATCH /api/incidents/[id]` and `PATCH /api/incidents/[id]/teams` verifies the acting user's role (`User.role === "Incident Manager"`). Non-managers attempting to finalize/reopen a PIR or approve team submissions receive **HTTP `403`**.

---

## 5. API Reference

| Endpoint | Methods | Purpose |
| :--- | :--- | :--- |
| `/api/users` | `GET` | List team members and roles for persona switching and assignment |
| `/api/incidents` | `GET`, `POST` | List/filter PIRs with counts; create PIR with template defaults, team assignments, and sign-off slots |
| `/api/incidents/[id]` | `GET`, `PATCH`, `DELETE` | Load full PIR workspace; auto-save fields; enforce Incident Manager gate on `FINALIZED` transitions |
| `/api/incidents/[id]/teams` | `POST`, `PATCH` | Assign a team; save/submit team findings; Incident Manager approve/request-revision |
| `/api/incidents/[id]/teams/[teamId]` | `DELETE` | Remove a team assignment from an incident |
| `/api/incidents/[id]/timeline` | `POST` | Insert single or bulk-parsed timeline events in a transaction |
| `/api/incidents/[id]/timeline/[eventId]` | `PATCH`, `DELETE` | Edit or delete an individual timeline event |
| `/api/incidents/[id]/comments` | `POST` | Create a contextual comment on a PIR section or timeline event |
| `/api/comments/[commentId]` | `PATCH`, `DELETE` | Resolve/reopen or delete a comment thread |
| `/api/incidents/[id]/signoffs` | `POST` | Upsert `Engineering`, `Operations`, or `Support` sign-off status |
| `/api/actions` | `GET`, `POST` | Filter global action items and create new tasks |
| `/api/actions/[id]` | `PATCH`, `DELETE` | Update task status (`OPEN`, `IN_PROGRESS`, `BLOCKED`, `VERIFIED`) or delete |
| `/api/archive` | `GET` | Multi-facet archive search and root-cause/service pattern aggregation |

---

## 6. Configuration, Commands & Database Migration

### 6.1 Environment Variables (`.env`)
```env
DATABASE_URL="file:./dev.db"
```

### 6.2 npm Scripts (`package.json`)
| Script | Command | Purpose |
| :--- | :--- | :--- |
| `dev` | `next dev` | Start local development server |
| `build` | `next build` | Build production Next.js bundle |
| `start` | `next start` | Run compiled production server |
| `lint` | `next lint` | Run ESLint checks |
| `typecheck` | `tsc --noEmit` | Run strict TypeScript compiler check |
| `db:push` | `prisma db push` | Sync `prisma/schema.prisma` to database |
| `db:seed` | `tsx prisma/seed.ts` | Populate sample users, incidents, teams, and tasks |
| `db:studio` | `prisma studio` | Open Prisma visual database browser |
| `test:parser` | `tsx --test src/lib/__tests__/timeline-parser.test.ts` | Run timeline log parser unit tests |

### 6.3 Migrating from SQLite to PostgreSQL
1. In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
2. Update `DATABASE_URL` in `.env` to a PostgreSQL connection string.
3. Run `npx prisma migrate dev --name init` and `npm run db:seed`.
