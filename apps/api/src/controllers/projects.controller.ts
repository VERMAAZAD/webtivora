import { z } from "zod";
import { PROJECT_STATUSES, PRIORITIES, STAFF_ROLES, TASK_STATUSES } from "@webtivora/shared";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { audit } from "../utils/audit";
import { escRe, meta, ok, paging, toDate } from "../utils/http";
import { Client } from "../models/Client";
import { Project } from "../models/Project";
import { Milestone } from "../models/Milestone";
import { ProjectUpdate } from "../models/ProjectUpdate";
import { Task } from "../models/Task";
import { User } from "../models/User";
import { progressMap } from "../services/projects";
import { clientUserIds, notify } from "../services/notify";

const staffOnly = async (ids: string[] = []) => {
  if (!ids.length) return;
  if ((await User.countDocuments({ _id: { $in: ids }, status: "active", role: { $in: STAFF_ROLES } })) !== new Set(ids).size) throw ApiError.badRequest("Team members and assignees must be active staff");
};
const findProject = async (id: unknown) => { const p = await Project.findOne({ _id: id, deletedAt: null }); if (!p) throw ApiError.notFound("Project not found"); return p; };

export const list = asyncHandler(async (req, res) => {
  const p = paging(req); const f: Record<string, unknown> = { deletedAt: null };
  const st = z.enum(PROJECT_STATUSES).optional().parse(req.query.status); if (st) f.status = st;
  const cl = z.string().regex(/^[a-f0-9]{24}$/).optional().parse(req.query.client); if (cl) f.client = cl;
  if (typeof req.query.q === "string" && req.query.q.trim()) f.name = new RegExp(escRe(req.query.q.trim().slice(0, 100)), "i");
  const [rows, total] = await Promise.all([Project.find(f).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate("client", "name").lean(), Project.countDocuments(f)]);
  const prog = await progressMap(rows.map((r) => r._id), { statuses: Object.fromEntries(rows.map((r) => [String(r._id), r.status])) });
  res.json(ok(rows.map((r) => ({ ...r, progress: prog[String(r._id)] })), meta(p, total)));
});
export const detail = asyncHandler(async (req, res) => {
  const p = await Project.findOne({ _id: req.params.id, deletedAt: null }).populate("client", "name").populate("team", "name").lean();
  if (!p) throw ApiError.notFound("Project not found");
  const [milestones, tasks, updates, prog] = await Promise.all([
    Milestone.find({ project: p._id }).sort({ dueDate: 1, createdAt: 1 }).lean(), Task.find({ project: p._id }).sort({ createdAt: -1 }).populate("assignee", "name").lean(),
    ProjectUpdate.find({ project: p._id }).sort({ createdAt: -1 }).limit(100).populate("author", "name").lean(), progressMap([p._id], { statuses: { [String(p._id)]: p.status } }),
  ]);
  res.json(ok({ project: { ...p, progress: prog[String(p._id)] }, milestones, tasks, updates }));
});
export const create = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!(await Client.exists({ _id: b.client, deletedAt: null, status: "active" }))) throw ApiError.badRequest("Client not found or not active");
  await staffOnly(b.team);
  const p = await Project.create({ ...b, startDate: toDate(b.startDate), dueDate: toDate(b.dueDate), createdBy: req.auth!.user._id });
  await notify(await clientUserIds(p.client), { type: "project_created", title: `New project: ${p.name}`, link: `/dashboard/projects/${p.id}` });
  await notify(p.team, { type: "project_assigned", title: `You were added to ${p.name}`, link: `/admin/projects/${p.id}` }, req.auth!.user._id);
  await audit(req, "project.created", { target: p.id, targetType: "Project" });
  res.status(201).json(ok(p));
});
export const update = asyncHandler(async (req, res) => {
  const p = await findProject(req.params.id); const b = { ...req.body };
  if (b.team) await staffOnly(b.team);
  for (const k of ["startDate", "dueDate"]) if (b[k] !== undefined) b[k] = b[k] ? new Date(b[k]) : undefined;
  const before = p.status; p.set(b); await p.save();
  if (b.status && b.status !== before) await notify(await clientUserIds(p.client), { type: "project_status", title: `${p.name} is now ${String(p.status).replace("_", " ")}`, link: `/dashboard/projects/${p.id}` });
  res.json(ok(p));
});
export const remove = asyncHandler(async (req, res) => {
  const p = await findProject(req.params.id); p.deletedAt = new Date(); await p.save();
  await audit(req, "project.deleted", { target: p.id, targetType: "Project" });
  res.json(ok({ deleted: true }));
});

// ----- milestones -----
export const addMilestone = asyncHandler(async (req, res) => { const p = await findProject(req.params.id); res.status(201).json(ok(await Milestone.create({ ...req.body, dueDate: toDate(req.body.dueDate), project: p._id }))); });
export const updateMilestone = asyncHandler(async (req, res) => {
  const m = await Milestone.findOne({ _id: req.params.mid, project: req.params.id }); if (!m) throw ApiError.notFound("Milestone not found");
  const b = { ...req.body }; if (b.dueDate !== undefined) b.dueDate = b.dueDate ? new Date(b.dueDate) : undefined;
  m.set(b); await m.save(); res.json(ok(m));
});
export const removeMilestone = asyncHandler(async (req, res) => { const r = await Milestone.deleteOne({ _id: req.params.mid, project: req.params.id }); if (!r.deletedCount) throw ApiError.notFound("Milestone not found"); res.json(ok({ deleted: true })); });

// ----- updates (client-visible) and internal notes -----
export const postUpdate = asyncHandler(async (req, res) => {
  const p = await findProject(req.params.id);
  const u = await ProjectUpdate.create({ project: p._id, author: req.auth!.user._id, body: req.body.body, clientVisible: req.body.clientVisible });
  if (u.clientVisible) await notify(await clientUserIds(p.client), { type: "project_update", title: `Update on ${p.name}`, body: u.body.slice(0, 140), link: `/dashboard/projects/${p.id}` });
  res.status(201).json(ok(u));
});

// ----- tasks -----
export const listTasks = asyncHandler(async (req, res) => {
  const p = paging(req); const f: Record<string, unknown> = {};
  const id = z.string().regex(/^[a-f0-9]{24}$/);
  if (req.query.project) f.project = id.parse(req.query.project);
  if (req.query.assignee) f.assignee = id.parse(req.query.assignee);
  if (req.query.status) f.status = z.enum(TASK_STATUSES).parse(req.query.status);
  const live = await Project.find({ deletedAt: null, ...(f.project ? { _id: f.project } : {}) }).select("_id"); f.project = { $in: live.map((x) => x._id) };
  const [rows, total] = await Promise.all([Task.find(f).sort({ dueDate: 1, createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate("assignee", "name").populate("project", "name").lean(), Task.countDocuments(f)]);
  res.json(ok(rows, meta(p, total)));
});
export const createTask = asyncHandler(async (req, res) => {
  const b = req.body; const proj = await findProject(b.project); if (b.assignee) await staffOnly([b.assignee]);
  const t = await Task.create({ ...b, dueDate: toDate(b.dueDate), project: proj._id, createdBy: req.auth!.user._id, completedAt: b.status === "done" ? new Date() : undefined });
  if (t.assignee) await notify([t.assignee], { type: "task_assigned", title: `Task assigned: ${t.title}`, link: `/admin/projects/${proj.id}` }, req.auth!.user._id);
  res.status(201).json(ok(t));
});
export const updateTask = asyncHandler(async (req, res) => {
  const t = await Task.findById(req.params.id); if (!t) throw ApiError.notFound("Task not found");
  const proj = await Project.findOne({ _id: t.project, deletedAt: null }); if (!proj) throw ApiError.notFound("Task not found");
  const b = { ...req.body }; const prevAssignee = String(t.assignee ?? ""), prevStatus = t.status;
  if (b.assignee) await staffOnly([b.assignee]);
  if (b.dueDate !== undefined) b.dueDate = b.dueDate ? new Date(b.dueDate) : undefined;
  if (b.assignee === null) b.assignee = undefined;
  t.set(b); if (b.status === "done" && prevStatus !== "done") t.completedAt = new Date(); if (b.status && b.status !== "done") t.completedAt = undefined;
  await t.save();
  if (t.assignee && String(t.assignee) !== prevAssignee) await notify([t.assignee], { type: "task_assigned", title: `Task assigned: ${t.title}`, link: `/admin/projects/${proj.id}` }, req.auth!.user._id);
  if (b.status === "done" && prevStatus !== "done" && t.clientVisible) await notify(await clientUserIds(proj.client), { type: "task_completed", title: `Task completed: ${t.title}`, link: `/dashboard/projects/${proj.id}` });
  res.json(ok(t));
});
export const removeTask = asyncHandler(async (req, res) => { const r = await Task.deleteOne({ _id: req.params.id }); if (!r.deletedCount) throw ApiError.notFound("Task not found"); res.json(ok({ deleted: true })); });
