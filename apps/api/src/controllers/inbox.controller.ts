import { z } from "zod";
import { STAFF_ROLES, TICKET_STATUSES } from "@webtivora/shared";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { meta, ok, paging } from "../utils/http";
import { Client } from "../models/Client";
import { Conversation } from "../models/Conversation";
import { Message } from "../models/Message";
import { Project } from "../models/Project";
import { SupportTicket } from "../models/SupportTicket";
import { User } from "../models/User";
import { clientUserIds, notify } from "../services/notify";

// ----- staff: conversations -----
export const listConversations = asyncHandler(async (req, res) => {
  const p = paging(req); const f: Record<string, unknown> = {};
  if (req.query.client) f.client = z.string().regex(/^[a-f0-9]{24}$/).parse(req.query.client);
  const [rows, total] = await Promise.all([Conversation.find(f).sort({ lastMessageAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate("client", "name").populate("project", "name").lean(), Conversation.countDocuments(f)]);
  const unread = await Message.aggregate([{ $match: { conversation: { $in: rows.map((c) => c._id) }, senderRole: "client", readAt: null } }, { $group: { _id: "$conversation", n: { $sum: 1 } } }]);
  res.json(ok(rows.map((c) => ({ ...c, unread: unread.find((u) => String(u._id) === String(c._id))?.n ?? 0 })), meta(p, total)));
});
export const getConversation = asyncHandler(async (req, res) => {
  const c = await Conversation.findById(req.params.id).populate("client", "name").lean(); if (!c) throw ApiError.notFound("Conversation not found");
  await Message.updateMany({ conversation: c._id, senderRole: "client", readAt: null }, { readAt: new Date() });
  res.json(ok({ conversation: c, messages: await Message.find({ conversation: c._id }).sort({ createdAt: 1 }).populate("sender", "name").lean() }));
});
export const createConversation = asyncHandler(async (req, res) => {
  const { client, subject, body, project } = req.body;
  if (!(await Client.exists({ _id: client, deletedAt: null }))) throw ApiError.badRequest("Client not found");
  if (project && !(await Project.exists({ _id: project, client, deletedAt: null }))) throw ApiError.badRequest("That project does not belong to this client");
  const c = await Conversation.create({ client, project, subject, createdBy: req.auth!.user._id });
  await Message.create({ conversation: c._id, sender: req.auth!.user._id, senderRole: "staff", body });
  await notify(await clientUserIds(client), { type: "new_message", title: `New message: ${subject}`, body: body.slice(0, 140), link: "/dashboard/messages" });
  res.status(201).json(ok(c));
});
export const postMessage = asyncHandler(async (req, res) => {
  const c = await Conversation.findById(req.params.id); if (!c) throw ApiError.notFound("Conversation not found");
  const m = await Message.create({ conversation: c._id, sender: req.auth!.user._id, senderRole: "staff", body: req.body.body });
  c.lastMessageAt = new Date(); await c.save();
  await notify(await clientUserIds(c.client), { type: "new_message", title: `New message: ${c.subject}`, body: m.body.slice(0, 140), link: "/dashboard/messages" });
  res.status(201).json(ok(m));
});

// ----- staff: tickets -----
export const listTickets = asyncHandler(async (req, res) => {
  const p = paging(req); const f: Record<string, unknown> = {};
  if (req.query.status) f.status = z.enum(TICKET_STATUSES).parse(req.query.status);
  if (req.query.client) f.client = z.string().regex(/^[a-f0-9]{24}$/).parse(req.query.client);
  const [rows, total] = await Promise.all([SupportTicket.find(f).sort({ updatedAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).select("-replies").populate("client", "name").populate("assignedTo", "name").lean(), SupportTicket.countDocuments(f)]);
  res.json(ok(rows, meta(p, total)));
});
export const getTicket = asyncHandler(async (req, res) => {
  const t = await SupportTicket.findById(req.params.id).populate("client", "name").populate("assignedTo", "name").populate("replies.author", "name").lean();
  if (!t) throw ApiError.notFound("Ticket not found"); res.json(ok(t));
});
export const updateTicket = asyncHandler(async (req, res) => {
  const t = await SupportTicket.findById(req.params.id); if (!t) throw ApiError.notFound("Ticket not found");
  const b = req.body; if (b.assignedTo && !(await User.exists({ _id: b.assignedTo, status: "active", role: { $in: STAFF_ROLES } }))) throw ApiError.badRequest("Assignee must be an active staff member");
  const before = t.status; if (b.assignedTo === null) t.assignedTo = undefined; t.set({ ...b, assignedTo: b.assignedTo === null ? undefined : b.assignedTo }); await t.save();
  if (b.status && b.status !== before) await notify(await clientUserIds(t.client), { type: "ticket_updated", title: `Ticket ${t.reference} is now ${b.status.replace(/_/g, " ")}`, link: "/dashboard/support" });
  res.json(ok(t));
});
export const replyTicket = asyncHandler(async (req, res) => {
  const t = await SupportTicket.findById(req.params.id); if (!t) throw ApiError.notFound("Ticket not found");
  const internal = !!req.body.internal;
  t.replies.push({ author: req.auth!.user._id, authorRole: "staff", body: req.body.body, internal } as never); await t.save();
  if (!internal) await notify(await clientUserIds(t.client), { type: "ticket_updated", title: `New reply on ${t.reference}`, link: "/dashboard/support" }); // internal notes never notify the client
  res.status(201).json(ok({ replied: true }));
});
