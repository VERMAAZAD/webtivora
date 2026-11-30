# Analytics (Phase 5)
`GET /api/v1/analytics/dashboard` and `GET /api/v1/analytics/export.csv` (permission `analytics:read`: super admin, admin, manager). Query: `range` = today | 7d | 30d | 90d | year | custom (+ `from`,`to` as YYYY-MM-DD), `granularity` = auto | day | week | month, `compare` = true | false. Responses are `Cache-Control: no-store`. Every number comes from MongoDB aggregation over real lead records; nothing is hardcoded or estimated.

## Rules
- **Time:** everything is UTC. Custom ranges are whole UTC days, both ends inclusive, max 2 years. "Last N days" includes today. Weeks start Monday. `auto` granularity: day up to 31 days, week up to 120, else month. Empty buckets are filled with zero.
- **Comparison:** the immediately preceding period of equal length. A percentage change is shown only when the previous value is non-zero.
- **Cohort basis:** all lead KPIs and charts count leads *created in the period* and describe their *current* state.
- **Definitions:** Total = created in period. New = still status New. Qualified = now Qualified, Proposal Sent, Negotiation or Won. Conversion rate = Won / Total. Avg first response = mean time from creation to first move out of New, over responded leads only.
- **Funnel:** leads currently at or beyond each stage (New, Contacted, Qualified, Proposal Sent, Won). Lost and Nurture are reported separately. It is not a stage-history funnel.
- **Money:** estimated deal values are grouped per currency (open pipeline, won, average won) and never added across currencies. A documented conversion process is required before any cross-currency totals.
- **Channels:** derived at lead creation from UTM medium/source and referrer (paid, social, organic search, referral, direct, other).
- **Soft-deleted leads** are excluded everywhere.

## Finance and operations
Revenue, collections, outstanding/overdue amounts, invoice status, revenue by client and project/client counts are served by `GET /analytics/business` and documented in [finance.md](finance.md). Still not available: revenue by service (invoices are not linked to services) and any cross-currency total (no conversion source).
