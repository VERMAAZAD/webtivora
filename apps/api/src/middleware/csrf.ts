import type { RequestHandler } from "express";
import { env } from "../config/env";
import { AT, RT, CSRF } from "../utils/cookies";
import { safeEqual } from "../utils/crypto";
import { ApiError } from "../utils/ApiError";

const UNSAFE = new Set(["POST", "PUT", "PATCH", "DELETE"]);
// Pre-session endpoints: no authenticated state to abuse. They are still covered by the Origin check.
const EXEMPT = ["/auth/login", "/auth/register", "/auth/forgot-password", "/auth/reset-password", "/auth/verify-email", "/auth/resend-verification", "/auth/refresh", "/leads/public"];

export const csrfProtection: RequestHandler = (req, _res, next) => {
  if (!UNSAFE.has(req.method)) return next();
  // 1) Origin check: browsers always send Origin on cross-origin unsafe requests.
  const origin = req.get("origin");
  if (origin && !env.corsOrigins.includes(origin)) return next(new ApiError(403, "BAD_ORIGIN", "Request origin not allowed"));
  // 2) Double-submit token for cookie-authenticated requests.
  if (EXEMPT.some((p) => req.path === p)) return next();
  if (!req.cookies?.[AT] && !req.cookies?.[RT]) return next();
  const cookie = req.cookies?.[CSRF], header = req.get("x-csrf-token");
  if (!cookie || !header || !safeEqual(cookie, header)) return next(new ApiError(403, "CSRF", "Invalid or missing CSRF token"));
  next();
};
