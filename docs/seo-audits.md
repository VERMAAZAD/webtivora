# SEO audits and reports (Phase 7)
**Everything is human-entered.** There is no crawler. Findings are written or confirmed by a specialist; the PDF is built only from stored records and never claims an automated audit.

**Model.** `SEOAudit` (client, optional project, title, summary, date, draft|published) has many `SEOIssue` findings: title, description, category (12), severity (critical..informational), affected URL or path, evidence, recommended solution, status (open, in progress, fixed, verified, ignored), priority, assigned specialist, `clientVisible`.

**Visibility rules (client portal).** A client sees an audit only if it is **published**, belongs to **their company** (taken from the session), and is not deleted. Within it they see only findings with `clientVisible = true`. `clientVisible` defaults to **false**, so nothing leaks by accident. Portal responses never include the assignee or the visibility flag. Unpublishing or deleting removes access at once. Other companies get 404.

**Resolution rate** = (Fixed + Verified) / (all findings minus Ignored); null when there is nothing to measure. No other score is invented.

**API** (`/api/v1`, `seo:read` / `seo:write`): `GET/POST /seo-audits`, `GET/PATCH/DELETE /seo-audits/:id`, `POST /:id/publish|unpublish` (publish is idempotent and notifies the company's users once), `POST /:id/issues`, `PATCH|DELETE /:id/issues/:iid`, `POST /:id/issues/visibility`, `GET /:id/report.pdf?audience=staff|client`. Portal: `GET /portal/seo/audits`, `/:id` (filters `severity`, `status`), `/:id/report.pdf`.

**PDF.** Built server-side with PDFKit (no browser, no external service): branded header, summary, severity and status overview, findings by severity, running footer with page numbers. Internal versions include hidden findings and are marked. Built-in PDF fonts cover Latin-1 only: other scripts (emoji, CJK) are replaced by "?" rather than breaking the file. Embedding a Unicode font is the fix if non-Latin reports are needed. No charts.

**Not built.** Automated crawling (a separate tested feature per the brief), uploaded report attachments (needs object storage such as Cloudinary), historical comparison between audits, email notification of published reports (in-app only).
