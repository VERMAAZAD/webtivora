import { asyncHandler } from "../utils/asyncHandler";
import * as svc from "../services/auth.service";
import { setAuthCookies, clearAuthCookies, RT, CSRF } from "../utils/cookies";
import { randomToken } from "../utils/crypto";
import { audit } from "../utils/audit";
import { RefreshSession } from "../models/RefreshSession";
import { User } from "../models/User";
import { ApiError } from "../utils/ApiError";
import { hashPassword, verifyPassword } from "../utils/crypto";

const ok = <T,>(data: T) => ({ success: true as const, data });

export const register = asyncHandler(async (req, res) => {
  await svc.register(req.body);
  res.status(201).json(ok({ message: "If this email can be registered, a verification link has been sent." }));
});
export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await svc.verifyEmail(req.body.token);
  await audit(req, "auth.email_verified", { actor: user.id, target: user.id, targetType: "User" });
  res.json(ok({ message: "Email verified. You can now sign in." }));
});
export const resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email, emailVerifiedAt: null, status: "active" });
  if (user) await svc.sendVerification(user);
  res.json(ok({ message: "If that account needs verification, a new link has been sent." }));
});
export const login = asyncHandler(async (req, res) => {
  try {
    const { user, tokens } = await svc.login(req.body.email, req.body.password, req);
    setAuthCookies(res, tokens);
    await audit(req, "auth.login", { actor: user.id, target: user.id, targetType: "User" });
    res.json(ok({ user: svc.toAuthUser(user), csrfToken: tokens.csrf }));
  } catch (e) {
    if (e instanceof ApiError && e.code === "INVALID_CREDENTIALS") await audit(req, "auth.login_failed", { meta: { email: req.body.email } });
    throw e;
  }
});
export const refresh = asyncHandler(async (req, res) => {
  try {
    const { user, tokens } = await svc.refresh(req.cookies?.[RT], req);
    setAuthCookies(res, tokens);
    res.json(ok({ user: svc.toAuthUser(user), csrfToken: tokens.csrf }));
  } catch (e) { clearAuthCookies(res); throw e; }
});
export const logout = asyncHandler(async (req, res) => {
  await svc.logout(req.cookies?.[RT]);
  clearAuthCookies(res);
  res.json(ok({ message: "Signed out" }));
});
export const logoutAll = asyncHandler(async (req, res) => {
  await svc.revokeAll(req.auth!.user._id);
  await audit(req, "auth.logout_all", { target: req.auth!.user.id, targetType: "User" });
  clearAuthCookies(res);
  res.json(ok({ message: "Signed out everywhere" }));
});
export const me = asyncHandler(async (req, res) => {
  res.json(ok({ user: svc.toAuthUser(req.auth!.user), csrfToken: req.cookies?.[CSRF] ?? randomToken(24) }));
});
export const forgotPassword = asyncHandler(async (req, res) => {
  await svc.forgotPassword(req.body.email);
  res.json(ok({ message: "If an account exists for that email, a reset link has been sent." }));
});
export const resetPassword = asyncHandler(async (req, res) => {
  const user = await svc.resetPassword(req.body.token, req.body.password);
  await audit(req, "auth.password_reset", { actor: user.id, target: user.id, targetType: "User" });
  res.json(ok({ message: "Password updated. Please sign in." }));
});
export const listSessions = asyncHandler(async (req, res) => {
  const rows = await RefreshSession.find({ user: req.auth!.user._id, revokedAt: null, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).lean();
  res.json(ok(rows.map((s) => ({ id: String(s._id), userAgent: s.userAgent, ip: s.ip, createdAt: s.createdAt, current: s.family === req.auth!.family }))));
});
export const revokeSession = asyncHandler(async (req, res) => {
  const s = await RefreshSession.findOne({ _id: req.params.id, user: req.auth!.user._id });
  if (!s) throw ApiError.notFound("Session not found");
  await RefreshSession.updateMany({ family: s.family, revokedAt: null }, { revokedAt: new Date() });
  res.json(ok({ message: "Session revoked" }));
});

export const changePassword = asyncHandler(async (req, res) => {
  const u = await User.findById(req.auth!.user._id).select("+passwordHash");
  if (!u || !(await verifyPassword(req.body.currentPassword, u.passwordHash))) throw new ApiError(400, "BAD_REQUEST", "Your current password is incorrect");
  u.passwordHash = await hashPassword(req.body.newPassword); await u.save();
  await RefreshSession.updateMany({ user: u._id, family: { $ne: req.auth!.family }, revokedAt: null }, { revokedAt: new Date() }); // sign out other devices, keep this one
  await audit(req, "auth.password_changed", { target: u.id, targetType: "User" });
  res.json(ok({ message: "Password updated. Other devices were signed out." }));
});
