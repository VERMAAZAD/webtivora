import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { meta, ok, paging } from "../utils/http";
import { Notification } from "../models/Notification";

// Always scoped to the signed-in user.
export const list = asyncHandler(async (req, res) => {
  const p = paging(req); const f: Record<string, unknown> = { user: req.auth!.user._id }; if (req.query.unread === "true") f.readAt = null;
  const [rows, total, unreadCount] = await Promise.all([Notification.find(f).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).lean(), Notification.countDocuments(f), Notification.countDocuments({ user: req.auth!.user._id, readAt: null })]);
  res.json(ok(rows, { ...meta(p, total), unreadCount }));
});
export const markRead = asyncHandler(async (req, res) => {
  const r = await Notification.updateOne({ _id: req.params.id, user: req.auth!.user._id }, { readAt: new Date() });
  if (!r.matchedCount) throw ApiError.notFound("Notification not found"); res.json(ok({ read: true }));
});
export const markAllRead = asyncHandler(async (req, res) => { const r = await Notification.updateMany({ user: req.auth!.user._id, readAt: null }, { readAt: new Date() }); res.json(ok({ updated: r.modifiedCount })); });
