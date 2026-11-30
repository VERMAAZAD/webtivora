import { randomBytes } from "node:crypto";
import { computeTotals, type InvoiceStatus } from "@webtivora/shared";
import { Invoice } from "../models/Invoice";
import { Payment } from "../models/Payment";
import { Counter } from "../models/Counter";
import { clientUserIds, notify, staffRecipients } from "./notify";

const DAY = 86_400_000;
type Inv = { state: string; totalMinor: number; paidMinor: number; dueDate: Date };
/** A due date means "end of that day (UTC)". Overdue wins over partially paid; paid wins over everything for issued invoices. */
export function effectiveStatus(i: Inv, now = new Date()): InvoiceStatus {
  if (i.state === "draft") return "draft"; if (i.state === "cancelled") return "cancelled";
  if (i.paidMinor >= i.totalMinor) return "paid";
  if (+i.dueDate + DAY <= +now) return "overdue";
  return i.paidMinor > 0 ? "partially_paid" : "sent";
}
/** Mongo filter equivalent of effectiveStatus, so list filters and counts agree with what is displayed. */
export function statusFilter(status: InvoiceStatus, now = new Date()): Record<string, unknown> {
  const cutoff = new Date(+now - DAY); // dueDate < cutoff  <=>  dueDate + 1 day <= now
  const unpaid = { $lt: ["$paidMinor", "$totalMinor"] };
  switch (status) {
    case "draft": return { state: "draft" };
    case "cancelled": return { state: "cancelled" };
    case "paid": return { state: "issued", $expr: { $gte: ["$paidMinor", "$totalMinor"] } };
    case "overdue": return { state: "issued", $expr: { $and: [unpaid, { $lte: ["$dueDate", cutoff] }] } };
    case "partially_paid": return { state: "issued", $expr: { $and: [unpaid, { $gt: ["$paidMinor", 0] }, { $gt: ["$dueDate", cutoff] }] } };
    case "sent": return { state: "issued", $expr: { $and: [{ $eq: ["$paidMinor", 0] }, { $lt: ["$paidMinor", "$totalMinor"] }, { $gt: ["$dueDate", cutoff] }] } };
  }
}

export function applyTotals(inv: InstanceType<typeof Invoice>) {
  const t = computeTotals(inv.lineItems.map((l) => ({ quantity: l.quantity, unitPriceMinor: l.unitPriceMinor })), inv.discount?.type ? (inv.discount.type === "percent" ? { type: "percent", value: inv.discount.value ?? 0 } : { type: "fixed", valueMinor: inv.discount.valueMinor ?? 0 }) : null, inv.taxRatePercent);
  inv.lineItems.forEach((l, i) => { l.amountMinor = t.lines[i]; });
  inv.subtotalMinor = t.subtotalMinor; inv.discountMinor = t.discountMinor; inv.taxMinor = t.taxMinor; inv.totalMinor = t.totalMinor;
}
export async function nextInvoiceNumber(year = new Date().getUTCFullYear()) {
  const c = await Counter.findOneAndUpdate({ key: `invoice:${year}` }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return `INV-${year}-${String(c.seq).padStart(4, "0")}`;
}
const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export async function newPaymentReference() {
  for (let i = 0; i < 5; i++) { const r = `PAY-${new Date().getFullYear()}-${Array.from(randomBytes(6), (b) => A[b % A.length]).join("")}`; if (!(await Payment.exists({ reference: r }))) return r; }
  throw new Error("Could not generate payment reference");
}
/** paidMinor is derived: the sum of COMPLETED payments. Recomputing (not incrementing) keeps it correct after refunds and edits. */
export async function recomputePaid(invoiceId: unknown) {
  const [r] = await Payment.aggregate([{ $match: { invoice: invoiceId, status: "completed" } }, { $group: { _id: null, sum: { $sum: "$amountMinor" } } }]);
  const sum = (r?.sum as number) ?? 0; await Invoice.updateOne({ _id: invoiceId as never }, { paidMinor: sum }); return sum;
}
/** Notifies (once per invoice) when an issued invoice passes its due date unpaid. Run hourly by the server; safe to call repeatedly. */
export async function notifyOverdueInvoices(now = new Date()) {
  const list = await Invoice.find({ ...statusFilter("overdue", now), overdueNotifiedAt: null, deletedAt: null }).select("number client dueDate");
  for (const inv of list) {
    const claimed = await Invoice.findOneAndUpdate({ _id: inv._id, overdueNotifiedAt: null }, { overdueNotifiedAt: now }); if (!claimed) continue;
    await notify(await clientUserIds(inv.client), { type: "payment_overdue", title: `Invoice ${inv.number} is overdue`, link: `/dashboard/invoices/${inv.id}` });
    await notify(await staffRecipients(), { type: "payment_overdue", title: `Invoice ${inv.number} is overdue`, link: `/admin/invoices/${inv.id}` });
  }
  return list.length;
}
