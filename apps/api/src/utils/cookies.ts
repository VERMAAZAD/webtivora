import type { CookieOptions, Response } from "express";
import { env } from "../config/env";

export const AT = "wv_at", RT = "wv_rt", CSRF = "wv_csrf";
export const ACCESS_TTL_MS = 15 * 60 * 1000;
export const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const base = (): CookieOptions => ({
  httpOnly: true, secure: env.isProd || env.COOKIE_SAMESITE === "none", sameSite: env.COOKIE_SAMESITE, domain: env.COOKIE_DOMAIN,
});

export function setAuthCookies(res: Response, a: { access: string; refresh: string; csrf: string }) {
  res.cookie(AT, a.access, { ...base(), path: "/", maxAge: ACCESS_TTL_MS });
  res.cookie(RT, a.refresh, { ...base(), path: "/api/v1/auth", maxAge: REFRESH_TTL_MS }); // refresh cookie only travels to /auth
  res.cookie(CSRF, a.csrf, { ...base(), path: "/", maxAge: REFRESH_TTL_MS });
}
export function clearAuthCookies(res: Response) {
  res.clearCookie(AT, { ...base(), path: "/" });
  res.clearCookie(RT, { ...base(), path: "/api/v1/auth" });
  res.clearCookie(CSRF, { ...base(), path: "/" });
}
