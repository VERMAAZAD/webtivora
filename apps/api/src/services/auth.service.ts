import { randomUUID } from "node:crypto";
import type { Request } from "express";
import { User, type UserDoc } from "../models/User";
import { RefreshSession } from "../models/RefreshSession";
import { signAccess } from "../middleware/auth";
import { hashPassword, verifyPassword, DUMMY_HASH, randomToken, sha256 } from "../utils/crypto";
import { REFRESH_TTL_MS } from "../utils/cookies";
import { brandedEmail, sendMail } from "../utils/mailer";
import { ApiError } from "../utils/ApiError";
import { env } from "../config/env";
import type { AuthUser } from "@webtivora/shared";

const MAX_FAILS = 5, LOCK_MS = 15 * 60 * 1000, ROTATION_GRACE_MS = 10_000;
const VERIFY_TTL = 24 * 3600_000, RESET_TTL = 3600_000;

export const toAuthUser = (u: UserDoc): AuthUser => ({ id: u.id, email: u.email, name: u.name, role: u.role as AuthUser["role"], status: u.status as AuthUser["status"], emailVerified: !!u.emailVerifiedAt });

async function createSession(user: UserDoc, req: Request, family: string = randomUUID()) {
  const refresh = randomToken(48);
  await RefreshSession.create({ user: user._id, family, tokenHash: sha256(refresh), expiresAt: new Date(Date.now() + REFRESH_TTL_MS), userAgent: req.get("user-agent")?.slice(0, 300), ip: req.ip });
  return { access: signAccess(user.id, user.role, family), refresh, csrf: randomToken(24), family };
}

async function issueToken(user: UserDoc, kind: "emailVerification" | "passwordReset") {
  const raw = randomToken(32);
  user.set(kind, { tokenHash: sha256(raw), expiresAt: new Date(Date.now() + (kind === "emailVerification" ? VERIFY_TTL : RESET_TTL)) });
  await user.save();
  return raw;
}

export async function sendVerification(user: UserDoc) {
  const t = await issueToken(user, "emailVerification");
  const url = `${env.WEB_URL}/verify-email?token=${t}`;
  await sendMail(user.email, "Verify your Webtivora email", brandedEmail({ title: "Verify your email", body: "Confirm your email address to activate your Webtivora account. This link expires in 24 hours.", cta: { label: "Verify email", url } }), url);
}
export async function sendReset(user: UserDoc, invite = false) {
  const t = await issueToken(user, "passwordReset");
  const url = `${env.WEB_URL}/reset-password?token=${t}`;
  const subject = invite ? "You've been invited to Webtivora" : "Reset your Webtivora password";
  await sendMail(user.email, subject, brandedEmail({ title: invite ? "Set up your account" : "Reset your password", body: invite ? "An account was created for you. Choose a password to get started. This link expires in 1 hour." : "Use the link below to choose a new password. It expires in 1 hour. If you didn't ask for this, you can ignore this email.", cta: { label: invite ? "Set password" : "Reset password", url } }), url);
}

export async function register(input: { name: string; email: string; password: string }) {
  const exists = await User.exists({ email: input.email });
  if (exists) return; // identical response to a fresh sign-up: no account enumeration
  const user = await User.create({ ...input, passwordHash: await hashPassword(input.password), role: "client" });
  await sendVerification(user);
}

export async function verifyEmail(token: string) {
  const user = await User.findOne({ "emailVerification.tokenHash": sha256(token), "emailVerification.expiresAt": { $gt: new Date() } }).select("+emailVerification");
  if (!user) throw ApiError.badRequest("This verification link is invalid or has expired");
  user.emailVerifiedAt = new Date();
  user.set("emailVerification", undefined);
  await user.save();
  return user;
}

export async function login(email: string, password: string, req: Request) {
  const user = await User.findOne({ email }).select("+passwordHash");
  if (user?.lockedUntil && user.lockedUntil > new Date()) throw new ApiError(429, "ACCOUNT_LOCKED", "Too many failed attempts. Try again later.");
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    if (user) {
      user.failedLoginCount += 1;
      if (user.failedLoginCount >= MAX_FAILS) { user.lockedUntil = new Date(Date.now() + LOCK_MS); user.failedLoginCount = 0; }
      await user.save();
    }
    throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
  if (user.status !== "active") throw new ApiError(403, "ACCOUNT_DEACTIVATED", "This account has been deactivated");
  if (!user.emailVerifiedAt) throw new ApiError(403, "EMAIL_NOT_VERIFIED", "Please verify your email before signing in");
  user.failedLoginCount = 0; user.lockedUntil = undefined; user.lastLoginAt = new Date();
  await user.save();
  return { user, tokens: await createSession(user, req) };
}

// Refresh-token rotation with reuse detection.
export async function refresh(raw: string | undefined, req: Request) {
  if (!raw) throw new ApiError(401, "UNAUTHENTICATED", "Please sign in");
  const session = await RefreshSession.findOne({ tokenHash: sha256(raw) });
  if (!session || session.expiresAt < new Date()) throw new ApiError(401, "UNAUTHENTICATED", "Please sign in");
  if (session.revokedAt) {
    // An already-rotated token came back. Outside the short concurrency grace window that means theft: kill the whole family.
    if (Date.now() - session.revokedAt.getTime() > ROTATION_GRACE_MS) await RefreshSession.updateMany({ family: session.family, revokedAt: null }, { revokedAt: new Date() });
    throw new ApiError(401, "UNAUTHENTICATED", "Please sign in");
  }
  const user = await User.findById(session.user);
  if (!user || user.status !== "active") throw new ApiError(401, "UNAUTHENTICATED", "Please sign in");
  const claimed = await RefreshSession.findOneAndUpdate({ _id: session._id, revokedAt: null }, { revokedAt: new Date() });
  if (!claimed) throw new ApiError(401, "UNAUTHENTICATED", "Please sign in"); // lost a race with a parallel refresh
  return { user, tokens: await createSession(user, req, session.family) };
}

export const logout = (raw?: string) => raw ? RefreshSession.updateOne({ tokenHash: sha256(raw), revokedAt: null }, { revokedAt: new Date() }) : Promise.resolve();
export const revokeAll = (userId: unknown) => RefreshSession.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date() });

export async function forgotPassword(email: string) {
  const user = await User.findOne({ email, status: "active" });
  if (user) await sendReset(user); // always respond identically whether or not the account exists
}
export async function resetPassword(token: string, password: string) {
  const user = await User.findOne({ "passwordReset.tokenHash": sha256(token), "passwordReset.expiresAt": { $gt: new Date() } }).select("+passwordReset +passwordHash");
  if (!user) throw ApiError.badRequest("This reset link is invalid or has expired");
  user.passwordHash = await hashPassword(password);
  user.set("passwordReset", undefined);
  user.emailVerifiedAt ??= new Date(); // proving inbox control via the link also verifies the email (covers invitations)
  user.failedLoginCount = 0; user.lockedUntil = undefined;
  await user.save();
  await revokeAll(user._id); // password change signs out every device
  return user;
}
