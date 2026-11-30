import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, startDb, stopDb, clearDb, makeUser, loginAs, cookiesOf, cookieHeader, ORIGIN, PASSWORD } from "./helpers";
import { User } from "../src/models/User";
import { RefreshSession } from "../src/models/RefreshSession";
import { ActivityLog } from "../src/models/ActivityLog";
import { sha256 } from "../src/utils/crypto";

const api = (m: "get" | "post", u: string) => request(app)[m](`/api/v1${u}`).set("Origin", ORIGIN);
beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);

describe("registration and email verification", () => {
  it("registers a client, stores a bcrypt hash, blocks login until verified", async () => {
    const r = await api("post", "/auth/register").send({ name: "Jane Doe", email: "Jane@Example.com", password: PASSWORD });
    expect(r.status).toBe(201);
    const u = await User.findOne({ email: "jane@example.com" }).select("+passwordHash +emailVerification");
    expect(u?.role).toBe("client");
    expect(u?.passwordHash).not.toBe(PASSWORD);
    expect(u?.emailVerification?.tokenHash).toBeTruthy();
    const l = await api("post", "/auth/login").send({ email: "jane@example.com", password: PASSWORD });
    expect(l.status).toBe(403);
    expect(l.body.error.code).toBe("EMAIL_NOT_VERIFIED");
  });
  it("cannot self-register with a role (mass assignment)", async () => {
    await api("post", "/auth/register").send({ name: "Mallory", email: "m@example.com", password: PASSWORD, role: "super_admin" });
    expect((await User.findOne({ email: "m@example.com" }))?.role).toBe("client");
  });
  it("gives the same response for an existing email (no enumeration)", async () => {
    await makeUser("taken@example.com");
    const r = await api("post", "/auth/register").send({ name: "Someone", email: "taken@example.com", password: PASSWORD });
    expect(r.status).toBe(201);
    expect(await User.countDocuments({ email: "taken@example.com" })).toBe(1);
  });
  it("rejects weak passwords with a validation error", async () => {
    const r = await api("post", "/auth/register").send({ name: "Jane", email: "j@example.com", password: "short" });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("VALIDATION_ERROR");
  });
  it("verifies with a valid token and rejects a bad one", async () => {
    await api("post", "/auth/register").send({ name: "Jane", email: "j@example.com", password: PASSWORD });
    const u = await User.findOne({ email: "j@example.com" }).select("+emailVerification");
    const raw = "x".repeat(43);
    u!.set("emailVerification", { tokenHash: sha256(raw), expiresAt: new Date(Date.now() + 60_000) }); await u!.save();
    expect((await api("post", "/auth/verify-email").send({ token: "y".repeat(43) })).status).toBe(400);
    expect((await api("post", "/auth/verify-email").send({ token: raw })).status).toBe(200);
    expect((await api("post", "/auth/login").send({ email: "j@example.com", password: PASSWORD })).status).toBe(200);
  });
});

describe("login, sessions and cookies", () => {
  it("sets HTTP-only cookies, never returns tokens in the body", async () => {
    await makeUser("a@example.com");
    const r = await api("post", "/auth/login").send({ email: "a@example.com", password: PASSWORD });
    expect(r.status).toBe(200);
    const raw = (r.headers["set-cookie"] as unknown as string[]);
    expect(raw.filter((c) => c.startsWith("wv_at") || c.startsWith("wv_rt")).every((c) => /HttpOnly/i.test(c))).toBe(true);
    expect(raw.find((c) => c.startsWith("wv_rt"))).toMatch(/Path=\/api\/v1\/auth/);
    expect(JSON.stringify(r.body)).not.toMatch(/passwordHash|wv_at|eyJ/);
    expect(r.body.data.user.email).toBe("a@example.com");
  });
  it("gives identical errors for unknown email and wrong password", async () => {
    await makeUser("a@example.com");
    const a = await api("post", "/auth/login").send({ email: "a@example.com", password: "WrongPass123" });
    const b = await api("post", "/auth/login").send({ email: "nobody@example.com", password: "WrongPass123" });
    expect(a.status).toBe(401); expect(b.status).toBe(401);
    expect(a.body.error.message).toBe(b.body.error.message);
  });
  it("locks the account after repeated failures", async () => {
    await makeUser("a@example.com");
    for (let i = 0; i < 5; i++) await api("post", "/auth/login").send({ email: "a@example.com", password: "WrongPass123" });
    const r = await api("post", "/auth/login").send({ email: "a@example.com", password: PASSWORD });
    expect(r.status).toBe(429);
  });
  it("/me requires authentication", async () => { expect((await api("get", "/auth/me")).status).toBe(401); });
  it("/me returns the user; logout invalidates the access token immediately", async () => {
    await makeUser("a@example.com");
    const s = await loginAs("a@example.com");
    expect((await s.call("get", "/auth/me")).body.data.user.email).toBe("a@example.com");
    expect((await s.call("post", "/auth/logout")).status).toBe(200);
    expect((await s.call("get", "/auth/me")).status).toBe(401); // same (old) cookies, now revoked server-side
  });
  it("lists and revokes sessions", async () => {
    await makeUser("a@example.com");
    const s1 = await loginAs("a@example.com"); const s2 = await loginAs("a@example.com");
    const list = (await s1.call("get", "/auth/sessions")).body.data;
    expect(list).toHaveLength(2);
    expect(list.filter((x: any) => x.current)).toHaveLength(1);
    const other = list.find((x: any) => !x.current);
    expect((await s1.call("delete", `/auth/sessions/${other.id}`)).status).toBe(200);
    expect((await s2.call("get", "/auth/me")).status).toBe(401);
  });
  it("writes audit log entries for sign-ins", async () => {
    await makeUser("a@example.com"); await loginAs("a@example.com");
    expect(await ActivityLog.countDocuments({ action: "auth.login" })).toBe(1);
  });
});

describe("refresh token rotation", () => {
  const doRefresh = (cookies: string[]) => request(app).post("/api/v1/auth/refresh").set("Origin", ORIGIN).set("Cookie", cookieHeader(cookies));
  it("rotates the refresh token and detects reuse of the old one", async () => {
    await makeUser("a@example.com");
    const s = await loginAs("a@example.com");
    const rt1 = s.cookies.find((c) => c.startsWith("wv_rt"))!;
    const r2 = await doRefresh([rt1]);
    expect(r2.status).toBe(200);
    const rt2 = cookiesOf(r2).find((c) => c.startsWith("wv_rt"))!;
    expect(rt2).not.toBe(rt1);
    // Replay the old token after the grace window: whole family must die.
    await RefreshSession.updateMany({ revokedAt: { $ne: null } }, { revokedAt: new Date(Date.now() - 60_000) });
    expect((await doRefresh([rt1])).status).toBe(401);
    expect((await doRefresh([rt2])).status).toBe(401); // the legitimate descendant is revoked too
  });
  it("rejects a missing or garbage refresh token", async () => {
    expect((await doRefresh([])).status).toBe(401);
    expect((await doRefresh(["wv_rt=garbage"])).status).toBe(401);
  });
});

describe("password reset", () => {
  it("does not reveal whether an email exists", async () => {
    await makeUser("a@example.com");
    const a = await api("post", "/auth/forgot-password").send({ email: "a@example.com" });
    const b = await api("post", "/auth/forgot-password").send({ email: "ghost@example.com" });
    expect(a.status).toBe(200); expect(b.body).toEqual(a.body);
  });
  it("resets the password, revokes all sessions and makes the token single-use", async () => {
    await makeUser("a@example.com");
    const s = await loginAs("a@example.com");
    await api("post", "/auth/forgot-password").send({ email: "a@example.com" });
    const u = await User.findOne({ email: "a@example.com" }).select("+passwordReset");
    const raw = "r".repeat(43);
    u!.set("passwordReset", { tokenHash: sha256(raw), expiresAt: new Date(Date.now() + 60_000) }); await u!.save();
    expect((await api("post", "/auth/reset-password").send({ token: raw, password: "BrandNewPass99" })).status).toBe(200);
    expect((await api("post", "/auth/reset-password").send({ token: raw, password: "AnotherPass99" })).status).toBe(400);
    expect((await s.call("get", "/auth/me")).status).toBe(401);
    expect((await api("post", "/auth/login").send({ email: "a@example.com", password: "BrandNewPass99" })).status).toBe(200);
  });
  it("rejects an expired token", async () => {
    await makeUser("a@example.com");
    const u = await User.findOne({ email: "a@example.com" }).select("+passwordReset");
    const raw = "e".repeat(43);
    u!.set("passwordReset", { tokenHash: sha256(raw), expiresAt: new Date(Date.now() - 1000) }); await u!.save();
    expect((await api("post", "/auth/reset-password").send({ token: raw, password: "BrandNewPass99" })).status).toBe(400);
  });
});

describe("CSRF and origin protection", () => {
  it("blocks cookie-authenticated unsafe requests without a CSRF token", async () => {
    await makeUser("a@example.com");
    const s = await loginAs("a@example.com");
    const r = await s.call("post", "/auth/logout-all", undefined, { csrf: false });
    expect(r.status).toBe(403); expect(r.body.error.code).toBe("CSRF");
  });
  it("blocks a mismatched CSRF token", async () => {
    await makeUser("a@example.com");
    const s = await loginAs("a@example.com");
    const r = await request(app).post("/api/v1/auth/logout-all").set("Origin", ORIGIN).set("Cookie", cookieHeader(s.cookies)).set("x-csrf-token", "wrong");
    expect(r.status).toBe(403);
  });
  it("blocks requests from a disallowed Origin", async () => {
    const r = await request(app).post("/api/v1/auth/login").set("Origin", "https://evil.example").send({ email: "a@example.com", password: PASSWORD });
    expect(r.status).toBe(403); expect(r.body.error.code).toBe("BAD_ORIGIN");
  });
  it("accepts a valid CSRF token", async () => {
    await makeUser("a@example.com");
    const s = await loginAs("a@example.com");
    expect((await s.call("post", "/auth/logout-all")).status).toBe(200);
  });
});

describe("NoSQL injection", () => {
  it("rejects operator objects in login fields", async () => {
    await makeUser("a@example.com");
    const r = await api("post", "/auth/login").send({ email: { $gt: "" }, password: { $gt: "" } });
    expect(r.status).toBe(422);
  });
});
