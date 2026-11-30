# CMS and automation (Phase 9)
Staff with `content:write` (super admin, admin, SEO specialist) manage content at **/admin/content**; settings at **/admin/settings** (editing needs `settings:manage`). The public site reads published content from `GET /api/v1/public/*` and refreshes about once a minute (ISR, `revalidate = 60`). There is no deploy step for routine edits.

## Content types
Blog posts and categories, the 8 service pages, pricing plans, FAQs, case studies, portfolio projects, testimonials, site settings. One generic, validated engine (`controllers/cms.engine.ts`) provides list/search, create, update, status workflow and delete for all of them; each type adds its own Zod schema.

## Rules that protect what the public sees
- **Status workflow:** draft -> published -> archived. Only published items are public. A published item with a future publish date is **scheduled** and appears automatically when due (no job needed). Published items must be archived before deletion.
- **Slugs** are generated (accent-safe, de-duplicated with -2, -3) and **locked once published** so public URLs never break. Explicit duplicate slugs are rejected.
- **Verification gates:** testimonials appear only if published **and** verified (the internal verification note is never returned); case-study results and portfolio outcomes appear only when their "verified" flag is set; the flag itself is never exposed.
- **Services:** the 8 service slugs are fixed (leads, forms and URLs depend on them). Copy is editable; services cannot be created or deleted.
- **Pricing:** prices are per currency (USD, GBP, CAD, AUD) in minor units and **never converted**; blank = "Custom quote". Plans have a visibility switch, order, CTA label and CTA link (path or http(s) only).
- **Input safety:** image, canonical, social and website URLs must be http(s); `javascript:`, `data:` and `//` URLs are rejected. Article bodies are Markdown, rendered with `react-markdown` with raw HTML **dropped** and unsafe link schemes removed; external links get `rel="noopener noreferrer nofollow"`. Search text is matched literally.
- Every create/update/publish/delete is written to the audit log.

## Blog / SEO
Per post: title, excerpt, Markdown body, category, tags, author name, featured image (URL + alt text), SEO title (used exactly as written), meta description, canonical URL, reading time (computed). The public post page provides canonical, Open Graph (article) and Twitter metadata, Article and BreadcrumbList JSON-LD, a table of contents (from `##`/`###`, ignoring code blocks), related posts (same category or tags, topped up with the latest) and pagination, category and tag filters. The sitemap lists published posts and case studies (first 100 of each).

## Resilience
Services, FAQs and pricing fall back to the built-in defaults (`packages/shared/src/defaults.ts`) if the API is unreachable, so the marketing site stays up. Detail pages return 404 only when the API says 404; any other API failure raises an error so a temporary outage is never cached as "not found". Defaults are written into the database once, on first start, only into **empty** collections (deleted content is not resurrected). Seeded plans have no prices.

## Not built
Media library and image upload (needs object storage such as Cloudinary: use hosted https images for now), email-template editor (templates remain in code), navigation/footer editor, redirect manager, on-demand cache revalidation (time-based only), slug history, content versioning, scheduled *un*publishing, notification preference matrix per event type, and applying the stored timezone to reports (all reports use UTC).
