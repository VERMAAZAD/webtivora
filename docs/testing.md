# Testing

## Totals (all passing when this was written)
| Suite | Tests | Runs against |
|---|---:|---|
| API (`apps/api/tests`, Vitest + Supertest) | **245** in 14 files | a **real MongoDB** (`mongodb-memory-server`) |
| Web (`apps/web/tests`, Vitest + Testing Library) | **33** in 5 files | jsdom, real app code, only the network is mocked |
| Browser (`e2e`, Playwright) | 26 written | **NOT RUN** (no browser was available where they were written) |

Run: `npm test` (everything), `npm run test:api`, `npm run test:web`. The API suite downloads a MongoDB binary on first run (or set `MONGOMS_SYSTEM_BINARY`). Browser tests: see `e2e/README.md`.

## What the API tests cover
`auth` 22 (registration, verification, login, sessions, rotation and reuse detection, reset, CSRF, injection) - `rbac` 8 - `leads` 24 (capture, scoring, duplicates, CRM, CSV) - `analytics` 13 (hand-computed KPIs, ranges, funnel) - `portal` 33 (**tenant isolation**, messages, tickets, conversion, projects, notifications) - `seo` 18 (visibility rules, real PDF text extraction) - `finance` 22 (money maths, lifecycle, payments, overdue, per-currency analytics) - `cms` 22 (workflow, scheduling, verification gates, public safety) - `security` 15 (hostile bodies, headers, header injection, JWT tampering) - `indexes` 49 (explain() on real queries) - `openapi` 6 (spec validity and accuracy) - `health` 3 - `unit` 9 - **`e2e-workflows` 1: the 13 business workflows from the brief executed end to end through the real API** (lead -> convert -> invite -> client login -> project -> report -> invoice -> payment, plus isolation and audit trail).

## What the web tests cover
Money parsing and formatting, markdown table of contents, Markdown **XSS safety** (script, event handlers, `javascript:` links), lead and login form validation (real client code against simulated HTTP responses), invoice editor live totals, pricing per-currency display (no conversion), role-based route guards and role-based navigation.

## Manually verified (scripts run by the authors, not automated in the repo)
Rendered public pages against a live API (metadata, JSON-LD, TOC, XSS neutralisation, scheduling, verified-only content); rendered invoice and report PDFs inspected as images; compiled API in production mode; standalone Next.js server; production-only install; backup/restore drill; seed-script safety refusals.

## Not tested (gaps)
- **Any real browser behaviour:** layout/responsiveness, dark mode, drag-and-drop on the pipeline, chart rendering, keyboard navigation, screen readers. Playwright specs exist but are unrun.
- **Performance:** no Lighthouse/Core Web Vitals measurement, no load or stress test, no database benchmarks beyond index-plan checks.
- **Accessibility audit** (axe) and visual regression.
- **Email delivery** (SMTP) and payment gateways (none integrated).
- **Docker image builds**, nginx, Vercel and Atlas deployments.
- Frontend admin pages beyond the components listed above are covered only by type-checking and the API tests behind them.
