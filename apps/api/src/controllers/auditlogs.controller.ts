import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler";
import { escRe, meta, ok, paging } from "../utils/http";
import { ActivityLog } from "../models/ActivityLog";

const q = z.object({ action: z.string().max(60).optional(), actor: z.string().regex(/^[a-f0-9]{24}$/).optional(), from: z.coerce.date().optional(), to: z.coerce.date().optional() });
export const list = asyncHandler(async (req, res) => {
  const p = paging(req), f = q.parse(req.query); const filter: Record<string, any> = {};
  if (f.action) filter.action = new RegExp(`^${escRe(f.action)}`); // prefix match: "invoice." lists every invoice action
  if (f.actor) filter.actor = f.actor; if (f.from || f.to) filter.createdAt = { ...(f.from && { $gte: f.from }), ...(f.to && { $lte: f.to }) };
  const [rows, total] = await Promise.all([ActivityLog.find(filter).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate("actor", "name email role").lean(), ActivityLog.countDocuments(filter)]);
  res.json(ok(rows, meta(p, total)));
});
