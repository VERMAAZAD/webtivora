import { z } from "zod";
import { CLIENT_STATUSES, STAFF_ROLES, normalizeUrl } from "@webtivora/shared";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { audit } from "../utils/audit";
import { escRe, meta, ok, paging } from "../utils/http";
import { Client } from "../models/Client";
import { User } from "../models/User";
import { Project } from "../models/Project";
import { Lead } from "../models/Lead";
import { LeadActivity } from "../models/LeadActivity";
import { hashPassword, randomToken } from "../utils/crypto";
import { sendReset, toAuthUser } from "../services/auth.service";

export const list = asyncHandler(async (req, res) => {
  const p = paging(req); const f: Record<string, unknown> = { deletedAt: null };
  const st = z.enum(CLIENT_STATUSES).optional().parse(req.query.status); if (st) f.status = st;
  if (typeof req.query.q === "string" && req.query.q.trim()) f.name = new RegExp(escRe(req.query.q.trim().slice(0, 100)), "i");
  const [rows, total] = await Promise.all([Client.find(f).sort({ name: 1 }).skip((p.page - 1) * p.limit).limit(p.limit).lean(), Client.countDocuments(f)]);
  res.json(ok(rows, meta(p, total)));
});
export const detail = asyncHandler(async (req, res) => {
  const c = await Client.findOne({ _id: req.params.id, deletedAt: null }).lean();
  if (!c) throw ApiError.notFound("Client not found");
  const [users, projects] = await Promise.all([User.find({ client: c._id }), Project.find({ client: c._id, deletedAt: null }).sort({ createdAt: -1 }).select("name status dueDate").lean()]);
  res.json(ok({ client: c, users: users.map(toAuthUser), projects }));
});
export const create = asyncHandler(async (req, res) => {
  const b = req.body; const c = await Client.create({ ...b, website: b.website ? normalizeUrl(b.website) ?? undefined : undefined, createdBy: req.auth!.user._id });
  await audit(req, "client.created", { target: c.id, targetType: "Client" });
  res.status(201).json(ok(c));
});
export const update = asyncHandler(async (req, res) => {
  const c = await Client.findOne({ _id: req.params.id, deletedAt: null });
  if (!c) throw ApiError.notFound("Client not found");
  const b = { ...req.body }; if (b.website !== undefined) b.website = b.website ? normalizeUrl(b.website) ?? undefined : undefined;
  const before = c.status; c.set(b); await c.save();
  if (b.status && b.status !== before) await audit(req, "client.status_changed", { target: c.id, targetType: "Client", meta: { from: before, to: b.status } });
  res.json(ok(c));
});

async function inviteUser(clientId: string, name: string, email: string) {
  if (await User.exists({ email })) return { sent: false as const, reason: "A user with that email already exists" };
  const u = await User.create({ email, name, role: "client", client: clientId, passwordHash: await hashPassword(randomToken(32)) }); // unusable until they set a password
  await sendReset(u, true);
  return { sent: true as const, user: toAuthUser(u) };
}
export const invite = asyncHandler(async (req, res) => {
  const c = await Client.findOne({ _id: req.params.id, deletedAt: null, status: { $ne: "archived" } });
  if (!c) throw ApiError.notFound("Client not found");
  const r = await inviteUser(c.id, req.body.name, req.body.email);
  if (!r.sent) throw new ApiError(409, "CONFLICT", r.reason);
  await audit(req, "client.user_invited", { target: c.id, targetType: "Client", meta: { email: req.body.email } });
  res.status(201).json(ok(r.user));
});

const CONVERTIBLE = ["qualified", "proposal_sent", "negotiation", "won"];
export const convertLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.leadId, deletedAt: null });
  if (!lead) throw ApiError.notFound("Lead not found");
  if (lead.client) throw new ApiError(409, "CONFLICT", "This lead has already been converted");
  if (!CONVERTIBLE.includes(lead.status)) throw new ApiError(409, "NOT_QUALIFIED", "Only qualified leads (Qualified, Proposal Sent, Negotiation or Won) can be converted");
  const c = await Client.create({ name: lead.company || lead.fullName, website: lead.website, country: lead.country, industry: lead.industry, sourceLead: lead._id, createdBy: req.auth!.user._id });
  const from = lead.status; lead.client = c._id as never; lead.status = "won"; lead.lastActivityAt = new Date(); await lead.save();
  await LeadActivity.create({ lead: lead._id, type: "converted", actor: req.auth!.user._id, body: `Converted to client "${c.name}"`, meta: { client: c.id, from } });
  const invitation = req.body.invite ? await inviteUser(c.id, lead.fullName, lead.email) : null;
  await audit(req, "client.converted_from_lead", { target: c.id, targetType: "Client", meta: { lead: lead.reference } });
  res.status(201).json(ok({ client: c, invitation: invitation && { sent: invitation.sent, reason: "reason" in invitation ? invitation.reason : undefined } }));
});
