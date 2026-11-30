import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler";
import { resolveRange, autoGranularity, type RangeKey } from "../services/analytics.service";
import { Invoice } from "../models/Invoice";
import { Payment } from "../models/Payment";
import { Project } from "../models/Project";
import { Client } from "../models/Client";
import { effectiveStatus } from "../services/finance";

const DAY = 86_400_000;
const q = z.object({ range: z.enum(["today", "7d", "30d", "90d", "year", "custom"]).default("30d"), from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() });
const monthKey = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01`;

/** Finance and operations analytics. Money is grouped PER CURRENCY and never converted or summed across currencies. All dates UTC. */
export const business = asyncHandler(async (req, res) => {
  const o = q.parse(req.query); const r = resolveRange(o.range as RangeKey, o.from, o.to); const now = new Date();
  const inRange = { $gte: r.from, $lte: r.to };
  const [invoices, payments, openInvoices, projects, activeClients] = await Promise.all([
    Invoice.find({ state: "issued", deletedAt: null, issueDate: inRange }).select("client currency issueDate dueDate totalMinor paidMinor state").populate("client", "name").lean(),
    Payment.find({ status: "completed", paymentDate: inRange }).select("currency amountMinor paymentDate").lean(),
    Invoice.find({ state: "issued", deletedAt: null }).select("currency dueDate totalMinor paidMinor state").lean(), // snapshot: all unpaid issued invoices, any date
    Project.find({ deletedAt: null }).select("status dueDate").lean(), Client.countDocuments({ status: "active", deletedAt: null }),
  ]);
  const cur = new Set<string>([...invoices.map((i) => i.currency), ...payments.map((p) => p.currency), ...openInvoices.map((i) => i.currency)]);
  const months: string[] = []; for (let t = Date.UTC(r.from.getUTCFullYear(), r.from.getUTCMonth(), 1); t <= +r.to; ) { const d = new Date(t); months.push(monthKey(d)); t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); }
  const byCurrency = [...cur].sort().map((c) => {
    const inv = invoices.filter((i) => i.currency === c), pay = payments.filter((p) => p.currency === c), open = openInvoices.filter((i) => i.currency === c && i.totalMinor > i.paidMinor);
    const series = months.map((m) => ({ date: m, invoiced: inv.filter((i) => monthKey(i.issueDate!) === m).reduce((n, i) => n + i.totalMinor, 0), collected: pay.filter((p) => monthKey(p.paymentDate) === m).reduce((n, p) => n + p.amountMinor, 0) }));
    const byClient = new Map<string, { name: string; invoiced: number }>(); for (const i of inv) { const k = String((i.client as any)._id); byClient.set(k, { name: (i.client as any).name, invoiced: (byClient.get(k)?.invoiced ?? 0) + i.totalMinor }); }
    return { currency: c, invoiced: inv.reduce((n, i) => n + i.totalMinor, 0), collected: pay.reduce((n, p) => n + p.amountMinor, 0),
      outstanding: open.reduce((n, i) => n + (i.totalMinor - i.paidMinor), 0), overdue: open.filter((i) => effectiveStatus(i as never, now) === "overdue").reduce((n, i) => n + (i.totalMinor - i.paidMinor), 0),
      series, topClients: [...byClient.values()].sort((a, b) => b.invoiced - a.invoiced).slice(0, 10) };
  });
  const dist: Record<string, number> = { sent: 0, partially_paid: 0, paid: 0, overdue: 0 }; for (const i of invoices) dist[effectiveStatus(i as never, now)]++;
  const live = projects.filter((p) => !["completed", "cancelled"].includes(p.status as string));
  res.json({ success: true, data: {
    range: { key: o.range, from: r.from, to: r.to, granularity: autoGranularity(r.from, r.to), timezone: "UTC" }, currencies: byCurrency, invoiceStatus: Object.entries(dist).map(([key, count]) => ({ key, count })),
    clients: { active: activeClients },
    projects: { active: projects.filter((p) => ["planning", "in_progress", "review"].includes(p.status as string)).length, pending: projects.filter((p) => p.status === "pending").length, onHold: projects.filter((p) => p.status === "on_hold").length, completed: projects.filter((p) => p.status === "completed").length, delayed: live.filter((p) => p.dueDate && +p.dueDate + DAY <= +now).length },
  } });
});
