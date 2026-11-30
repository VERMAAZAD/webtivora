import { z } from "zod";
import { INVOICE_STATUSES, PAYMENT_STATUSES, normalizeUrl } from "@webtivora/shared";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { audit } from "../utils/audit";
import { escRe, meta, ok, paging, toDate } from "../utils/http";
import { brandedEmail, sendMail } from "../utils/mailer";
import { env } from "../config/env";
import { Client } from "../models/Client";
import { Project } from "../models/Project";
import { Invoice } from "../models/Invoice";
import { Payment } from "../models/Payment";
import { User } from "../models/User";
import { applyTotals, effectiveStatus, newPaymentReference, nextInvoiceNumber, recomputePaid, statusFilter } from "../services/finance";
import { invoiceFilename, invoicePdf } from "../services/invoiceHelpers";
import { money } from "../services/invoicePdf";
import { clientUserIds, notify } from "../services/notify";

const view = (i: any) => ({ ...(i.toObject?.() ?? i), status: effectiveStatus(i), balanceMinor: Math.max(0, i.totalMinor - i.paidMinor) });
const find = async (id: unknown) => { const i = await Invoice.findOne({ _id: id, deletedAt: null }); if (!i) throw ApiError.notFound("Invoice not found"); return i; };
const checkDates = (issue?: Date, due?: Date) => { if (issue && due && +due < +issue) throw ApiError.badRequest("Due date cannot be before the issue date"); };
const checkProject = async (project: unknown, client: unknown) => { if (project && !(await Project.exists({ _id: project, client: client as never, deletedAt: null }))) throw ApiError.badRequest("That project does not belong to this client"); };

export const list = asyncHandler(async (req, res) => {
  const p = paging(req); const f: Record<string, any> = { deletedAt: null };
  if (req.query.status) Object.assign(f, statusFilter(z.enum(INVOICE_STATUSES).parse(req.query.status)));
  if (req.query.client) f.client = z.string().regex(/^[a-f0-9]{24}$/).parse(req.query.client);
  if (typeof req.query.q === "string" && req.query.q.trim()) f.number = new RegExp(escRe(req.query.q.trim().slice(0, 40)), "i");
  const [rows, total] = await Promise.all([Invoice.find(f).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate("client", "name").lean(), Invoice.countDocuments(f)]);
  res.json(ok(rows.map(view), meta(p, total)));
});
export const detail = asyncHandler(async (req, res) => {
  const inv = await Invoice.findOne({ _id: req.params.id, deletedAt: null }).populate("client", "name").lean(); if (!inv) throw ApiError.notFound("Invoice not found");
  res.json(ok({ invoice: view(inv), payments: await Payment.find({ invoice: inv._id }).sort({ paymentDate: -1 }).lean() }));
});
export const create = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!(await Client.exists({ _id: b.client, deletedAt: null, status: "active" }))) throw ApiError.badRequest("Client not found or not active");
  await checkProject(b.project, b.client); const issueDate = toDate(b.issueDate) ?? new Date(), dueDate = new Date(b.dueDate); checkDates(issueDate, dueDate);
  // Totals are always computed here; any totals sent by the caller are stripped by validation.
  const inv = new Invoice({ client: b.client, project: b.project, currency: b.currency, issueDate, dueDate, lineItems: b.lineItems.map((l: any) => ({ ...l, amountMinor: 0 })), discount: b.discount ?? undefined, taxRatePercent: b.taxRatePercent, notes: b.notes, createdBy: req.auth!.user._id });
  applyTotals(inv); await inv.save(); await audit(req, "invoice.created", { target: inv.id, targetType: "Invoice" });
  res.status(201).json(ok(view(inv)));
});
export const update = asyncHandler(async (req, res) => {
  const inv = await find(req.params.id); const b = { ...req.body };
  if (inv.state === "cancelled") throw new ApiError(409, "INVOICE_LOCKED", "A cancelled invoice cannot be edited");
  if (inv.state === "issued") { const locked = Object.keys(b).filter((k) => !["dueDate", "notes"].includes(k)); if (locked.length) throw new ApiError(409, "INVOICE_LOCKED", "An issued invoice's amounts, dates and currency are locked. Cancel it and issue a new one to change them."); }
  if (b.project) await checkProject(b.project, inv.client); if (b.project === null) b.project = undefined;
  if (b.issueDate) b.issueDate = new Date(b.issueDate); if (b.dueDate) b.dueDate = new Date(b.dueDate); checkDates(b.issueDate ?? inv.issueDate, b.dueDate ?? inv.dueDate);
  if (b.lineItems) b.lineItems = b.lineItems.map((l: any) => ({ ...l, amountMinor: 0 })); if (b.discount === null) b.discount = undefined;
  inv.set(b); if (b.lineItems || "discount" in b || "taxRatePercent" in b) applyTotals(inv); await inv.save();
  await audit(req, "invoice.updated", { target: inv.id, targetType: "Invoice", meta: { fields: Object.keys(req.body) } }); res.json(ok(view(inv)));
});
export const issue = asyncHandler(async (req, res) => {
  const inv = await find(req.params.id); if (inv.state !== "draft") throw new ApiError(409, "INVOICE_LOCKED", "Only a draft invoice can be issued");
  if (!inv.lineItems.length || inv.totalMinor <= 0) throw new ApiError(409, "INVALID_INVOICE", "An invoice needs at least one line item and a total above zero");
  const now = new Date(); inv.issueDate ??= now; checkDates(inv.issueDate, inv.dueDate);
  inv.number = await nextInvoiceNumber(); inv.state = "issued"; inv.issuedAt = now; await inv.save();
  await notify(await clientUserIds(inv.client), { type: "invoice_created", title: `New invoice ${inv.number}: ${money(inv.totalMinor, inv.currency)}`, link: `/dashboard/invoices/${inv.id}` });
  await audit(req, "invoice.issued", { target: inv.id, targetType: "Invoice", meta: { number: inv.number, total: inv.totalMinor, currency: inv.currency } }); res.json(ok(view(inv)));
});
export const cancel = asyncHandler(async (req, res) => {
  const inv = await find(req.params.id); if (inv.state !== "issued") throw new ApiError(409, "INVOICE_LOCKED", "Only an issued invoice can be cancelled. Delete a draft instead.");
  if (await Payment.exists({ invoice: inv._id, status: { $in: ["completed", "pending"] } })) throw new ApiError(409, "HAS_PAYMENTS", "This invoice has payments. Refund or fail them before cancelling.");
  inv.state = "cancelled"; await inv.save(); await audit(req, "invoice.cancelled", { target: inv.id, targetType: "Invoice" }); res.json(ok(view(inv)));
});
export const remove = asyncHandler(async (req, res) => {
  const inv = await find(req.params.id); if (inv.state !== "draft") throw new ApiError(409, "INVOICE_LOCKED", "Issued invoices cannot be deleted; cancel them instead");
  inv.deletedAt = new Date(); await inv.save(); await audit(req, "invoice.deleted", { target: inv.id, targetType: "Invoice" }); res.json(ok({ deleted: true }));
});
export const pdf = asyncHandler(async (req, res) => {
  const inv = await Invoice.findOne({ _id: req.params.id, deletedAt: null }).populate("client", "name").lean(); if (!inv) throw ApiError.notFound("Invoice not found");
  const buf = await invoicePdf(inv, (inv.client as any).name); res.setHeader("Content-Type", "application/pdf"); res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Disposition", `attachment; filename="${invoiceFilename(inv.number)}"`); res.send(buf);
});
export const email = asyncHandler(async (req, res) => {
  const inv = await Invoice.findOne({ _id: req.params.id, deletedAt: null }).populate("client", "name").lean(); if (!inv) throw ApiError.notFound("Invoice not found");
  if (inv.state !== "issued") throw new ApiError(409, "INVALID_STATE", "Only an issued invoice can be emailed");
  const users = await User.find({ client: (inv.client as any)._id, role: "client", status: "active" }).select("email name"); if (!users.length) throw ApiError.badRequest("This client has no active portal users to email");
  const buf = await invoicePdf(inv, (inv.client as any).name); const link = `${env.WEB_URL}/dashboard/invoices/${inv._id}`;
  const results = await Promise.all(users.map((u) => sendMail(u.email, `Invoice ${inv.number} from ${env.BUSINESS_NAME}`, brandedEmail({ title: `Invoice ${inv.number}`, body: `${req.body.message ? req.body.message + " " : ""}Total ${money(inv.totalMinor, inv.currency)}, due ${inv.dueDate.toISOString().slice(0, 10)}. The PDF is attached.`, cta: { label: "View invoice", url: link } }), link, [{ filename: invoiceFilename(inv.number), content: buf, contentType: "application/pdf" }])));
  await audit(req, "invoice.emailed", { target: String(inv._id), targetType: "Invoice", meta: { recipients: users.length, delivered: results.filter(Boolean).length } });
  res.json(ok({ recipients: users.length, delivered: results.filter(Boolean).length }));
});

// ----- payments -----
const loadPayable = async (id: unknown) => { const inv = await find(id); if (inv.state !== "issued") throw new ApiError(409, "INVALID_STATE", "Payments can only be recorded against an issued invoice"); return inv; };
export const addPayment = asyncHandler(async (req, res) => {
  const inv = await loadPayable(req.params.id); const b = req.body;
  if (b.transactionReference && (await Payment.exists({ invoice: inv._id, transactionReference: b.transactionReference, status: { $ne: "failed" } }))) throw new ApiError(409, "DUPLICATE", "A payment with that transaction reference is already recorded for this invoice");
  if (b.status === "completed" && inv.paidMinor + b.amountMinor > inv.totalMinor) throw new ApiError(409, "OVERPAYMENT", `This would exceed the invoice total. Balance due: ${money(inv.totalMinor - inv.paidMinor, inv.currency)}`);
  const pay = await Payment.create({ ...b, paymentDate: toDate(b.paymentDate) ?? new Date(), reference: await newPaymentReference(), client: inv.client, invoice: inv._id, currency: inv.currency, recordedBy: req.auth!.user._id });
  const paid = await recomputePaid(inv._id);
  if (paid > inv.totalMinor) { await Payment.deleteOne({ _id: pay._id }); await recomputePaid(inv._id); throw new ApiError(409, "OVERPAYMENT", "Another payment was recorded at the same time and this one would exceed the invoice total"); } // concurrent-write guard
  if (pay.status === "completed") await notify(await clientUserIds(inv.client), { type: "payment_received", title: `Payment received: ${money(pay.amountMinor, pay.currency)} for ${inv.number}`, link: `/dashboard/invoices/${inv.id}` });
  await audit(req, "payment.recorded", { target: pay.id, targetType: "Payment", meta: { invoice: inv.number, amountMinor: pay.amountMinor, status: pay.status } });
  res.status(201).json(ok({ payment: pay, invoice: view(await find(inv._id)) }));
});
export const listPayments = asyncHandler(async (req, res) => {
  const p = paging(req); const f: Record<string, unknown> = {};
  if (req.query.status) f.status = z.enum(PAYMENT_STATUSES).parse(req.query.status);
  if (req.query.invoice) f.invoice = z.string().regex(/^[a-f0-9]{24}$/).parse(req.query.invoice);
  if (req.query.client) f.client = z.string().regex(/^[a-f0-9]{24}$/).parse(req.query.client);
  const [rows, total] = await Promise.all([Payment.find(f).sort({ paymentDate: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate("client", "name").populate("invoice", "number").lean(), Payment.countDocuments(f)]);
  res.json(ok(rows, meta(p, total)));
});
export const updatePayment = asyncHandler(async (req, res) => {
  const pay = await Payment.findById(req.params.id); if (!pay) throw ApiError.notFound("Payment not found");
  const inv = await find(pay.invoice); const next = req.body.status as string; const prev = pay.status as string;
  const allowed: Record<string, string[]> = { pending: ["completed", "failed"], completed: ["refunded"], failed: [], refunded: [] };
  if (!allowed[prev].includes(next)) throw new ApiError(409, "INVALID_TRANSITION", `A ${prev} payment cannot become ${next}`);
  if (next === "completed" && inv.paidMinor + pay.amountMinor > inv.totalMinor) throw new ApiError(409, "OVERPAYMENT", "Completing this payment would exceed the invoice total");
  pay.status = next as never; await pay.save(); await recomputePaid(inv._id);
  if (next === "completed") await notify(await clientUserIds(inv.client), { type: "payment_received", title: `Payment received: ${money(pay.amountMinor, pay.currency)} for ${inv.number}`, link: `/dashboard/invoices/${inv.id}` });
  await audit(req, "payment.status_changed", { target: pay.id, targetType: "Payment", meta: { from: prev, to: next } }); res.json(ok({ payment: pay, invoice: view(await find(inv._id)) }));
});
