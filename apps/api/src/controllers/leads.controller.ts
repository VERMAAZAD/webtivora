import type { Request } from "express";
import { z } from "zod";
import { LEAD_STATUSES, STAFF_ROLES, LEAD_SOURCES, COUNTRIES, SERVICE_SLUGS, CHANNELS, PRIORITIES, objectIdSchema, normalizeUrl, type LeadSubmission } from "@webtivora/shared";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { audit } from "../utils/audit";
import { cell } from "../utils/csv";
import { Lead } from "../models/Lead";
import { LeadActivity } from "../models/LeadActivity";
import { User } from "../models/User";
import { Setting } from "../models/Setting";
import { createLead, sendLeadEmails, newReference } from "../services/lead.service";
import { DEFAULT_RULES, getRules, priorityFor, scoreLead } from "../services/scoring";

const ok = <T,>(data: T, meta?: object) => ({ success: true as const, data, ...(meta ? { meta } : {}) });
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---------- public ----------
export const submitPublic = asyncHandler(async (req, res) => {
  const body = req.body as LeadSubmission;
  if (body.hp) return res.status(201).json(ok({ reference: newReference() })); // honeypot: pretend success, store nothing
  const { lead, resubmission } = await createLead(body);
  if (!resubmission) await sendLeadEmails(lead);
  res.status(201).json(ok({ reference: lead.reference }));
});

// ---------- filters ----------
const csv = (v: unknown) => (typeof v === "string" && v ? v.split(",") : undefined);
const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.string().optional().transform(csv).pipe(z.array(z.enum(LEAD_STATUSES)).optional()),
  source: z.enum(LEAD_SOURCES).optional(), channel: z.enum(CHANNELS).optional(), country: z.enum(COUNTRIES).optional(),
  service: z.enum(SERVICE_SLUGS).optional(), priority: z.enum(PRIORITIES).optional(),
  assignedTo: z.union([objectIdSchema, z.literal("unassigned")]).optional(),
  from: z.coerce.date().optional(), to: z.coerce.date().optional(), followUp: z.literal("due").optional(),
  sort: z.enum(["createdAt", "updatedAt", "score.total", "followUpAt", "fullName", "status"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(25),
});
function buildFilter(q: z.infer<typeof listQuery>) {
  const f: Record<string, unknown> = { deletedAt: null };
  if (q.q) { const r = new RegExp(esc(q.q), "i"); f.$or = [{ fullName: r }, { email: r }, { company: r }, { website: r }, { reference: r }]; }
  if (q.status?.length) f.status = { $in: q.status };
  for (const k of ["source", "channel", "country", "service", "priority"] as const) if (q[k]) f[k] = q[k];
  if (q.assignedTo) f.assignedTo = q.assignedTo === "unassigned" ? null : q.assignedTo;
  if (q.from || q.to) f.createdAt = { ...(q.from && { $gte: q.from }), ...(q.to && { $lte: q.to }) };
  if (q.followUp) { f.followUpAt = { $lte: new Date() }; f.status = { $nin: ["won", "lost"] }; }
  return f;
}
const parse = (req: Request) => { const r = listQuery.safeParse(req.query); if (!r.success) throw r.error; return r.data; };

export const list = asyncHandler(async (req, res) => {
  const q = parse(req), f = buildFilter(q);
  const [items, total] = await Promise.all([
    Lead.find(f).sort({ [q.sort]: q.order === "asc" ? 1 : -1, _id: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate("assignedTo", "name").lean(),
    Lead.countDocuments(f),
  ]);
  res.json(ok(items, { page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) }));
});

export const board = asyncHandler(async (_req, res) => {
  const cols = await Promise.all(LEAD_STATUSES.map(async (status) => {
    const f = { deletedAt: null, status };
    const [items, count] = await Promise.all([Lead.find(f).sort({ updatedAt: -1 }).limit(50).select("reference fullName company service priority score.total assignedTo followUpAt estimatedValue updatedAt").populate("assignedTo", "name").lean(), Lead.countDocuments(f)]);
    return { status, count, items };
  }));
  res.json(ok(cols));
});

export const detail = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, deletedAt: null }).populate("assignedTo", "name email").lean();
  if (!lead) throw ApiError.notFound("Lead not found");
  const dupFilter: Record<string, unknown>[] = [{ email: lead.email }];
  if (lead.website) dupFilter.push({ website: lead.website });
  const [activities, duplicates] = await Promise.all([
    LeadActivity.find({ lead: lead._id }).sort({ createdAt: -1 }).limit(200).populate("actor", "name").lean(),
    Lead.find({ _id: { $ne: lead._id }, deletedAt: null, $or: dupFilter }).select("reference fullName status createdAt").limit(10).lean(),
  ]);
  res.json(ok({ lead, activities, duplicates }));
});

// ---------- writes ----------
const TRACKED = ["fullName", "company", "industry", "service", "country", "website"] as const;
export const create = asyncHandler(async (req, res) => {
  const { lead } = await createLead({ ...req.body, source: "manual" }, { actorId: req.auth!.user.id });
  await audit(req, "lead.created", { target: lead.id, targetType: "Lead" });
  res.status(201).json(ok(lead));
});

export const update = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, deletedAt: null });
  if (!lead) throw ApiError.notFound("Lead not found");
  const b = req.body as Record<string, any>, actor = req.auth!.user.id, now = new Date();
  const acts: { type: string; body?: string; meta: object }[] = [];

  if (b.assignedTo !== undefined && String(lead.assignedTo ?? "") !== String(b.assignedTo ?? "")) {
    let name = "Unassigned";
    if (b.assignedTo) {
      const u = await User.findOne({ _id: b.assignedTo, status: "active", role: { $in: STAFF_ROLES } });
      if (!u) throw ApiError.badRequest("Assignee must be an active staff member");
      name = u.name;
    }
    acts.push({ type: "assignment", body: `Assigned to ${name}`, meta: { from: lead.assignedTo, to: b.assignedTo } });
    lead.assignedTo = b.assignedTo;
  }
  if (b.status && b.status !== lead.status) {
    acts.push({ type: "status_change", meta: { from: lead.status, to: b.status } });
    if (lead.status === "new" && !lead.firstResponseAt) lead.firstResponseAt = now; // response time = first move out of "new"
    lead.status = b.status;
  }
  if (b.priority && b.priority !== lead.priority) { acts.push({ type: "field_update", meta: { field: "priority", from: lead.priority, to: b.priority } }); lead.priority = b.priority; }
  if (b.followUpAt !== undefined) {
    const next = b.followUpAt ? new Date(b.followUpAt) : undefined;
    if (String(next?.getTime()) !== String(lead.followUpAt?.getTime())) { acts.push({ type: "follow_up", meta: { from: lead.followUpAt, to: next ?? null } }); lead.followUpAt = next; }
  }
  if (b.estimatedValue !== undefined) {
    acts.push({ type: "field_update", meta: { field: "estimatedValue", from: lead.estimatedValue?.amount ?? null, to: b.estimatedValue?.amount ?? null, currency: b.estimatedValue?.currency } });
    lead.set("estimatedValue", b.estimatedValue ?? undefined);
  }
  let rescore = false;
  for (const k of TRACKED) {
    if (b[k] === undefined) continue;
    const next = k === "website" ? (b.website ? normalizeUrl(b.website) ?? undefined : undefined) : (b[k] || undefined);
    if (next !== lead.get(k)) { acts.push({ type: "field_update", meta: { field: k, from: lead.get(k) ?? null, to: next ?? null } }); lead.set(k, next); rescore = true; }
  }
  if (!acts.length) return res.json(ok(lead));
  if (rescore) lead.score = scoreLead(lead.toObject() as never, await getRules()) as never;
  lead.lastActivityAt = now;
  await lead.save();
  await LeadActivity.insertMany(acts.map((a) => ({ ...a, lead: lead._id, actor })));
  res.json(ok(lead));
});

export const addNote = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, deletedAt: null }).select("_id");
  if (!lead) throw ApiError.notFound("Lead not found");
  const a = await LeadActivity.create({ lead: lead._id, type: "note", actor: req.auth!.user._id, body: req.body.body });
  await Lead.updateOne({ _id: lead._id }, { lastActivityAt: new Date() });
  res.status(201).json(ok(a));
});

export const bulkStatus = asyncHandler(async (req, res) => {
  const { ids, status } = req.body as { ids: string[]; status: (typeof LEAD_STATUSES)[number] };
  const before = await Lead.find({ _id: { $in: ids }, deletedAt: null, status: { $ne: status } }).select("status");
  if (before.length) {
    const target = before.map((l) => l._id);
    await Lead.updateMany({ _id: { $in: target } }, { status, lastActivityAt: new Date() });
    if (status !== "new") await Lead.updateMany({ _id: { $in: target }, status, firstResponseAt: null }, { firstResponseAt: new Date() });
    await LeadActivity.insertMany(before.map((l) => ({ lead: l._id, type: "status_change", actor: req.auth!.user._id, meta: { from: l.status, to: status, bulk: true } })));
  }
  await audit(req, "lead.bulk_status", { meta: { count: before.length, status } });
  res.json(ok({ updated: before.length }));
});

export const remove = asyncHandler(async (req, res) => {
  const r = await Lead.updateOne({ _id: req.params.id, deletedAt: null }, { deletedAt: new Date() });
  if (!r.matchedCount) throw ApiError.notFound("Lead not found");
  await audit(req, "lead.deleted", { target: String(req.params.id), targetType: "Lead" });
  res.json(ok({ deleted: true }));
});

export const assignees = asyncHandler(async (_req, res) => {
  const u = await User.find({ role: { $in: STAFF_ROLES }, status: "active" }).select("name role").sort({ name: 1 }).lean();
  res.json(ok(u.map((x) => ({ id: String(x._id), name: x.name, role: x.role }))));
});

// ---------- export ----------
export const exportCsv = asyncHandler(async (req, res) => {
  const rows = await Lead.find(buildFilter(parse(req))).sort({ createdAt: -1 }).limit(5000).populate("assignedTo", "name").lean();
  const head = ["Reference", "Created", "Status", "Priority", "Name", "Email", "Website", "Company", "Country", "Industry", "Service", "Source", "Channel", "UTM source", "UTM medium", "UTM campaign", "Score", "Est. value", "Currency", "Assigned to", "Follow-up"];
  const lines = rows.map((l: any) => [l.reference, l.createdAt, l.status, l.priority, l.fullName, l.email, l.website, l.company, l.country, l.industry, l.service, l.source, l.channel, l.tracking?.utmSource, l.tracking?.utmMedium, l.tracking?.utmCampaign, l.score?.total, l.estimatedValue?.amount, l.estimatedValue?.currency, l.assignedTo?.name, l.followUpAt].map(cell).join(","));
  await audit(req, "lead.exported", { meta: { count: rows.length } });
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="webtivora-leads-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send("\uFEFF" + [head.map(cell).join(","), ...lines].join("\r\n"));
});

// ---------- scoring rules ----------
export const getScoringRules = asyncHandler(async (_req, res) => res.json(ok(await getRules())));
export const putScoringRules = asyncHandler(async (req, res) => {
  const known = new Set(DEFAULT_RULES.map((r) => r.key));
  const rules = req.body.rules as { key: string; points: number; enabled: boolean }[];
  if (rules.some((r) => !known.has(r.key))) throw ApiError.badRequest("Unknown scoring rule");
  await Setting.findOneAndUpdate({ key: "lead_scoring" }, { value: rules, updatedBy: req.auth!.user._id }, { upsert: true });
  await audit(req, "settings.lead_scoring_updated", { meta: { rules } });
  res.json(ok(await getRules()));
});
