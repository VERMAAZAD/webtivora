# Architecture

## Overview
Monorepo (npm workspaces): `apps/web` (Next.js 15 App Router, React 19, Tailwind), `apps/api` (Express 4, Mongoose 8, MongoDB), `packages/shared` (Zod 4 schemas, enums, role/permission matrix, money maths, default content), `e2e` (Playwright, separate), `deploy` (PM2, nginx, backup scripts). TypeScript throughout. Web and API deploy independently; the only contract between them is the REST API and the shared package.

## Request flow
Browser -> Next.js (public pages are server-rendered/ISR and read CMS content from `GET /api/v1/public/*`; `/admin` and `/dashboard` are client apps) -> API (`/api/v1`): request id -> access log -> Helmet -> CORS -> rate limit -> body limit (16 kB public, 100 kB staff) -> cookie parser -> NoSQL sanitiser -> **CSRF/Origin** -> router -> `authenticate` -> `requirePermission` / `clientScope` -> `validate(zod)` -> controller -> service -> Mongoose -> centralised error handler.

## Key design decisions
- **Authorisation lives in the API.** UI guards and menus are conveniences. Permission matrix: `packages/shared`. Staff and clients use separate route trees (`/clients`, `/projects`... vs `/portal/*`).
- **Tenant isolation:** a client user belongs to exactly one company (`user.client`); the company id is taken only from the session; other companies' records are 404.
- **Money:** integer minor units, per-invoice currency, one shared `computeTotals`, no cross-currency arithmetic anywhere (analytics group per currency).
- **Derived state over stored state:** invoice status, paid amount (recomputed from payments), lead score and priority, audit resolution rate. Fewer ways to become inconsistent.
- **Verified-only publishing:** testimonials, case-study results and portfolio outcomes need an explicit verified flag; findings, tasks and updates default to hidden from clients.
- **Resilience:** marketing content falls back to built-in defaults if the API is unreachable; detail pages never cache a transient outage as a 404.
- **Generated documentation:** `docs/openapi.json`, `docs/api.md` (from the live route table) and `docs/database.md` (from the models) are produced by scripts and checked in CI, so they cannot drift.

## Modules (API)
auth/users - leads (capture, scoring, CRM) - analytics - clients/projects/tasks - portal - inbox (messages, tickets) - SEO audits and PDF reports - invoices/payments - CMS and public content - notifications - settings - audit logs.

## Background work
One hourly job (overdue-invoice notifications, idempotent). Scheduled blog publishing needs no job (publish date is compared at read time).

See also: `security.md`, `deployment.md`, `testing.md`, `database.md`, `api.md`, `cms.md`, `finance.md`, `analytics.md`, `leads.md`, `portal.md`, `seo-audits.md`, `auth.md`, `progress.md`.
