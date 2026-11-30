import { z } from "zod";
import { ISSUE_STATUSES, SEVERITIES } from "@webtivora/shared";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { ok } from "../utils/http";
import { SEOAudit } from "../models/SEOAudit";
import { SEOIssue } from "../models/SEOIssue";
import { bySeverityThenDate, summarize } from "../services/seo";
import { buildAuditPdf, slug } from "../services/seoReport";

// Clients only ever see PUBLISHED audits of THEIR company, and only findings flagged clientVisible. Company comes from the session.
const cid = (req: { clientId?: unknown }) => req.clientId as never;
const ownAudit = async (req: any, id: unknown) => { const a = await SEOAudit.findOne({ _id: id, client: cid(req), status: "published", deletedAt: null }).populate("client", "name").lean(); if (!a) throw ApiError.notFound("Report not found"); return a; };
const PUBLIC_ISSUE = "title description category severity affectedUrl evidence recommendation status priority resolvedAt createdAt"; // no assignee, no visibility flag

export const listAudits = asyncHandler(async (req, res) => {
  const rows = await SEOAudit.find({ client: cid(req), status: "published", deletedAt: null }).sort({ publishedAt: -1 }).select("title summary auditDate publishedAt").lean();
  const issues = await SEOIssue.find({ audit: { $in: rows.map((r) => r._id) }, clientVisible: true }).select("audit severity status").lean();
  res.json(ok(rows.map((r) => ({ ...r, summary_counts: summarize(issues.filter((i) => String(i.audit) === String(r._id)) as never) }))));
});
export const getAudit = asyncHandler(async (req, res) => {
  const a = await ownAudit(req, req.params.id);
  const f: Record<string, unknown> = { audit: a._id, clientVisible: true };
  const sev = req.query.severity ? z.enum(SEVERITIES).parse(req.query.severity) : null, st = req.query.status ? z.enum(ISSUE_STATUSES).parse(req.query.status) : null;
  const all = await SEOIssue.find(f).select(PUBLIC_ISSUE).lean();
  const shown = all.filter((i) => (!sev || i.severity === sev) && (!st || i.status === st)).sort(bySeverityThenDate as never);
  res.json(ok({ audit: { _id: a._id, title: a.title, summary: a.summary, auditDate: a.auditDate, publishedAt: a.publishedAt }, issues: shown, summary: summarize(all as never) }));
});
export const pdf = asyncHandler(async (req, res) => {
  const a = await ownAudit(req, req.params.id);
  const issues = await SEOIssue.find({ audit: a._id, clientVisible: true }).select(PUBLIC_ISSUE).lean();
  const buf = await buildAuditPdf({ audit: a as never, clientName: (a.client as unknown as { name: string }).name, issues: issues as never, audience: "client" });
  res.setHeader("Content-Type", "application/pdf"); res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Disposition", `attachment; filename="webtivora-seo-report-${slug(a.title)}-${new Date(a.auditDate ?? Date.now()).toISOString().slice(0, 10)}.pdf"`); res.send(buf);
});
