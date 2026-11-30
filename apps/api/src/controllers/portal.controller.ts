import { z } from "zod";
import { TASK_STATUSES } from "@webtivora/shared";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { audit } from "../utils/audit";
import { meta, ok, paging } from "../utils/http";
import { Project } from "../models/Project";
import { Milestone } from "../models/Milestone";
import { ProjectUpdate } from "../models/ProjectUpdate";
import { Task } from "../models/Task";
import { Conversation } from "../models/Conversation";
import { Message } from "../models/Message";
import { SupportTicket } from "../models/SupportTicket";
import { SEOAudit } from "../models/SEOAudit";
import { SEOIssue } from "../models/SEOIssue";
import { Invoice } from "../models/Invoice";
import { effectiveStatus } from "../services/finance";
import { notify, staffRecipients } from "../services/notify";
import { progressMap } from "../services/projects";
import { newTicketReference } from "../services/tickets";
import { toAuthUser } from "../services/auth.service";

// NOTE: every query below is scoped with req.clientId (from the session). Client ids are never read from params, query or body.
const cid = (req: { clientId?: unknown }) => req.clientId as never;
const PUBLIC_PROJECT = "name description scope status startDate dueDate services createdAt"; // no team, no createdBy, no internal fields
const ownProject = async (req: any, id: unknown) => { const p = await Project.findOne({ _id: id, client: cid(req), deletedAt: null }).select(PUBLIC_PROJECT).lean(); if (!p) throw ApiError.notFound("Project not found"); return p; };
const liveProjectIds = async (req: any) => (await Project.find({ client: cid(req), deletedAt: null }).select("_id").lean()).map((p) => p._id);

export const overview = asyncHandler(async (req, res) => {
  const projects = await Project.find({ client: cid(req), deletedAt: null }).select("status").lean();
  const ids = projects.map((p) => p._id);
  const active = projects.filter((p) => ["planning", "in_progress", "review"].includes(p.status as string));
  const prog = await progressMap(ids, { visibleTasksOnly: true, statuses: Object.fromEntries(projects.map((p) => [String(p._id), p.status as string])) });
  const convIds = (await Conversation.find({ client: cid(req) }).select("_id").lean()).map((c) => c._id);
  const reports = await SEOAudit.find({ client: cid(req), status: "published", deletedAt: null }).sort({ publishedAt: -1 }).select("title publishedAt").lean();
  const openSeoIssues = await SEOIssue.countDocuments({ audit: { $in: reports.map((r) => r._id) }, clientVisible: true, status: { $in: ["open", "in_progress"] } });
  const invs = await Invoice.find({ client: cid(req), state: "issued", deletedAt: null }).select("currency totalMinor paidMinor dueDate state").lean();
  const outstandingByCur: Record<string, number> = {}; let overdueInvoices = 0;
  for (const i of invs) { if (i.paidMinor < i.totalMinor) outstandingByCur[i.currency] = (outstandingByCur[i.currency] ?? 0) + i.totalMinor - i.paidMinor; if (effectiveStatus(i as never) === "overdue") overdueInvoices++; }
  const [pending, done, openTickets, unread, updates] = await Promise.all([
    Task.countDocuments({ project: { $in: ids }, clientVisible: true, status: { $ne: "done" } }), Task.countDocuments({ project: { $in: ids }, clientVisible: true, status: "done" }),
    SupportTicket.countDocuments({ client: cid(req), status: { $nin: ["resolved", "closed"] } }),
    Message.countDocuments({ conversation: { $in: convIds }, senderRole: "staff", readAt: null }),
    ProjectUpdate.find({ project: { $in: ids }, clientVisible: true }).sort({ createdAt: -1 }).limit(5).select("body createdAt project").populate("project", "name").lean(),
  ]);
  const avg = active.length ? Math.round(active.reduce((n, p) => n + prog[String(p._id)], 0) / active.length) : 0;
  res.json(ok({ activeProjects: active.length, completedProjects: projects.filter((p) => (p.status as string) === "completed").length, averageCompletion: avg, pendingTasks: pending, completedTasks: done, openTickets, unreadMessages: unread, recentUpdates: updates, openSeoIssues, latestReports: reports.slice(0, 3), outstandingInvoices: Object.entries(outstandingByCur).map(([currency, amountMinor]) => ({ currency, amountMinor })), overdueInvoices }));
});

export const listProjects = asyncHandler(async (req, res) => {
  const rows = await Project.find({ client: cid(req), deletedAt: null }).sort({ createdAt: -1 }).select(PUBLIC_PROJECT).lean();
  const prog = await progressMap(rows.map((r) => r._id), { visibleTasksOnly: true, statuses: Object.fromEntries(rows.map((r) => [String(r._id), r.status])) });
  res.json(ok(rows.map((r) => ({ ...r, progress: prog[String(r._id)] }))));
});
export const getProject = asyncHandler(async (req, res) => {
  const p = await ownProject(req, req.params.id);
  const [milestones, tasks, updates, prog] = await Promise.all([
    Milestone.find({ project: p._id }).sort({ dueDate: 1, createdAt: 1 }).select("title description dueDate status").lean(),
    Task.find({ project: p._id, clientVisible: true }).sort({ dueDate: 1 }).select("title status dueDate priority").lean(),
    ProjectUpdate.find({ project: p._id, clientVisible: true }).sort({ createdAt: -1 }).limit(50).select("body createdAt").lean(),
    progressMap([p._id], { visibleTasksOnly: true, statuses: { [String(p._id)]: p.status } }),
  ]);
  res.json(ok({ project: { ...p, progress: prog[String(p._id)] }, milestones, tasks, updates }));
});
export const listTasks = asyncHandler(async (req, res) => {
  const f: Record<string, unknown> = { project: { $in: await liveProjectIds(req) }, clientVisible: true };
  if (req.query.status) f.status = z.enum(TASK_STATUSES).parse(req.query.status);
  if (req.query.project) { const pid = z.string().regex(/^[a-f0-9]{24}$/).parse(req.query.project); await ownProject(req, pid); f.project = pid; }
  res.json(ok(await Task.find(f).sort({ dueDate: 1, createdAt: -1 }).select("title status dueDate priority project").populate("project", "name").lean()));
});

// ----- messages -----
export const listConversations = asyncHandler(async (req, res) => {
  const convs = await Conversation.find({ client: cid(req) }).sort({ lastMessageAt: -1 }).populate("project", "name").lean();
  const unread = await Message.aggregate([{ $match: { conversation: { $in: convs.map((c) => c._id) }, senderRole: "staff", readAt: null } }, { $group: { _id: "$conversation", n: { $sum: 1 } } }]);
  res.json(ok(convs.map((c) => ({ ...c, unread: unread.find((u) => String(u._id) === String(c._id))?.n ?? 0 }))));
});
const ownConversation = async (req: any, id: unknown) => { const c = await Conversation.findOne({ _id: id, client: cid(req) }).lean(); if (!c) throw ApiError.notFound("Conversation not found"); return c; };
export const createConversation = asyncHandler(async (req, res) => {
  const { subject, body, project } = req.body; if (project) await ownProject(req, project);
  const c = await Conversation.create({ client: cid(req), project, subject, createdBy: req.auth!.user._id });
  await Message.create({ conversation: c._id, sender: req.auth!.user._id, senderRole: "client", body });
  await notify(await staffRecipients(), { type: "new_message", title: `New message: ${subject}`, body: body.slice(0, 140), link: `/admin/inbox?c=${c.id}` });
  res.status(201).json(ok(c));
});
export const getConversation = asyncHandler(async (req, res) => {
  const c = await ownConversation(req, req.params.id);
  await Message.updateMany({ conversation: c._id, senderRole: "staff", readAt: null }, { readAt: new Date() }); // opening the thread marks staff messages read
  const messages = await Message.find({ conversation: c._id }).sort({ createdAt: 1 }).select("body senderRole createdAt readAt").lean();
  res.json(ok({ conversation: c, messages }));
});
export const postMessage = asyncHandler(async (req, res) => {
  const c = await ownConversation(req, req.params.id);
  const m = await Message.create({ conversation: c._id, sender: req.auth!.user._id, senderRole: "client", body: req.body.body });
  await Conversation.updateOne({ _id: c._id }, { lastMessageAt: new Date() });
  await notify(await staffRecipients(), { type: "new_message", title: `New message: ${c.subject}`, body: m.body.slice(0, 140), link: `/admin/inbox?c=${c._id}` });
  res.status(201).json(ok(m));
});

// ----- support tickets -----
const visibleTicket = (t: any) => ({ ...t, replies: (t.replies ?? []).filter((r: any) => !r.internal).map((r: any) => ({ _id: r._id, body: r.body, authorRole: r.authorRole, createdAt: r.createdAt })), assignedTo: undefined });
const ownTicket = async (req: any, id: unknown) => { const t = await SupportTicket.findOne({ _id: id, client: cid(req) }); if (!t) throw ApiError.notFound("Ticket not found"); return t; };
export const listTickets = asyncHandler(async (req, res) => { const p = paging(req); const f = { client: cid(req) }; const [rows, total] = await Promise.all([SupportTicket.find(f).sort({ updatedAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).select("reference subject category priority status updatedAt").lean(), SupportTicket.countDocuments(f)]); res.json(ok(rows, meta(p, total))); });
export const createTicket = asyncHandler(async (req, res) => {
  const { subject, category, priority, body } = req.body;
  const t = await SupportTicket.create({ reference: await newTicketReference(), client: cid(req), createdBy: req.auth!.user._id, subject, category, priority, replies: [{ author: req.auth!.user._id, authorRole: "client", body }] });
  await notify(await staffRecipients(), { type: "ticket_created", title: `New ticket ${t.reference}: ${subject}`, link: `/admin/inbox?t=${t.id}` });
  res.status(201).json(ok(visibleTicket(t.toObject())));
});
export const getTicket = asyncHandler(async (req, res) => res.json(ok(visibleTicket((await ownTicket(req, req.params.id)).toObject()))));
export const replyTicket = asyncHandler(async (req, res) => {
  const t = await ownTicket(req, req.params.id);
  if (t.status === "closed") throw new ApiError(409, "TICKET_CLOSED", "This ticket is closed. Please open a new one.");
  t.replies.push({ author: req.auth!.user._id, authorRole: "client", body: req.body.body, internal: false } as never);
  if (["resolved", "waiting_for_client"].includes(t.status)) t.status = "open"; // a client reply reopens it for staff
  await t.save();
  await notify(await staffRecipients(), { type: "ticket_updated", title: `Client replied on ${t.reference}`, link: `/admin/inbox?t=${t.id}` });
  res.json(ok(visibleTicket(t.toObject())));
});

// ----- account -----
export const updateAccount = asyncHandler(async (req, res) => {
  const u = req.auth!.user; if (req.body.name !== undefined) u.name = req.body.name; if (req.body.emailNotifications !== undefined) u.emailNotifications = req.body.emailNotifications; // role/email/client are not writable here
  await u.save(); res.json(ok(toAuthUser(u)));
});
export const requestClosure = asyncHandler(async (req, res) => {
  await notify(await staffRecipients(), { type: "account_closure_requested", title: `Account closure requested by ${req.auth!.user.name}`, body: req.auth!.user.email, link: `/admin/clients/${req.clientId}` });
  await audit(req, "account.closure_requested", { target: req.auth!.user.id, targetType: "User" });
  res.json(ok({ message: "Your request has been sent. We will contact you to confirm." }));
});
