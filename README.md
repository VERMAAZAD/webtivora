# Webtivora

A digital-services business platform for **technical SEO, AI search visibility and website growth**: a public marketing site, lead capture and CRM, a client portal, SEO audit reporting, invoicing and payments, business analytics, and a CMS, with an admin dashboard over all of it.

Monorepo: `apps/web` (Next.js 15 / React 19 / Tailwind), `apps/api` (Node / Express / MongoDB), `packages/shared` (Zod schemas, permissions, money maths), `e2e` (Playwright), `deploy` (PM2, nginx, backups), `docs`.

> **Read this first - honest status.** Everything described here is implemented and the server side is heavily tested (**278 automated tests pass**, including a 13-step business workflow run end to end against a real MongoDB). However, the screens have **never been viewed in a real browser** by the authors (none was available), the 26 Playwright tests are written but **unrun**, Docker images and the Vercel/Atlas/SMTP setups are untested, and some launch requirements are **not built** (legal pages, admin MFA, Google Search Console integration, media uploads, real-time messaging, payment gateway). See [docs/progress.md](docs/progress.md) for the full matrix and [docs/security.md](docs/security.md) for residual risks.

## What it does
- **Public site:** home, about, founder portfolio, 8 service pages, pricing (per-currency, never converted), free SEO audit and contact forms, blog, case studies, FAQ. SEO metadata, JSON-LD, sitemap, ISR. All editable from the CMS.
- **Leads and CRM:** UTM/referrer capture, spam and duplicate handling, explainable scoring, pipeline board, notes, follow-ups, CSV export, conversion to clients.
- **Client portal:** projects, milestones, shared tasks and updates, SEO reports (PDF), invoices and payments, messages, support tickets, notifications. Strict per-company data isolation.
- **SEO audits:** findings with severity, evidence and fixes, per-finding client visibility, publish/unpublish, branded PDF reports. Nothing is auto-audited.
- **Finance:** invoices (line items, discount, tax, gapless numbers, PDF, email), manual payments, overdue alerts, per-currency revenue analytics.
- **Admin:** KPIs and charts from real data, role-based navigation, audit log, settings, content management.
- **Security:** rotating refresh tokens with reuse detection, CSRF + Origin checks, RBAC enforced in the API, hardened inputs and headers. Details in [docs/security.md](docs/security.md).

## Quick start (local)
Requirements: Node 22+, MongoDB (local or Atlas).
```bash
npm install
npm run build:shared
cp .env.example apps/api/.env       # set MONGODB_URI and JWT_ACCESS_SECRET (see the file)
cp .env.example apps/web/.env.local # keep the NEXT_PUBLIC_* lines
ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" npm run admin:create -w @webtivora/api   # password is prompted
npm run dev:api                      # http://localhost:4000/api/v1/ready   (seeds default content on first start)
npm run dev:web                      # http://localhost:3000   ->  /login  ->  /admin
```
With `SMTP_HOST` empty, verification/invitation/reset links are printed in the API console.

## Commands
| Command | Purpose |
|---|---|
| `npm test` | all unit/integration tests (API on a real MongoDB, web components) |
| `npm run test:api` / `test:web` | one side only |
| `npm run typecheck` / `npm run build` | type-check / production build of everything |
| `npm run docs` | regenerate `docs/openapi.json`, `docs/api.md`, `docs/database.md` (CI fails if stale) |
| `npm run db:indexes -w @webtivora/api` | create/update all database indexes (run on deploy) |
| `npm run admin:create -w @webtivora/api` | one-time super admin creation |
| `cd e2e && npm test` | browser tests (see `e2e/README.md`; unrun so far) |
| `deploy/backup.sh`, `deploy/restore.sh` | database backup and verified restore |

## Documentation
[Architecture](docs/architecture.md) - [Deployment guide + go-live checklist](docs/deployment.md) - [Security review](docs/security.md) - [Testing](docs/testing.md) - [Status vs the brief](docs/progress.md) - [API reference](docs/api.md) ([OpenAPI](docs/openapi.json)) - [Database](docs/database.md) - modules: [auth](docs/auth.md), [leads](docs/leads.md), [analytics](docs/analytics.md), [portal](docs/portal.md), [SEO audits](docs/seo-audits.md), [finance](docs/finance.md), [CMS](docs/cms.md).

## Environment variables
See `.env.example` (annotated) and the table in [docs/deployment.md](docs/deployment.md). Never commit real `.env` files. Only `NEXT_PUBLIC_*` values reach the browser.

## Project rules this codebase follows
No fake analytics, testimonials, results, prices or customer data; verified-only publishing; no guaranteed-ranking claims; no default admin account; no secrets in the frontend; permissions enforced on the server; nothing claimed as integrated unless tested.
