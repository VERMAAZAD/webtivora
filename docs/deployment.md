# Deployment guide

## Topology (recommended, matches the brief)
```
 Visitors / clients  --HTTPS-->  Vercel (Next.js web, www.example.com)
                                      | server-side CMS reads + browser API calls
                                      v
                       nginx (TLS, api.example.com) -> Node API (PM2, :4000) -> MongoDB Atlas
                                                         |-> SMTP provider
```
Web and API must be **sibling subdomains of one domain** (`www.example.com`, `api.example.com`). Auth cookies are `SameSite=Lax` with `COOKIE_DOMAIN=.example.com`. Hosting them on unrelated domains needs `SameSite=None` and weakens CSRF protection.

Also supported: **Docker Compose** on one host (`docker-compose.yml`). *The images have not been built by the authors (no Docker available); the Dockerfile's key steps were reproduced and verified manually, see docs/testing.md.*

## What was verified vs not
Verified by running it: the compiled API in production mode (health/ready/live, JSON logs, graceful SIGTERM, docs hidden), the standalone Next.js server (all routes, static assets, security headers), a production-only dependency install (71 MB) running the API, admin creation and index sync, backup/restore/retention, PM2 config load, CI workflow schema. **Not verified:** Docker image builds, nginx config (syntax-checked by eye only), Vercel deployment, Atlas, real SMTP.

## 1. Prerequisites
Node 22, a MongoDB Atlas cluster (IP allow-list limited to the API host; backups on), an SMTP provider, a domain with DNS you control, a VPS (or any Node host) for the API, a Vercel account.

## 2. Environment variables
**API** (`/etc/webtivora/api.env`, `chmod 600`):
| Variable | Required | Notes |
|---|---|---|
| `NODE_ENV` | yes | `production` |
| `MONGODB_URI` | yes | Atlas SRV string, include the database name |
| `JWT_ACCESS_SECRET` | yes | 32+ random chars: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CORS_ORIGINS` | yes | `https://www.example.com` (comma-separated) |
| `WEB_URL` | yes | Used in emailed links |
| `COOKIE_DOMAIN`, `COOKIE_SAMESITE` | yes | `.example.com`, `lax` |
| `TRUST_PROXY` | yes behind nginx | `true` |
| `SMTP_HOST/PORT/USER/PASS/SECURE`, `MAIL_FROM` | for real email | Without SMTP, links are only logged |
| `LEAD_NOTIFY_EMAILS` | optional | Default: all active admins |
| `BUSINESS_NAME/ADDRESS/TAX_ID`, `PAYMENT_INSTRUCTIONS` | for invoices | Printed on invoice PDFs only when set |
| `AUTO_INDEX`, `LOG_LEVEL`, `ENABLE_API_DOCS`, `PORT` | optional | See `.env.example` |

**Web** (Vercel project settings): `NEXT_PUBLIC_API_URL=https://api.example.com/api/v1`, `NEXT_PUBLIC_SITE_URL=https://www.example.com`, optional `NEXT_PUBLIC_CONTACT_EMAIL`, and `API_INTERNAL_URL` if the server reaches the API on a different address. `NEXT_PUBLIC_*` are compiled in at build time: change them -> redeploy.

## 3. API on a VPS
```bash
git clone <repo> /opt/webtivora && cd /opt/webtivora
npm ci && npm run build:shared && npm run build -w @webtivora/api
sudo mkdir -p /etc/webtivora /var/log/webtivora && sudo nano /etc/webtivora/api.env && sudo chmod 600 /etc/webtivora/api.env
npm run db:indexes -w @webtivora/api                       # builds all indexes incl. unique constraints
ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" npm run admin:create -w @webtivora/api   # once; password is prompted
pm2 start deploy/ecosystem.config.cjs --env production && pm2 save && pm2 startup
sudo cp deploy/nginx/webtivora-api.conf /etc/nginx/sites-available/ && sudo cp deploy/nginx/webtivora-proxy.conf /etc/nginx/
sudo ln -s /etc/nginx/sites-available/webtivora-api.conf /etc/nginx/sites-enabled/ && sudo certbot --nginx -d api.example.com && sudo nginx -t && sudo systemctl reload nginx
curl https://api.example.com/api/v1/ready
```
The first API start also seeds the default services, FAQs and (price-less) plans into empty collections.

## 4. Web on Vercel
Import the repo, set **Root Directory** to `apps/web` (`vercel.json` supplies install/build commands for the monorepo), add the env vars, deploy, attach `www.example.com`.

## 5. Docker Compose (alternative)
`cp .env.docker.example .env`, fill it, `docker compose up --build`, then `docker compose exec api npm run admin:create`.

## 6. Email
Create SPF, DKIM and DMARC records with your SMTP provider before sending. Verify by registering a test account and resetting its password.

## 7. Backups (test them!)
- **Atlas:** enable Cloud Backup (point-in-time recovery on paid tiers). This is your primary backup.
- **Extra copy:** `MONGODB_URI=... deploy/backup.sh /var/backups/webtivora 14` from cron (`0 3 * * *`), then copy off the server (S3/rclone/another host). Needs `mongodb-database-tools`.
- **Restore drill (monthly):** `RESTORE_TO_DB=webtivora_restore_check MONGODB_URI=... deploy/restore.sh <archive> --confirm`, compare record counts, drop the check database. In-place recovery: `MONGODB_URI=... deploy/restore.sh <archive> --confirm` then `npm run db:indexes`.

## 8. Monitoring and logs
- Liveness `GET /api/v1/live` (no DB), readiness `GET /api/v1/ready` (pings MongoDB), health `GET /api/v1/health`. Point an uptime monitor (UptimeRobot, Better Stack...) at `/ready` and at `https://www.example.com`.
- The API logs one JSON line per request (id, method, path, status, ms, user id) and one per error; ship stdout/PM2 logs to your log service. Every error response contains `requestId` for support lookups. **Not configured by the authors:** alert rules, an error tracker (e.g. Sentry: add its SDK in `src/server.ts` and `middleware/error.ts`), log shipping, dashboards.
- Review the in-app Audit log regularly.

## 9. Releases and rollback
`git pull && npm ci && npm run build:shared && npm run build -w @webtivora/api && npm run db:indexes -w @webtivora/api && pm2 reload webtivora-api` (graceful: in-flight requests drain for up to 10 s). Roll back by checking out the previous tag and repeating. Database changes here are additive (new fields/indexes); take a backup before any release that changes models.

## 10. Go-live checklist
- [ ] **Privacy policy, terms and cookie pages published (legal review)** and linked from the forms. *Not built.*
- [ ] Real secrets set; `.env` files not in git; `NODE_ENV=production`
- [ ] Atlas allow-list, backups on, restore drill done
- [ ] First admin created; no other default accounts; (recommended) MFA plan
- [ ] SMTP configured with SPF/DKIM/DMARC; test emails received
- [ ] `/api/v1/ready` monitored; alerting configured
- [ ] Browser tests run (`e2e/README.md`), visual check on phone/tablet/desktop, Lighthouse run on key pages
- [ ] Pricing, business details and `BUSINESS_*` invoice fields entered; sample invoice PDF reviewed by your accountant
- [ ] Content reviewed: no placeholder text, only verified testimonials/results
- [ ] External security test completed
