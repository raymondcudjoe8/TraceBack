# TraceBack PIR — Post-Incident Review Platform

Centralized web platform for incident timelines, standardized root cause analysis (RCA), collaborative multi-team sign-offs, verified corrective action tracking, and searchable incident knowledge archives.

## Stack
- **Frontend & API:** Next.js 15 (App Router) + TypeScript
- **Styling:** Tailwind CSS + `lucide-react`
- **Database:** Prisma ORM with SQLite (`file:./dev.db`) for rapid local MVP; structured with portable types for 1-line migration to PostgreSQL.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Push Prisma schema & generate client:
   ```bash
   npx prisma generate
   npx prisma db push
   ```
3. Seed sample incidents (`PIR-2026-001` through `PIR-2026-003`):
   ```bash
   npm run db:seed
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Verification Commands
- TypeScript check: `npm run typecheck`
- Timeline parser tests: `npm run test:parser`
- Production build: `npm run build`

## Migrating to PostgreSQL
1. Update `provider = "postgresql"` in `prisma/schema.prisma`.
2. Set `DATABASE_URL` in `.env` to your PostgreSQL connection string.
3. Run `npx prisma migrate dev --name init` and `npm run db:seed`.

## Keyboard Shortcuts
- `G` then `D` — PIR Dashboard
- `G` then `A` — Global Action Tracker
- `G` then `K` — Searchable Incident Archive
- `/` — Focus Dashboard search
- `N` — Quick-create new PIR (on Dashboard)
- `1`–`4` — Switch workspace tabs inside a PIR
