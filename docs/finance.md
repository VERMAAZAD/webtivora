# Finance and payments (Phase 8)
**Money.** Stored as integer minor units (cents/pence). USD, GBP, CAD and AUD all use 2 decimals; a zero- or three-decimal currency would need a per-currency exponent. One shared function (`computeTotals` in `packages/shared`) does all invoice maths for the API and the UI preview: line = round(qty x unit); discount (percent or fixed, capped at the subtotal) comes first; tax applies to the discounted amount; every step rounds half-up to whole minor units. The server always recomputes; totals sent by a caller are ignored.

**One currency per invoice. No conversion.** Every total, KPI and chart is grouped per currency and never added across currencies. A documented conversion source (rate provider and date rule) is required before any base-currency reporting.

**Lifecycle.** Draft (editable, deletable, no number) -> Issued (gapless number `INV-YYYY-NNNN`, client notified, amounts/dates/currency locked; only due date and notes can change) -> Cancelled (only if no completed or pending payments). Issued invoices are never deleted. Displayed status is derived: Paid (paid >= total), Overdue (balance > 0 and the due date, read as end of that UTC day, has passed; wins over partially paid), Partially Paid, Sent. List filters use the same rules in Mongo, so filtered lists and displayed statuses always agree.

**Payments.** Manual records (method, reference, date). Only **completed** payments count. Pending -> completed/failed; completed -> refunded; nothing else. `paidMinor` is recomputed from payments after every change (never incremented), so refunds cannot drift it. Overpayment is rejected, a repeated transaction reference on the same invoice is rejected, and a post-write guard removes a payment if a concurrent write would overshoot the total (MongoDB transactions are not used, so this is a best-effort guard, not a lock).

**Overdue alerts.** An hourly job notifies the client's users and staff once per invoice (`overdueNotifiedAt`).

**PDF.** PDFKit, server-side. Shows business name/address/tax id/payment instructions only if you set `BUSINESS_*` and `PAYMENT_INSTRUCTIONS`; otherwise omitted. Status stamp (Paid, Draft, Overdue...). Latin-1 text only, other characters become "?".

**Portal.** Clients see only non-draft invoices of their own company (404 otherwise), no failed payments, no internal fields. Outstanding amounts are per currency.

**Analytics** (`GET /analytics/business`, `analytics:read`): per currency - invoiced (issued in the period, excluding drafts and cancelled), collected (completed payments dated in the period; refunds excluded), outstanding and overdue (snapshot of all issued invoices), monthly series, top clients; invoice status distribution; active clients; project states incl. delayed (past due, not completed or cancelled).

**Not built:** a payment gateway (and therefore webhooks: none exist to verify), tax/VAT registration logic and per-jurisdiction tax rules, credit notes, recurring invoices, revenue by service, multi-currency conversion, bank reconciliation, and email of overdue reminders (in-app only).
