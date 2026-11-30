import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { computeTotals } from "@webtivora/shared";
import { startDb, stopDb, clearDb, makeUser, loginAs } from "./helpers";
import { Client } from "../src/models/Client";
import { Project } from "../src/models/Project";
import { Invoice } from "../src/models/Invoice";
import { Payment } from "../src/models/Payment";
import { Notification } from "../src/models/Notification";
import { ActivityLog } from "../src/models/ActivityLog";
import { effectiveStatus, notifyOverdueInvoices } from "../src/services/finance";

async function pdfText(b: Buffer) { const { PDFParse } = (await import("pdf-parse" as string)) as any; const p = new PDFParse({ data: new Uint8Array(b) }); const r = await p.getText(); await p.destroy?.(); return { text: r.text as string, pages: r.total as number }; }
const bin = (res: any, cb: any) => { const d: Buffer[] = []; res.on("data", (c: Buffer) => d.push(c)); res.on("end", () => cb(null, Buffer.concat(d))); };
beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);

async function world() {
  const admin = await makeUser("admin@wv.com", "admin"), manager = await makeUser("mgr@wv.com", "manager"), seo = await makeUser("seo@wv.com", "seo_specialist");
  const A = await Client.create({ name: "Alpha Ltd" }), B = await Client.create({ name: "Beta Inc" });
  const ua = await makeUser("ua@alpha.com", "client", { client: A._id }), ua2 = await makeUser("ua2@alpha.com", "client", { client: A._id }), ub = await makeUser("ub@beta.com", "client", { client: B._id });
  const pB = await Project.create({ client: B._id, name: "Beta project" });
  return { admin, manager, seo, A, B, ua, ua2, ub, pB, a: await loginAs("admin@wv.com") };
}
type W = Awaited<ReturnType<typeof world>>;
// 2x50.00 + 1x25.00 = 125.00; -10% = 112.50; +10% tax = 123.75
const body = (w: W, o: object = {}) => ({ client: String(w.A._id), currency: "USD", dueDate: "2099-01-01", lineItems: [{ description: "Technical SEO audit", quantity: 2, unitPriceMinor: 5000 }, { description: "Monthly report", quantity: 1, unitPriceMinor: 2500 }], discount: { type: "percent", value: 10 }, taxRatePercent: 10, ...o });
const mkDraft = async (w: W, o: object = {}) => (await w.a.call("post", "/invoices", body(w, o))).body.data;
const mkIssued = async (w: W, o: object = {}) => { const d = await mkDraft(w, o); return (await w.a.call("post", `/invoices/${d._id}/issue`)).body.data; };
const pay = (w: W, id: string, amountMinor: number, o: object = {}) => w.a.call("post", `/invoices/${id}/payments`, { amountMinor, method: "bank_transfer", ...o });

describe("totals maths (shared, integer minor units)", () => {
  it("applies discount before tax and rounds half-up to whole minor units", () => {
    expect(computeTotals([{ quantity: 2, unitPriceMinor: 5000 }, { quantity: 1, unitPriceMinor: 2500 }], { type: "percent", value: 10 }, 10)).toMatchObject({ subtotalMinor: 12500, discountMinor: 1250, taxMinor: 1125, totalMinor: 12375 });
    expect(computeTotals([{ quantity: 3, unitPriceMinor: 3333 }], null, 0).totalMinor).toBe(9999);
    expect(computeTotals([{ quantity: 1.5, unitPriceMinor: 1001 }], null).lines).toEqual([1502]); // 1501.5 -> 1502
    expect(computeTotals([{ quantity: 1, unitPriceMinor: 1001 }], null, 7.5).taxMinor).toBe(75); // 75.075 -> 75
    expect(computeTotals([{ quantity: 1.1, unitPriceMinor: 1000 }], null).lines).toEqual([1100]); // no float drift
  });
  it("caps a fixed discount at the subtotal and handles 100% and empty input", () => {
    expect(computeTotals([{ quantity: 1, unitPriceMinor: 1000 }], { type: "fixed", valueMinor: 5000 }, 20).totalMinor).toBe(0);
    expect(computeTotals([{ quantity: 1, unitPriceMinor: 1000 }], { type: "percent", value: 100 }).totalMinor).toBe(0);
    expect(computeTotals([], null)).toMatchObject({ subtotalMinor: 0, totalMinor: 0 });
  });
  it("derives status with overdue taking precedence, due date meaning end of day", () => {
    const now = new Date("2026-11-20T12:00:00Z"), due = (d: string) => new Date(d);
    expect(effectiveStatus({ state: "issued", totalMinor: 100, paidMinor: 0, dueDate: due("2026-11-20") }, now)).toBe("sent"); // due today: not overdue yet
    expect(effectiveStatus({ state: "issued", totalMinor: 100, paidMinor: 0, dueDate: due("2026-11-19") }, now)).toBe("overdue");
    expect(effectiveStatus({ state: "issued", totalMinor: 100, paidMinor: 40, dueDate: due("2026-11-19") }, now)).toBe("overdue");
    expect(effectiveStatus({ state: "issued", totalMinor: 100, paidMinor: 40, dueDate: due("2027-01-01") }, now)).toBe("partially_paid");
    expect(effectiveStatus({ state: "issued", totalMinor: 100, paidMinor: 100, dueDate: due("2020-01-01") }, now)).toBe("paid");
  });
});

describe("authorization and validation", () => {
  it("anonymous 401, client 403, seo_specialist 403, manager read-only, admin writes", async () => {
    const w = await world(); const ua = await loginAs("ua@alpha.com"), m = await loginAs("mgr@wv.com"), s = await loginAs("seo@wv.com");
    expect((await ua.call("get", "/invoices")).status).toBe(403); expect((await ua.call("post", "/invoices", body(w))).status).toBe(403);
    expect((await s.call("get", "/invoices")).status).toBe(403); expect((await s.call("get", "/payments")).status).toBe(403);
    expect((await m.call("get", "/invoices")).status).toBe(200); expect((await m.call("post", "/invoices", body(w))).status).toBe(403);
    const inv = await mkIssued(w); expect((await m.call("post", `/invoices/${inv._id}/payments`, { amountMinor: 100, method: "cash" })).status).toBe(403);
    expect((await w.a.call("post", "/invoices", body(w), { csrf: false })).status).toBe(403);
  });
  it("computes totals server-side and ignores totals supplied by the caller", async () => {
    const w = await world(); const d = await mkDraft(w, { totalMinor: 1, paidMinor: 99999, state: "issued", number: "INV-HACK", subtotalMinor: 1 });
    expect(d).toMatchObject({ subtotalMinor: 12500, discountMinor: 1250, taxMinor: 1125, totalMinor: 12375, paidMinor: 0, state: "draft", status: "draft" }); expect(d.number).toBeUndefined();
    expect(d.lineItems.map((l: any) => l.amountMinor)).toEqual([10000, 2500]);
  });
  it("rejects bad input", async () => {
    const w = await world(); const post = (o: object) => w.a.call("post", "/invoices", body(w, o));
    for (const bad of [{ lineItems: [] }, { lineItems: [{ description: "x", quantity: 1, unitPriceMinor: -5 }] }, { lineItems: [{ description: "x", quantity: 1.005, unitPriceMinor: 5 }] }, { lineItems: [{ description: "x", quantity: 0, unitPriceMinor: 5 }] }, { currency: "EUR" }, { discount: { type: "percent", value: 101 } }, { taxRatePercent: -1 }]) expect((await post(bad)).status).toBe(422);
    expect((await post({ issueDate: "2026-12-01", dueDate: "2026-11-01" })).status).toBe(400);
    expect((await post({ project: String(w.pB._id) })).status).toBe(400); expect((await post({ client: "6afd7654cf09af3895e3414c" })).status).toBe(400);
  });
});

describe("lifecycle", () => {
  it("issues with sequential numbers, notifies only that company, and locks amounts", async () => {
    const w = await world(); const a = await mkIssued(w), b = await mkIssued(w); const yr = new Date().getUTCFullYear();
    expect([a.number, b.number]).toEqual([`INV-${yr}-0001`, `INV-${yr}-0002`]); expect(a.state).toBe("issued");
    expect(await Notification.countDocuments({ type: "invoice_created", user: { $in: [w.ua._id, w.ua2._id] } })).toBe(4); // 2 invoices x 2 company users expect(await Notification.countDocuments({ user: w.ub._id })).toBe(0);
    expect((await w.a.call("post", `/invoices/${a._id}/issue`)).status).toBe(409);
    expect((await w.a.call("patch", `/invoices/${a._id}`, { lineItems: [{ description: "x", quantity: 1, unitPriceMinor: 1 }] })).status).toBe(409);
    expect((await w.a.call("patch", `/invoices/${a._id}`, { currency: "GBP" })).status).toBe(409);
    expect((await w.a.call("patch", `/invoices/${a._id}`, { dueDate: "2099-06-01", notes: "Thanks!" })).status).toBe(200);
    expect(await ActivityLog.countDocuments({ action: "invoice.issued" })).toBe(2);
  });
  it("refuses to issue a zero-total invoice; drafts can be edited and deleted, issued ones cannot", async () => {
    const w = await world(); const zero = await mkDraft(w, { lineItems: [{ description: "Free", quantity: 1, unitPriceMinor: 0 }], discount: null, taxRatePercent: 0 });
    expect((await w.a.call("post", `/invoices/${zero._id}/issue`)).status).toBe(409);
    const d = await mkDraft(w); const e = await w.a.call("patch", `/invoices/${d._id}`, { lineItems: [{ description: "New", quantity: 1, unitPriceMinor: 20000 }], taxRatePercent: 0, discount: null });
    expect(e.body.data.totalMinor).toBe(20000);
    expect((await w.a.call("delete", `/invoices/${d._id}`)).status).toBe(200); expect((await w.a.call("get", `/invoices/${d._id}`)).status).toBe(404);
    const issued = await mkIssued(w); expect((await w.a.call("delete", `/invoices/${issued._id}`)).status).toBe(409);
  });
  it("cancelling is blocked while payments exist; cancelled invoices accept nothing", async () => {
    const w = await world(); const a = await mkIssued(w), b = await mkIssued(w); await pay(w, a._id, 1000);
    expect((await w.a.call("post", `/invoices/${a._id}/cancel`)).body.error.code).toBe("HAS_PAYMENTS");
    const c = await w.a.call("post", `/invoices/${b._id}/cancel`); expect(c.body.data.status).toBe("cancelled");
    expect((await pay(w, b._id, 100)).status).toBe(409); expect((await w.a.call("patch", `/invoices/${b._id}`, { notes: "x" })).status).toBe(409);
  });
});

describe("payments", () => {
  it("tracks partial and full payment, rejects overpayment and duplicate references", async () => {
    const w = await world(); const inv = await mkIssued(w);
    const p1 = await pay(w, inv._id, 5000, { transactionReference: "TXN-1" }); expect(p1.status).toBe(201); expect(p1.body.data.invoice).toMatchObject({ paidMinor: 5000, status: "partially_paid", balanceMinor: 7375 }); expect(p1.body.data.payment.currency).toBe("USD");
    expect((await pay(w, inv._id, 100, { transactionReference: "TXN-1" })).body.error.code).toBe("DUPLICATE");
    expect((await pay(w, inv._id, 7376)).body.error.code).toBe("OVERPAYMENT");
    const p2 = await pay(w, inv._id, 7375); expect(p2.body.data.invoice).toMatchObject({ paidMinor: 12375, status: "paid", balanceMinor: 0 });
    expect((await pay(w, inv._id, 1)).status).toBe(409);
    expect(await Notification.countDocuments({ type: "payment_received", user: w.ua._id })).toBe(2);
  });
  it("only completed payments count; pending can complete or fail; refunds recompute from scratch", async () => {
    const w = await world(); const inv = await mkIssued(w);
    const pend = (await pay(w, inv._id, 4000, { status: "pending" })).body.data.payment; expect((await w.a.call("get", `/invoices/${inv._id}`)).body.data.invoice.paidMinor).toBe(0);
    expect((await w.a.call("patch", `/payments/${pend._id}`, { status: "completed" })).body.data.invoice.paidMinor).toBe(4000);
    const done = (await pay(w, inv._id, 8375)).body.data.payment; expect((await Invoice.findById(inv._id))!.paidMinor).toBe(12375);
    const ref = await w.a.call("patch", `/payments/${done._id}`, { status: "refunded" }); expect(ref.body.data.invoice).toMatchObject({ paidMinor: 4000, status: "partially_paid" });
    expect((await w.a.call("patch", `/payments/${done._id}`, { status: "completed" })).body.error.code).toBe("INVALID_TRANSITION");
    const p2 = (await pay(w, inv._id, 100, { status: "pending" })).body.data.payment; await w.a.call("patch", `/payments/${p2._id}`, { status: "failed" });
    const sum = (await Payment.find({ invoice: inv._id, status: "completed" })).reduce((n, p) => n + p.amountMinor, 0); expect(sum).toBe((await Invoice.findById(inv._id))!.paidMinor);
  });
  it("cannot pay a draft; cannot complete a pending payment past the total; validates input", async () => {
    const w = await world(); const d = await mkDraft(w); expect((await pay(w, d._id, 100)).status).toBe(409);
    const inv = await mkIssued(w); await pay(w, inv._id, 12000); const pend = (await pay(w, inv._id, 400, { status: "pending" })).body.data.payment;
    await pay(w, inv._id, 375); expect((await w.a.call("patch", `/payments/${pend._id}`, { status: "completed" })).body.error.code).toBe("OVERPAYMENT");
    for (const bad of [{ amountMinor: 0 }, { amountMinor: 1.5 }, { amountMinor: -5 }, { method: "bitcoin" }]) expect((await pay(w, inv._id, 100, bad)).status).toBe(422);
  });
  it("lists payments with filters", async () => {
    const w = await world(); const inv = await mkIssued(w); await pay(w, inv._id, 1000); await pay(w, inv._id, 500, { status: "pending" });
    const all = (await w.a.call("get", "/payments")).body; expect(all.meta.total).toBe(2); expect((await w.a.call("get", "/payments?status=pending")).body.data).toHaveLength(1);
    expect((await w.a.call("get", `/payments?invoice=${inv._id}`)).body.data[0].invoice.number).toBe(inv.number);
  });
});

describe("overdue handling", () => {
  it("status filters agree with the displayed status for every state", async () => {
    const w = await world(); const mk = async (o: object, paid = 0) => { const i = await mkIssued(w, o); if (paid) await pay(w, i._id, paid); return i; };
    const sent = await mk({ dueDate: "2099-01-01" }), part = await mk({ dueDate: "2099-01-01" }, 1000), paid = await mk({ dueDate: "2099-01-01" }, 12375);
    const od = await mk({ issueDate: "2019-01-01", dueDate: "2020-01-01" }), odPart = await mk({ issueDate: "2019-01-01", dueDate: "2020-01-01" }, 500), canc = await mkIssued(w); await w.a.call("post", `/invoices/${canc._id}/cancel`); const draft = await mkDraft(w);
    const ids = async (s: string) => (await w.a.call("get", `/invoices?status=${s}`)).body.data.map((x: any) => x._id).sort();
    const exp = (...xs: any[]) => xs.map((x) => x._id).sort();
    expect(await ids("sent")).toEqual(exp(sent)); expect(await ids("partially_paid")).toEqual(exp(part)); expect(await ids("paid")).toEqual(exp(paid));
    expect(await ids("overdue")).toEqual(exp(od, odPart)); expect(await ids("cancelled")).toEqual(exp(canc)); expect(await ids("draft")).toEqual(exp(draft));
    const all = (await w.a.call("get", "/invoices?limit=50")).body.data; expect(all.find((x: any) => x._id === odPart._id).status).toBe("overdue");
    expect((await w.a.call("get", "/invoices?status=bogus")).status).toBe(422);
  });
  it("notifies once per overdue invoice (client and staff), never for paid ones", async () => {
    const w = await world(); const od = await mkIssued(w, { issueDate: "2019-01-01", dueDate: "2020-01-01" }); const paid = await mkIssued(w, { issueDate: "2019-01-01", dueDate: "2020-01-01" }); await pay(w, paid._id, 12375);
    expect(await notifyOverdueInvoices()).toBe(1);
    expect(await Notification.countDocuments({ type: "payment_overdue", user: { $in: [w.ua._id, w.ua2._id] } })).toBe(2); expect(await Notification.countDocuments({ type: "payment_overdue", user: w.admin._id })).toBe(1); expect(await Notification.countDocuments({ user: w.ub._id })).toBe(0);
    expect(await notifyOverdueInvoices()).toBe(0); expect(await Notification.countDocuments({ type: "payment_overdue" })).toBe(4); void od;
  });
});

describe("client portal (isolation)", () => {
  it("shows only the company's non-draft invoices and hides internal fields and failed payments", async () => {
    const w = await world(); const inv = await mkIssued(w); const draft = await mkDraft(w); const other = (await w.a.call("post", "/invoices", body(w, { client: String(w.B._id) }))).body.data; await w.a.call("post", `/invoices/${other._id}/issue`);
    await pay(w, inv._id, 1000, { transactionReference: "T1" }); const f = (await pay(w, inv._id, 500, { status: "pending" })).body.data.payment; await w.a.call("patch", `/payments/${f._id}`, { status: "failed" });
    const c = await loginAs("ua@alpha.com"); const list = (await c.call("get", "/portal/invoices")).body.data;
    expect(list.invoices.map((i: any) => i.number)).toEqual([inv.number]); expect(list.outstanding).toEqual([{ currency: "USD", amountMinor: 11375 }]);
    const d = (await c.call("get", `/portal/invoices/${inv._id}`)).body.data; expect(d.payments).toHaveLength(1);
    const flat = JSON.stringify(d); for (const leak of ["createdBy", "overdueNotifiedAt", "recordedBy", String(w.B._id)]) expect(flat).not.toContain(leak);
    expect((await c.call("get", `/portal/invoices/${draft._id}`)).status).toBe(404); expect((await c.call("get", `/portal/invoices/${other._id}`)).status).toBe(404); expect((await c.call("get", `/portal/invoices/${other._id}/pdf`)).status).toBe(404);
    expect((await (await loginAs("ub@beta.com")).call("get", `/portal/invoices/${inv._id}`)).status).toBe(404);
  });
  it("reports outstanding amounts per currency, never mixed", async () => {
    const w = await world(); await mkIssued(w); await mkIssued(w, { currency: "GBP", lineItems: [{ description: "UK work", quantity: 1, unitPriceMinor: 10000 }], discount: null, taxRatePercent: 0 });
    const c = await loginAs("ua@alpha.com"); const o = (await c.call("get", "/portal/overview")).body.data;
    expect(o.outstandingInvoices.sort((a: any, b: any) => a.currency.localeCompare(b.currency))).toEqual([{ currency: "GBP", amountMinor: 10000 }, { currency: "USD", amountMinor: 12375 }]); expect(o.overdueInvoices).toBe(0);
    expect((await (await loginAs("ub@beta.com")).call("get", "/portal/overview")).body.data.outstandingInvoices).toEqual([]);
  });
});

describe("invoice PDFs and email", () => {
  it("renders real content for staff and client, with a PAID stamp once settled", async () => {
    const w = await world(); const inv = await mkIssued(w); await pay(w, inv._id, 12375);
    const s = await w.a.call("get", `/invoices/${inv._id}/pdf`).buffer(true).parse(bin); expect(s.headers["content-type"]).toBe("application/pdf"); expect(s.headers["content-disposition"]).toMatch(/filename="inv-\d{4}-0001\.pdf"/);
    const st = (await pdfText(s.body)).text; for (const t of [inv.number, "Alpha Ltd", "Technical SEO audit", "$123.75", "$125.00", "Discount (10%)", "Tax (10%)", "PAID"]) expect(st).toContain(t);
    const c = await loginAs("ua@alpha.com"); const cl = await c.call("get", `/portal/invoices/${inv._id}/pdf`).buffer(true).parse(bin); expect(cl.status).toBe(200); expect((await pdfText(cl.body)).text).toContain("$123.75");
  });
  it("marks drafts, formats other currencies, survives odd text and paginates", async () => {
    const w = await world(); const d = await mkDraft(w, { currency: "GBP", lineItems: [{ description: "Caf\u00E9 \u{1F680} \u65E5\u672C work", quantity: 1, unitPriceMinor: 123456 }], discount: null, taxRatePercent: 0 });
    const r = await w.a.call("get", `/invoices/${d._id}/pdf`).buffer(true).parse(bin); const t = (await pdfText(r.body)).text; expect(t).toContain("DRAFT"); expect(t).toContain("\u00A31,234.56"); expect(t).toContain("Caf\u00E9");
    const big = await mkDraft(w, { lineItems: Array.from({ length: 45 }, (_, i) => ({ description: `Line item ${i + 1} ` + "detail ".repeat(15), quantity: 1, unitPriceMinor: 1000 })), discount: null, taxRatePercent: 0 });
    const r2 = await w.a.call("get", `/invoices/${big._id}/pdf`).buffer(true).parse(bin); const p = await pdfText(r2.body); expect(p.pages).toBeGreaterThan(1); expect(p.text).toContain("$450.00"); expect(p.text).toContain(`Page ${p.pages} of ${p.pages}`);
  });
  it("emails only issued invoices to the company's users", async () => {
    const w = await world(); const d = await mkDraft(w); expect((await w.a.call("post", `/invoices/${d._id}/email`, {})).status).toBe(409);
    const inv = await mkIssued(w); expect((await w.a.call("post", `/invoices/${inv._id}/email`, { message: "Hello" })).body.data).toEqual({ recipients: 2, delivered: 0 }); // no SMTP in tests
    const lonely = await Client.create({ name: "No Users" }); const i2 = (await w.a.call("post", "/invoices", body(w, { client: String(lonely._id) }))).body.data; await w.a.call("post", `/invoices/${i2._id}/issue`);
    expect((await w.a.call("post", `/invoices/${i2._id}/email`, {})).status).toBe(400);
  });
});

describe("finance and operations analytics", () => {
  it("aggregates per currency from real records and excludes drafts, cancelled and refunded money", async () => {
    const w = await world(); const now = new Date(); const mk = async (o: any) => { const t = o.total; return Invoice.create({ client: o.client ?? w.A._id, currency: o.currency ?? "USD", issueDate: now, dueDate: o.due ?? new Date("2099-01-01"), state: o.state ?? "issued", totalMinor: t, subtotalMinor: t, paidMinor: o.paid ?? 0, lineItems: [{ description: "x", quantity: 1, unitPriceMinor: t, amountMinor: t }], number: o.state === "draft" ? undefined : `T-${Math.random()}` }); };
    const u1 = await mk({ total: 10000, paid: 10000 }), u2 = await mk({ total: 5000, client: w.B._id, due: new Date("2020-01-01") }); await mk({ total: 7777, state: "cancelled" }); await mk({ total: 9999, state: "draft" }); const g1 = await mk({ total: 20000, currency: "GBP" });
    const p = (inv: any, amt: number, status: string, cur = "USD") => Payment.create({ reference: `P-${Math.random()}`, client: inv.client, invoice: inv._id, amountMinor: amt, currency: cur, method: "cash", status, paymentDate: now });
    await p(u1, 10000, "completed"); await p(u1, 3000, "refunded"); await p(u2, 1000, "failed"); await p(g1, 4000, "completed", "GBP"); await Invoice.updateOne({ _id: g1._id }, { paidMinor: 4000 });
    await Project.create([{ client: w.A._id, name: "P1", status: "in_progress", dueDate: new Date("2020-01-01") }, { client: w.A._id, name: "P2", status: "completed", dueDate: new Date("2020-01-01") }, { client: w.A._id, name: "P3", status: "pending" }, { client: w.A._id, name: "P4", status: "planning", dueDate: new Date("2099-01-01") }]);
    const d = (await (await loginAs("mgr@wv.com")).call("get", "/analytics/business?range=30d")).body.data;
    const usd = d.currencies.find((c: any) => c.currency === "USD"), gbp = d.currencies.find((c: any) => c.currency === "GBP");
    expect(usd).toMatchObject({ invoiced: 15000, collected: 10000, outstanding: 5000, overdue: 5000 }); expect(gbp).toMatchObject({ invoiced: 20000, collected: 4000, outstanding: 16000, overdue: 0 });
    expect(usd.topClients.map((c: any) => [c.name, c.invoiced])).toEqual([["Alpha Ltd", 10000], ["Beta Inc", 5000]]);
    const m = usd.series.at(-1); expect(m).toMatchObject({ invoiced: 15000, collected: 10000 }); expect(d.currencies).toHaveLength(2);
    expect(Object.fromEntries(d.invoiceStatus.map((x: any) => [x.key, x.count]))).toEqual({ sent: 0, partially_paid: 1, paid: 1, overdue: 1 }); // three issued invoices in range; draft and cancelled are excluded
    expect(d.projects).toEqual({ active: 2, pending: 2, onHold: 0, completed: 1, delayed: 1 }); // pending = P3 + the fixture's Beta project expect(d.clients.active).toBe(2);
    expect((await (await loginAs("seo@wv.com")).call("get", "/analytics/business")).status).toBe(403); expect((await (await loginAs("ua@alpha.com")).call("get", "/analytics/business")).status).toBe(403);
  });
  it("returns an empty, well-formed result when there is no finance data", async () => {
    await world(); const d = (await (await loginAs("mgr@wv.com")).call("get", "/analytics/business?range=90d")).body.data;
    expect(d.currencies).toEqual([]); expect(d.invoiceStatus.every((x: any) => x.count === 0)).toBe(true); expect(d.projects).toMatchObject({ active: 0, delayed: 0 });
  });
});
