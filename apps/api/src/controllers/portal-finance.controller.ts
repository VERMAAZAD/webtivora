import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { ok } from "../utils/http";
import { Invoice } from "../models/Invoice";
import { Payment } from "../models/Payment";
import { effectiveStatus } from "../services/finance";
import { invoiceFilename, invoicePdf } from "../services/invoiceHelpers";

// Clients see only NON-DRAFT invoices of THEIR company (company id from the session). Failed payments are hidden.
const cid = (req: { clientId?: unknown }) => req.clientId as never;
const PUBLIC = "number issueDate dueDate currency lineItems subtotalMinor discount discountMinor taxRatePercent taxMinor totalMinor paidMinor state notes";
const view = (i: any) => ({ ...i, status: effectiveStatus(i), balanceMinor: Math.max(0, i.totalMinor - i.paidMinor) });
const own = async (req: any, id: unknown) => { const i = await Invoice.findOne({ _id: id, client: cid(req), state: { $ne: "draft" }, deletedAt: null }).select(PUBLIC).lean(); if (!i) throw ApiError.notFound("Invoice not found"); return i; };

export const list = asyncHandler(async (req, res) => {
  const rows = await Invoice.find({ client: cid(req), state: { $ne: "draft" }, deletedAt: null }).sort({ issueDate: -1, createdAt: -1 }).select(PUBLIC).lean();
  const items = rows.map(view); const outstanding: Record<string, number> = {};
  for (const i of items) if (!["paid", "cancelled"].includes(i.status)) outstanding[i.currency] = (outstanding[i.currency] ?? 0) + i.balanceMinor;
  res.json(ok({ invoices: items, outstanding: Object.entries(outstanding).map(([currency, amountMinor]) => ({ currency, amountMinor })), overdueCount: items.filter((i) => i.status === "overdue").length }));
});
export const detail = asyncHandler(async (req, res) => {
  const i = await own(req, req.params.id);
  const payments = await Payment.find({ invoice: i._id, status: { $in: ["completed", "pending", "refunded"] } }).sort({ paymentDate: -1 }).select("reference amountMinor currency method status paymentDate transactionReference").lean();
  res.json(ok({ invoice: view(i), payments }));
});
export const pdf = asyncHandler(async (req, res) => {
  const i = await own(req, req.params.id); const c = await (await import("../models/Client")).Client.findById(cid(req)).select("name").lean();
  const buf = await invoicePdf(i, c?.name ?? ""); res.setHeader("Content-Type", "application/pdf"); res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Disposition", `attachment; filename="${invoiceFilename(i.number)}"`); res.send(buf);
});
