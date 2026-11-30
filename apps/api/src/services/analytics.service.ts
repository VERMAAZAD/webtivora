import { LEAD_STATUSES, type LeadStatus } from "@webtivora/shared";
import { Lead } from "../models/Lead";
import { ApiError } from "../utils/ApiError";

const DAY = 86_400_000;
export type RangeKey = "today" | "7d" | "30d" | "90d" | "year" | "custom";
export type Granularity = "day" | "week" | "month";

// All date logic is UTC. Custom ranges are whole UTC days, inclusive of both ends.
const startOfDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
export function resolveRange(key: RangeKey, from?: string, to?: string, now = new Date()) {
  const today = startOfDay(now);
  let start: number, end: number = now.getTime();
  switch (key) {
    case "today": start = today; break;
    case "7d": start = today - 6 * DAY; break;
    case "30d": start = today - 29 * DAY; break;
    case "90d": start = today - 89 * DAY; break;
    case "year": start = Date.UTC(now.getUTCFullYear(), 0, 1); break;
    case "custom": {
      const f = from ? Date.parse(from) : NaN, t = to ? Date.parse(to) : NaN;
      if (Number.isNaN(f) || Number.isNaN(t)) throw new ApiError(422, "VALIDATION_ERROR", "Custom range needs valid from and to dates");
      if (f > t) throw new ApiError(422, "VALIDATION_ERROR", "Start date must be on or before the end date");
      if (t - f > 731 * DAY) throw new ApiError(422, "VALIDATION_ERROR", "Custom range cannot exceed 2 years");
      start = startOfDay(new Date(f)); end = startOfDay(new Date(t)) + DAY - 1; break;
    }
  }
  const len = end - start + 1;
  return { from: new Date(start), to: new Date(end), prevFrom: new Date(start - len), prevTo: new Date(start - 1) };
}
export const autoGranularity = (from: Date, to: Date): Granularity => { const d = (+to - +from) / DAY; return d <= 31 ? "day" : d <= 120 ? "week" : "month"; };

const trunc = (t: number, g: Granularity) => {
  const d = new Date(t);
  if (g === "month") return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  const day = startOfDay(d);
  return g === "week" ? day - ((d.getUTCDay() + 6) % 7) * DAY : day; // Monday start
};
const next = (t: number, g: Granularity) => { if (g === "day") return t + DAY; if (g === "week") return t + 7 * DAY; const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); };

const RANK: Record<string, number> = { new: 0, contacted: 1, qualified: 2, proposal_sent: 3, negotiation: 4, won: 5 };
const QUALIFIED = ["qualified", "proposal_sent", "negotiation", "won"]; // reached qualification and not lost/nurtured
const base = (from: Date, to: Date) => ({ deletedAt: null, createdAt: { $gte: from, $lte: to } });

export async function kpis(from: Date, to: Date) {
  const m = base(from, to);
  const [[k], money] = await Promise.all([
    Lead.aggregate([{ $match: m }, { $group: {
      _id: null, total: { $sum: 1 },
      new: { $sum: { $cond: [{ $eq: ["$status", "new"] }, 1, 0] } },
      qualified: { $sum: { $cond: [{ $in: ["$status", QUALIFIED] }, 1, 0] } },
      won: { $sum: { $cond: [{ $eq: ["$status", "won"] }, 1, 0] } },
      lost: { $sum: { $cond: [{ $eq: ["$status", "lost"] }, 1, 0] } },
      respMs: { $sum: { $cond: [{ $eq: [{ $type: "$firstResponseAt" }, "date"] }, { $subtract: ["$firstResponseAt", "$createdAt"] }, 0] } },
      responded: { $sum: { $cond: [{ $eq: [{ $type: "$firstResponseAt" }, "date"] }, 1, 0] } },
    } }]),
    // Money is grouped PER CURRENCY and never summed across currencies.
    Lead.aggregate([{ $match: { ...m, "estimatedValue.currency": { $exists: true } } }, { $group: {
      _id: { currency: "$estimatedValue.currency", bucket: { $switch: { branches: [{ case: { $eq: ["$status", "won"] }, then: "won" }, { case: { $eq: ["$status", "lost"] }, then: "lost" }], default: "open" } } },
      sum: { $sum: "$estimatedValue.amount" }, count: { $sum: 1 },
    } }]),
  ]);
  const total = k?.total ?? 0, won = k?.won ?? 0, responded = k?.responded ?? 0;
  const cur = new Map<string, { currency: string; openPipeline: number; won: number; wonCount: number; avgWon: number | null }>();
  for (const r of money) {
    const c = cur.get(r._id.currency) ?? { currency: r._id.currency, openPipeline: 0, won: 0, wonCount: 0, avgWon: null };
    if (r._id.bucket === "open") c.openPipeline = r.sum; if (r._id.bucket === "won") { c.won = r.sum; c.wonCount = r.count; c.avgWon = r.count ? r.sum / r.count : null; }
    cur.set(r._id.currency, c);
  }
  return {
    total, new: k?.new ?? 0, qualified: k?.qualified ?? 0, won, lost: k?.lost ?? 0,
    conversionRate: total ? (won / total) * 100 : null, // leads created in the period that are now Won
    avgResponseHours: responded ? k.respMs / responded / 3_600_000 : null, respondedCount: responded,
    valueByCurrency: [...cur.values()].sort((a, b) => a.currency.localeCompare(b.currency)),
  };
}

async function breakdown(from: Date, to: Date, field: string, missing = "Unknown") {
  const rows = await Lead.aggregate([{ $match: base(from, to) }, { $group: { _id: { $ifNull: [`$${field}`, missing] }, count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }]);
  return rows.map((r) => ({ key: String(r._id), count: r.count as number }));
}
const ENQUIRY: Record<string, string> = { free_seo_audit: "Audit requests", contact: "Contact enquiries", consultation: "Consultation requests", service_page: "Service enquiries", pricing: "Service enquiries", homepage: "Service enquiries", manual: "Added by staff" };

export async function trend(from: Date, to: Date, g: Granularity) {
  const rows = await Lead.aggregate([{ $match: base(from, to) }, { $group: { _id: { $dateTrunc: { date: "$createdAt", unit: g, timezone: "UTC", startOfWeek: "monday" } }, count: { $sum: 1 } } }]);
  const byTime = new Map(rows.map((r) => [(r._id as Date).getTime(), r.count as number]));
  const out: { date: string; count: number }[] = [];
  for (let t = trunc(+from, g); t <= +to; t = next(t, g)) out.push({ date: new Date(t).toISOString().slice(0, 10), count: byTime.get(t) ?? 0 }); // gaps filled with zeros
  return out;
}

export async function dashboard(o: { range: RangeKey; from?: string; to?: string; granularity?: Granularity | "auto"; compare: boolean }) {
  const r = resolveRange(o.range, o.from, o.to);
  const g = !o.granularity || o.granularity === "auto" ? autoGranularity(r.from, r.to) : o.granularity;
  const [current, previous, tr, statuses, channels, countries, services, sources] = await Promise.all([
    kpis(r.from, r.to), o.compare ? kpis(r.prevFrom, r.prevTo) : Promise.resolve(null), trend(r.from, r.to, g),
    breakdown(r.from, r.to, "status"), breakdown(r.from, r.to, "channel", "direct"), breakdown(r.from, r.to, "country"),
    breakdown(r.from, r.to, "service"), breakdown(r.from, r.to, "source"),
  ]);
  const at = (s: string) => statuses.find((x) => x.key === s)?.count ?? 0;
  const stage = (name: LeadStatus, label: string) => ({ stage: label, count: statuses.filter((x) => (RANK[x.key] ?? -1) >= RANK[name]).reduce((n, x) => n + x.count, 0) });
  const enq = new Map<string, number>();
  for (const s of sources) enq.set(ENQUIRY[s.key] ?? s.key, (enq.get(ENQUIRY[s.key] ?? s.key) ?? 0) + s.count);
  return {
    range: { key: o.range, from: r.from, to: r.to, prevFrom: o.compare ? r.prevFrom : null, prevTo: o.compare ? r.prevTo : null, granularity: g, timezone: "UTC" },
    kpis: { current, previous },
    trend: tr,
    // "Currently at or beyond this stage". Lost and Nurture are excluded from progress and listed separately.
    funnel: { stages: [stage("new", "New"), stage("contacted", "Contacted"), stage("qualified", "Qualified"), stage("proposal_sent", "Proposal Sent"), stage("won", "Won")], lost: at("lost"), nurture: at("nurture") },
    channels, countries, services,
    enquiries: [...enq.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count),
    statuses: LEAD_STATUSES.map((s) => ({ key: s, count: at(s) })),
  };
}
