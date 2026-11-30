# Security review (Phase 10)

**Method:** line-by-line review of auth, authorisation, input handling and output paths; automated regression tests for every control below (`apps/api/tests/security.test.ts`, `rbac.test.ts`, `portal.test.ts`, others); live attack probes against a running server; `npm audit`. **Not done:** an independent penetration test, a load/DoS test, a browser-based security scan. Get an external pen test before handling real client data at scale.

## Issues found and fixed in this phase
| # | Finding | Severity | Fix | Guarded by |
|---|---|---|---|---|
| 1 | **Zod advisory GHSA-mrhx-c7xc-m3w5**: validating a huge array can exhaust memory (all Zod 3.x affected) | High | Upgraded to Zod 4.6.7 (and the form resolver); 16 kB body limit on unauthenticated endpoints as defence in depth | `security.test.ts` (60,000-element array -> 413) |
| 2 | **Malformed JSON, oversized bodies and huge arrays returned 500** (wrong status, noisy monitoring, no client feedback) | Medium | Error handler maps body-parser errors to 400/413 | `security.test.ts` |
| 3 | PostCSS advisory bundled inside Next.js (build-time only) | Moderate | `overrides` pins a patched version; clean reinstall verified | `npm audit` = 0 |
| 4 | Dev-tooling advisories (Vitest/Vite dev server) | Dev only | Upgraded Vitest | `npm audit` = 0 |
| 5 | Email subjects built from user input could carry line breaks (header injection) | Medium | Subjects forced to one line | `security.test.ts` |
| 6 | No request correlation; access log path was wrong | Low | Request ids (`X-Request-Id`, in every error body) and correct full-path logging; query strings, bodies and cookies are never logged | live check: token in query string absent from logs |
| 7 | Audit trail was written but not viewable | Medium | Audit log viewer (`audit:read`, admin and super admin only) | `e2e-workflows.test.ts` |
| 8 | Several growing lists lacked indexes (full collection scans) | Medium (scale) | 8 indexes added | `indexes.test.ts` (49 real queries) |
| 9 | Restore script targeted the wrong database | High (data safety) | Explicit target, `--confirm` required, verified round trip | live restore drill |
| 10 | CI workflow was invalid YAML | n/a | Fixed and validated against GitHub's schema | `check-jsonschema` |
| 11 | Admin menu showed pages a role could not use | Low | Navigation filtered by permission (API still enforces) | `roles.test.tsx` |

## Control inventory
- **Authentication:** bcrypt (12 rounds); generic login errors and dummy-hash timing for unknown emails; lockout after 5 failures (15 min); email verification before sign-in; single-use, hashed, expiring reset/verify tokens; password change and reset revoke other sessions; no default accounts (admin created once by CLI).
- **Sessions:** 15-minute access JWT (HS256 pinned; `alg:none` and tampering tested), opaque rotating refresh token stored hashed, reuse detection revokes the whole family; HTTP-only cookies, `Secure` in production, refresh cookie scoped to `/api/v1/auth`; every request re-checks the user and live session, so logout, deactivation and role changes apply immediately.
- **CSRF:** Origin allow-list on all unsafe requests plus a double-submit token for cookie-authenticated requests (`/auth/refresh` and pre-session routes rely on Origin + SameSite).
- **Authorisation:** role->permission matrix in code, enforced per route on the API (the UI hides links only as a convenience). Roles can only grant or manage roles below their own; nobody can change their own role.
- **Tenant isolation:** the company id comes only from the server-side session; every portal query is scoped by it; other companies' records return 404; explicit field projections; visibility flags (tasks, updates, findings, ticket replies) default to hidden. Covered by dedicated tests for projects, tasks, messages, tickets, SEO reports, invoices and payments.
- **Input handling:** Zod validation on every body; unknown fields stripped (no mass assignment); NoSQL operator stripping plus schema validation; regex search is escaped; ObjectId params validated (404 on garbage); honeypot, rate limits (global 300/15 min, auth 20/15 min, public leads 10/h per IP), body limits 16 kB public / 100 kB staff.
- **Output safety:** React escaping everywhere; article Markdown rendered with raw HTML dropped and unsafe URL schemes removed; CSV export neutralises formula injection; PDFs sanitise text; URL fields must be http(s); JSON-LD escaped.
- **Money integrity:** integer minor units, server-side maths, issued invoices immutable, overpayment and duplicate-reference guards, per-currency reporting.
- **Transport and headers:** Helmet on the API; the web app sends nosniff, frame denial, referrer policy (no referrer on token pages), permissions policy, HSTS, and a CSP limited to `frame-ancestors`, `base-uri`, `form-action`, `object-src`.
- **Secrets:** only in environment variables; `.gitignore` excludes `.env*`; secrets scan of the repo found none; `NEXT_PUBLIC_*` values are public by design; logs never receive passwords, tokens or bodies.
- **Supply chain:** `npm audit` reports 0 vulnerabilities; Dependabot and a CI audit gate are configured.

## Residual risks and recommendations (honest list)
1. **No multi-factor authentication** for admin accounts. Strongly recommended before launch (TOTP). *Not built.*
2. **No strict `script-src` CSP.** Needs per-request nonces and browser testing; not shipped blind. The XSS surface is already small (React escaping, no raw HTML), but add it.
3. **Rate-limit counters are per process.** Fine for one API instance; use a shared store (Redis) before scaling horizontally.
4. **Overpayment guard is best-effort** without database transactions (Atlas supports them; harden before high payment volume).
5. **Cross-site hosting weakens CSRF.** Keep web and API on sibling subdomains of one domain (`SameSite=Lax`).
6. **Personal-data compliance is not built:** no privacy policy, terms or cookie pages (**launch blocker**: the forms collect personal data), no data export/erasure tooling for GDPR / UK GDPR / CCPA requests, no retention policy for audit logs or leads. Get legal review.
7. **Email authentication** (SPF, DKIM, DMARC) is DNS work you must do for deliverability and anti-spoofing.
8. **JWT secret rotation** signs everyone out; plan it as a maintenance step.
9. **Audit logs** store IP addresses (personal data) and have no expiry yet.
