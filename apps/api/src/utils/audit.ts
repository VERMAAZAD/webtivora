import type { Request } from "express";
import type { Types } from "mongoose";
import { ActivityLog } from "../models/ActivityLog";

export async function audit(req: Request, action: string, o: { actor?: Types.ObjectId | string; target?: Types.ObjectId | string; targetType?: string; meta?: Record<string, unknown> } = {}) {
  try {
    await ActivityLog.create({ actor: o.actor ?? req.auth?.user.id, action, target: o.target, targetType: o.targetType, meta: o.meta, ip: req.ip });
  } catch (e) { console.error("audit log failed", e); } // never break the request because logging failed
}
