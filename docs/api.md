# API reference

Generated from the live route table (`npm run docs:openapi`). Do not edit by hand. Machine-readable version: [openapi.json](openapi.json).

Base path `/api/v1`. Auth is by HTTP-only cookies; unsafe methods on cookie-authenticated routes need the `x-csrf-token` header. 166 operations.

## analytics

| Method | Path | Access |
|---|---|---|
| GET | `/analytics/dashboard` | signed in · analytics:read |
| GET | `/analytics/export.csv` | signed in · analytics:read |
| GET | `/analytics/business` | signed in · analytics:read |

## audit-logs

| Method | Path | Access |
|---|---|---|
| GET | `/audit-logs` | signed in · audit:read |

## auth

| Method | Path | Access |
|---|---|---|
| POST | `/auth/register` | public |
| POST | `/auth/verify-email` | public |
| POST | `/auth/resend-verification` | public |
| POST | `/auth/login` | public |
| POST | `/auth/refresh` | public |
| POST | `/auth/logout` | public |
| POST | `/auth/logout-all` | signed in |
| GET | `/auth/me` | signed in |
| POST | `/auth/forgot-password` | public |
| POST | `/auth/reset-password` | public |
| GET | `/auth/sessions` | signed in |
| DELETE | `/auth/sessions/:id` | signed in |
| POST | `/auth/change-password` | signed in |

## clients

| Method | Path | Access |
|---|---|---|
| GET | `/clients` | signed in · clients:read |
| POST | `/clients` | signed in · clients:write |
| POST | `/clients/from-lead/:leadId` | signed in · clients:write, leads:write |
| GET | `/clients/:id` | signed in · clients:read |
| PATCH | `/clients/:id` | signed in · clients:write |
| POST | `/clients/:id/invite` | signed in · clients:write |

## cms

| Method | Path | Access |
|---|---|---|
| GET | `/cms/blog` | signed in · content:write |
| GET | `/cms/blog/:id` | signed in · content:write |
| POST | `/cms/blog` | signed in · content:write |
| PATCH | `/cms/blog/:id` | signed in · content:write |
| POST | `/cms/blog/:id/status` | signed in · content:write |
| DELETE | `/cms/blog/:id` | signed in · content:write |
| GET | `/cms/blog-categories` | signed in · content:write |
| GET | `/cms/blog-categories/:id` | signed in · content:write |
| POST | `/cms/blog-categories` | signed in · content:write |
| PATCH | `/cms/blog-categories/:id` | signed in · content:write |
| DELETE | `/cms/blog-categories/:id` | signed in · content:write |
| GET | `/cms/services` | signed in · content:write |
| GET | `/cms/services/:id` | signed in · content:write |
| PATCH | `/cms/services/:id` | signed in · content:write |
| GET | `/cms/pricing` | signed in · content:write |
| GET | `/cms/pricing/:id` | signed in · content:write |
| POST | `/cms/pricing` | signed in · content:write |
| PATCH | `/cms/pricing/:id` | signed in · content:write |
| DELETE | `/cms/pricing/:id` | signed in · content:write |
| GET | `/cms/faqs` | signed in · content:write |
| GET | `/cms/faqs/:id` | signed in · content:write |
| POST | `/cms/faqs` | signed in · content:write |
| PATCH | `/cms/faqs/:id` | signed in · content:write |
| POST | `/cms/faqs/:id/status` | signed in · content:write |
| DELETE | `/cms/faqs/:id` | signed in · content:write |
| GET | `/cms/case-studies` | signed in · content:write |
| GET | `/cms/case-studies/:id` | signed in · content:write |
| POST | `/cms/case-studies` | signed in · content:write |
| PATCH | `/cms/case-studies/:id` | signed in · content:write |
| POST | `/cms/case-studies/:id/status` | signed in · content:write |
| DELETE | `/cms/case-studies/:id` | signed in · content:write |
| GET | `/cms/portfolio` | signed in · content:write |
| GET | `/cms/portfolio/:id` | signed in · content:write |
| POST | `/cms/portfolio` | signed in · content:write |
| PATCH | `/cms/portfolio/:id` | signed in · content:write |
| POST | `/cms/portfolio/:id/status` | signed in · content:write |
| DELETE | `/cms/portfolio/:id` | signed in · content:write |
| GET | `/cms/testimonials` | signed in · content:write |
| GET | `/cms/testimonials/:id` | signed in · content:write |
| POST | `/cms/testimonials` | signed in · content:write |
| PATCH | `/cms/testimonials/:id` | signed in · content:write |
| POST | `/cms/testimonials/:id/status` | signed in · content:write |
| DELETE | `/cms/testimonials/:id` | signed in · content:write |

## conversations

| Method | Path | Access |
|---|---|---|
| GET | `/conversations` | signed in · messages:manage |
| POST | `/conversations` | signed in · messages:manage |
| GET | `/conversations/:id` | signed in · messages:manage |
| POST | `/conversations/:id/messages` | signed in · messages:manage |

## health

| Method | Path | Access |
|---|---|---|
| GET | `/health` | public |

## invoices

| Method | Path | Access |
|---|---|---|
| GET | `/invoices` | signed in · invoices:read |
| POST | `/invoices` | signed in · invoices:write |
| GET | `/invoices/:id` | signed in · invoices:read |
| GET | `/invoices/:id/pdf` | signed in · invoices:read |
| PATCH | `/invoices/:id` | signed in · invoices:write |
| DELETE | `/invoices/:id` | signed in · invoices:write |
| POST | `/invoices/:id/issue` | signed in · invoices:write |
| POST | `/invoices/:id/cancel` | signed in · invoices:write |
| POST | `/invoices/:id/email` | signed in · invoices:write |
| POST | `/invoices/:id/payments` | signed in · payments:write |

## leads

| Method | Path | Access |
|---|---|---|
| POST | `/leads/public` | public |
| GET | `/leads` | signed in · leads:read |
| GET | `/leads/board` | signed in · leads:read |
| GET | `/leads/export.csv` | signed in · leads:read |
| GET | `/leads/assignees` | signed in · leads:read |
| GET | `/leads/scoring-rules` | signed in · leads:read |
| PUT | `/leads/scoring-rules` | signed in · settings:manage |
| POST | `/leads/bulk-status` | signed in · leads:write |
| POST | `/leads` | signed in · leads:write |
| GET | `/leads/:id` | signed in · leads:read |
| PATCH | `/leads/:id` | signed in · leads:write |
| POST | `/leads/:id/notes` | signed in · leads:write |
| DELETE | `/leads/:id` | signed in · leads:write |

## live

| Method | Path | Access |
|---|---|---|
| GET | `/live` | public |

## notifications

| Method | Path | Access |
|---|---|---|
| GET | `/notifications` | signed in |
| POST | `/notifications/read-all` | signed in |
| POST | `/notifications/:id/read` | signed in |

## payments

| Method | Path | Access |
|---|---|---|
| GET | `/payments` | signed in · payments:read |
| PATCH | `/payments/:id` | signed in · payments:write |

## portal

| Method | Path | Access |
|---|---|---|
| GET | `/portal/overview` | client |
| GET | `/portal/projects` | client |
| GET | `/portal/projects/:id` | client |
| GET | `/portal/tasks` | client |
| GET | `/portal/conversations` | client |
| POST | `/portal/conversations` | client |
| GET | `/portal/conversations/:id` | client |
| POST | `/portal/conversations/:id/messages` | client |
| GET | `/portal/tickets` | client |
| POST | `/portal/tickets` | client |
| GET | `/portal/tickets/:id` | client |
| POST | `/portal/tickets/:id/replies` | client |
| PATCH | `/portal/account` | client |
| POST | `/portal/account/closure-request` | client |
| GET | `/portal/seo/audits` | client |
| GET | `/portal/seo/audits/:id` | client |
| GET | `/portal/seo/audits/:id/report.pdf` | client |
| GET | `/portal/invoices` | client |
| GET | `/portal/invoices/:id` | client |
| GET | `/portal/invoices/:id/pdf` | client |

## projects

| Method | Path | Access |
|---|---|---|
| GET | `/projects` | signed in · projects:read |
| POST | `/projects` | signed in · projects:write |
| GET | `/projects/:id` | signed in · projects:read |
| PATCH | `/projects/:id` | signed in · projects:write |
| DELETE | `/projects/:id` | signed in · projects:write |
| POST | `/projects/:id/milestones` | signed in · projects:write |
| PATCH | `/projects/:id/milestones/:mid` | signed in · projects:write |
| DELETE | `/projects/:id/milestones/:mid` | signed in · projects:write |
| POST | `/projects/:id/updates` | signed in · projects:write |

## public

| Method | Path | Access |
|---|---|---|
| GET | `/public/blog` | public |
| GET | `/public/blog/:slug` | public |
| GET | `/public/blog-categories` | public |
| GET | `/public/services` | public |
| GET | `/public/pricing` | public |
| GET | `/public/faqs` | public |
| GET | `/public/case-studies` | public |
| GET | `/public/case-studies/:slug` | public |
| GET | `/public/portfolio` | public |
| GET | `/public/testimonials` | public |
| GET | `/public/settings` | public |

## ready

| Method | Path | Access |
|---|---|---|
| GET | `/ready` | public |

## seo-audits

| Method | Path | Access |
|---|---|---|
| GET | `/seo-audits` | signed in · seo:read |
| POST | `/seo-audits` | signed in · seo:write |
| GET | `/seo-audits/:id` | signed in · seo:read |
| GET | `/seo-audits/:id/report.pdf` | signed in · seo:read |
| PATCH | `/seo-audits/:id` | signed in · seo:write |
| DELETE | `/seo-audits/:id` | signed in · seo:write |
| POST | `/seo-audits/:id/publish` | signed in · seo:write |
| POST | `/seo-audits/:id/unpublish` | signed in · seo:write |
| POST | `/seo-audits/:id/issues/visibility` | signed in · seo:write |
| POST | `/seo-audits/:id/issues` | signed in · seo:write |
| PATCH | `/seo-audits/:id/issues/:iid` | signed in · seo:write |
| DELETE | `/seo-audits/:id/issues/:iid` | signed in · seo:write |

## settings

| Method | Path | Access |
|---|---|---|
| GET | `/settings/site` | signed in · content:write |
| PUT | `/settings/site` | signed in · settings:manage |

## support-tickets

| Method | Path | Access |
|---|---|---|
| GET | `/support-tickets` | signed in · support:manage |
| GET | `/support-tickets/:id` | signed in · support:manage |
| PATCH | `/support-tickets/:id` | signed in · support:manage |
| POST | `/support-tickets/:id/replies` | signed in · support:manage |

## tasks

| Method | Path | Access |
|---|---|---|
| GET | `/tasks` | signed in · tasks:read |
| POST | `/tasks` | signed in · tasks:write |
| PATCH | `/tasks/:id` | signed in · tasks:write |
| DELETE | `/tasks/:id` | signed in · tasks:write |

## users

| Method | Path | Access |
|---|---|---|
| GET | `/users` | signed in · users:read |
| POST | `/users/invite` | signed in · users:manage |
| PATCH | `/users/:id` | signed in · users:manage |
