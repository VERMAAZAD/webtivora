import { ROLE_RANK, type Role } from "@webtivora/shared";
import { asyncHandler } from "../utils/asyncHandler";
import { User } from "../models/User";
import { ApiError } from "../utils/ApiError";
import { hashPassword, randomToken } from "../utils/crypto";
import { revokeAll, sendReset, toAuthUser } from "../services/auth.service";
import { audit } from "../utils/audit";

const rank = (r: unknown) => ROLE_RANK[r as Role];

export const list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1), limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const [rows, total] = await Promise.all([User.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), User.countDocuments()]);
  res.json({ success: true, data: rows.map(toAuthUser), meta: { page, limit, total } });
});

// Actors may only grant/manage roles strictly below their own, except super_admin who may manage everyone but themselves.
export const invite = asyncHandler(async (req, res) => {
  const actor = req.auth!.user;
  const { email, name, role } = req.body as { email: string; name: string; role: Role };
  if (actor.role !== "super_admin" && rank(role) >= rank(actor.role)) throw new ApiError(403, "FORBIDDEN", "You cannot grant that role");
  if (await User.exists({ email })) throw new ApiError(409, "CONFLICT", "A user with that email already exists");
  const user = await User.create({ email, name, role, passwordHash: await hashPassword(randomToken(32)) }); // unusable until the invitee sets a password
  await sendReset(user, true);
  await audit(req, "user.invited", { target: user.id, targetType: "User", meta: { role } });
  res.status(201).json({ success: true, data: toAuthUser(user) });
});

export const update = asyncHandler(async (req, res) => {
  const actor = req.auth!.user;
  const target = await User.findById(req.params.id);
  if (!target) throw ApiError.notFound("User not found");
  if (target.id === actor.id) throw new ApiError(403, "FORBIDDEN", "You cannot change your own role or status");
  if (actor.role !== "super_admin" && (rank(target.role) >= rank(actor.role) || (req.body.role && rank(req.body.role) >= rank(actor.role)))) throw new ApiError(403, "FORBIDDEN", "You cannot manage this user");
  const before = { role: target.role, status: target.status };
  if (req.body.role) target.role = req.body.role;
  if (req.body.status) target.status = req.body.status;
  await target.save();
  if (target.status === "deactivated" || before.role !== target.role) await revokeAll(target._id); // forces re-auth with new role / blocks deactivated users
  await audit(req, "user.updated", { target: target.id, targetType: "User", meta: { before, after: { role: target.role, status: target.status } } });
  res.json({ success: true, data: toAuthUser(target) });
});
