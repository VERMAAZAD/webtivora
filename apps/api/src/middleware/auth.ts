import jwt from "jsonwebtoken";
import type { RequestHandler } from "express";
import { hasPermission, type Permission, type Role } from "@webtivora/shared";
import { env } from "../config/env";
import { User } from "../models/User";
import { RefreshSession } from "../models/RefreshSession";
import { AT } from "../utils/cookies";
import { ApiError } from "../utils/ApiError";

export const signAccess = (sub: string, role: string, fam: string) =>
  jwt.sign({ role, fam }, env.JWT_ACCESS_SECRET, { subject: sub, expiresIn: "15m", algorithm: "HS256" });

const unauthorized = () => new ApiError(401, "UNAUTHENTICATED", "Please sign in");

// Verifies the JWT, then re-checks the DB so deactivation, role changes and logout take effect immediately.
export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const token = req.cookies?.[AT];
    if (!token) throw unauthorized();
    let p: jwt.JwtPayload;
    try { p = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] }) as jwt.JwtPayload; } catch { throw unauthorized(); }
    const [user, live] = await Promise.all([
      User.findById(p.sub),
      RefreshSession.exists({ family: p.fam, revokedAt: null, expiresAt: { $gt: new Date() } }),
    ]);
    if (!user || user.status !== "active" || !live) throw unauthorized();
    req.auth = { user, family: p.fam };
    next();
  } catch (e) { next(e); }
};

export const requirePermission = (...perms: Permission[]): RequestHandler => Object.assign(((req, _res, next) => {
  const role = req.auth?.user.role as Role | undefined;
  if (!role) return next(unauthorized());
  if (!perms.every((p) => hasPermission(role, p))) return next(new ApiError(403, "FORBIDDEN", "You do not have permission to do this"));
  next();
}) as RequestHandler, { __perms: perms });
export const requireRole = (...roles: Role[]): RequestHandler => (req, _res, next) => {
  const role = req.auth?.user.role as Role | undefined;
  if (!role) return next(unauthorized());
  if (!roles.includes(role)) return next(new ApiError(403, "FORBIDDEN", "You do not have permission to do this"));
  next();
};
