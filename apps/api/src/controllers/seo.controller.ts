import { z } from "zod";
import { AUDIT_STATUSES, SEVERITIES, STAFF_ROLES } from "@webtivora/shared";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { audit as auditLog } from "../utils/audit";
import { escRe, meta, ok, paging, toDate } from "../utils/http";
import { Client } from "../models/Client";
import { Project } from "../models/Project";
import { SEOAudit } from "../models/SEOAudit";
import { SEOIssue } from "../models/SEOIssue";
import { User } from "../models/User";
import { bySeverityThenDate, summarize } from "../services/seo";
import { buildAuditPdf, slug } from "../services/seoReport";
import { clientUserIds, notify } from "../services/notify";

const findAudit = async (id: unknown) => { const a = await SEOAudit.findOne({ _id: id, deletedAt: null }); if (!a) throw ApiError.notFound("Audit not found"); return a; };
const checkProject = async (project: unknown, client: unknown) => { if (project && !(await Project.exists({ _id: project, client: client as never, deletedAt: null }))) throw ApiError.badRequest("That project does not belong to this client"); };
const checkAssignee = async (id: unknown) => { if (id && !(await User.exists({ _id: id, status: "active", role: { $in: STAFF_ROLES } }))) throw ApiError.badRequest("Assignee must be an active staff member"); };

export const list = asyncHandler(async (req, res) => {
  const p = paging(req); const f: Record<string, unknown> = { deletedAt: null };
  if (req.query.status) f.status = z.enum(AUDIT_STATUSES).parse(req.query.status);
  if (req.query.client) f.client = z.string().regex(/^[a-f0-9]{24}$/).parse(req.query.client);
  if (typeof req.query.q === "string" && req.query.q.trim()) f.title = new RegExp(escRe(req.query.q.trim().slice(0, 100)), "i");
  const [rows, total] = await Promise.all([SEOAudit.find(f).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate("client", "name").lean(), SEOAudit.countDocuments(f)]);
  const issues = await SEOIssue.find({ audit: { $in: rows.map((r) => r._id) } }).select("audit severity status").lean();
  res.json(ok(rows.map((r) => ({ ...r, summary_counts: summarize(issues.filter((i) => String(i.audit) === String(r._id)) as never) })), meta(p, total)));
});
export const detail = asyncHandler(async (req, res) => {
  const a = await SEOAudit.findOne({ _id: req.params.id, deletedAt: null }).populate("client", "name").populate("project", "name").lean();
  if (!a) throw ApiError.notFound("Audit not found");
  const issues = (await SEOIssue.find({ audit: a._id }).populate("assignedTo", "name").lean()).sort(bySeverityThenDate as never);
  res.json(ok({ audit: a, issues, summary: summarize(issues as never), visibleCount: issues.filter((i) => i.clientVisible).length }));
});
export const create = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!(await Client.exists({ _id: b.client, deletedAt: null, status: "active" }))) throw ApiError.badRequest("Client not found or not active");
  await checkProject(b.project, b.client);
  const a = await SEOAudit.create({ ...b, auditDate: toDate(b.auditDate) ?? new Date(), createdBy: req.auth!.user._id });
  await auditLog(req, "seo_audit.created", { target: a.id, targetType: "SEOAudit" });
  res.status(201).json(ok(a));
});
export const update = asyncHandler(async (req, res) => {
  const a = await findAudit(req.params.id); const b = { ...req.body };
  if (b.project) await checkProject(b.project, a.client); if (b.project === null) b.project = undefined; if (b.auditDate) b.auditDate = new Date(b.auditDate);
  a.set(b); await a.save(); res.json(ok(a));
});
export const publish = asyncHandler(async (req, res) => {
  const a = await findAudit(req.params.id);
  const [total, visible] = await Promise.all([SEOIssue.countDocuments({ audit: a._id }), SEOIssue.countDocuments({ audit: a._id, clientVisible: true })]);
  if (a.status === "published") return res.json(ok({ audit: a, total, visible, alreadyPublished: true })); // idempotent: no second notification
  a.status = "published"; a.publishedAt = new Date(); await a.save();
  await notify(await clientUserIds(a.client), { type: "seo_audit_published", title: `New SEO report: ${a.title}`, link: `/dashboard/reports/${a.id}` });
  await auditLog(req, "seo_audit.published", { target: a.id, targetType: "SEOAudit", meta: { total, visible } });
  res.json(ok({ audit: a, total, visible, alreadyPublished: false }));
});
export const unpublish = asyncHandler(async (req, res) => {
  const a = await findAudit(req.params.id); a.status = "draft"; await a.save();
  await auditLog(req, "seo_audit.unpublished", { target: a.id, targetType: "SEOAudit" }); res.json(ok(a));
});
export const remove = asyncHandler(async (req, res) => { const a = await findAudit(req.params.id); a.deletedAt = new Date(); await a.save(); await auditLog(req, "seo_audit.deleted", { target: a.id, targetType: "SEOAudit" }); res.json(ok({ deleted: true })); });

// ----- findings -----
export const addIssue = asyncHandler(async (req, res) => {
  const a = await findAudit(req.params.id); const b = req.body; await checkAssignee(b.assignedTo);
  const i = await SEOIssue.create({ ...b, audit: a._id, resolvedAt: ["fixed", "verified"].includes(b.status) ? new Date() : undefined });
  if (i.assignedTo) await notify([i.assignedTo], { type: "issue_assigned", title: `SEO finding assigned: ${i.title}`, link: `/admin/seo/${a.id}` }, req.auth!.user._id);
  res.status(201).json(ok(i));
});
export const updateIssue = asyncHandler(async (req, res) => {
  const a = await findAudit(req.params.id); const i = await SEOIssue.findOne({ _id: req.params.iid, audit: a._id }); if (!i) throw ApiError.notFound("Finding not found");
  const b = { ...req.body }; const prevAssignee = String(i.assignedTo ?? ""), wasDone = ["fixed", "verified"].includes(i.status);
  if (b.assignedTo) await checkAssignee(b.assignedTo); if (b.assignedTo === null) b.assignedTo = undefined;
  i.set(b); if (b.status) { const done = ["fixed", "verified"].includes(b.status); if (done && !wasDone) i.resolvedAt = new Date(); if (!done) i.resolvedAt = undefined; }
  await i.save();
  if (i.assignedTo && String(i.assignedTo) !== prevAssignee) await notify([i.assignedTo], { type: "issue_assigned", title: `SEO finding assigned: ${i.title}`, link: `/admin/seo/${a.id}` }, req.auth!.user._id);
  res.json(ok(i));
});
export const removeIssue = asyncHandler(async (req, res) => { const a = await findAudit(req.params.id); const r = await SEOIssue.deleteOne({ _id: req.params.iid, audit: a._id }); if (!r.deletedCount) throw ApiError.notFound("Finding not found"); res.json(ok({ deleted: true })); });
export const setVisibility = asyncHandler(async (req, res) => {
  const a = await findAudit(req.params.id); const { visible, ids } = req.body as { visible: boolean; ids?: string[] };
  const r = await SEOIssue.updateMany({ audit: a._id, clientVisible: { $ne: visible }, ...(ids ? { _id: { $in: ids } } : {}) }, { clientVisible: visible }); // scoped to THIS audit even when ids are supplied
  res.json(ok({ updated: r.modifiedCount }));
});

// ----- PDF -----
export const pdf = asyncHandler(async (req, res) => {
  const a = await SEOAudit.findOne({ _id: req.params.id, deletedAt: null }).populate("client", "name").lean(); if (!a) throw ApiError.notFound("Audit not found");
  const audience = req.query.audience === "client" ? "client" : "staff";
  const all = await SEOIssue.find({ audit: a._id }).populate("assignedTo", "name").lean();
  const buf = await buildAuditPdf({ audit: a as never, clientName: (a.client as unknown as { name: string }).name, issues: (audience === "client" ? all.filter((i) => i.clientVisible) : all) as never, audience });
  await auditLog(req, "seo_audit.pdf_downloaded", { target: String(a._id), targetType: "SEOAudit", meta: { audience } });
  res.setHeader("Content-Type", "application/pdf"); res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Disposition", `attachment; filename="webtivora-seo-audit-${slug(a.title)}-${new Date(a.auditDate ?? Date.now()).toISOString().slice(0, 10)}.pdf"`); res.send(buf);
});
