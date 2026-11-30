import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, startDb, stopDb, clearDb, makeUser, loginAs, ORIGIN, PASSWORD } from "./helpers";
import { testOutbox, sendMail } from "../src/utils/mailer";
import { Lead } from "../src/models/Lead";
import { User } from "../src/models/User";

beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);
const post = (u: string) => request(app).post(`/api/v1${u}`).set("Origin", ORIGIN);

describe("hostile request bodies (previously returned 500)", () => {
  it("malformed JSON is a 400, not a server error", async () => {
    const r = await post("/auth/login").set("Content-Type", "application/json").send("{not json");
    expect(r.status).toBe(400); expect(r.body.error.code).toBe("INVALID_BODY"); expect(JSON.stringify(r.body)).not.toMatch(/SyntaxError|at |stack/);
  });
  it("oversized bodies are 413, with a tighter limit on unauthenticated endpoints", async () => {
    expect((await post("/auth/login").send({ email: "a@b.com", password: "x".repeat(20_000) })).status).toBe(413); // 16kb limit on /auth
    expect((await post("/leads/public").send({ message: "x".repeat(20_000) })).status).toBe(413);
    await makeUser("a@example.com", "admin"); const s = await loginAs("a@example.com");
    expect((await s.call("post", "/cms/blog", { title: "Long article", body: "word ".repeat(10_000) })).status).toBe(201); // ~50kb is fine for authenticated editors
    expect((await s.call("post", "/cms/blog", { title: "Too big", body: "x".repeat(200_000) })).status).toBe(413);
  });
  it("a huge array sent to a public endpoint is rejected cheaply (zod DoS advisory mitigation)", async () => {
    const r = await post("/leads/public").send({ tags: Array.from({ length: 60_000 }, () => 1) });
    expect(r.status).toBe(413); expect(await Lead.countDocuments()).toBe(0);
  });
  it("deeply nested JSON and unexpected types never cause a 500", async () => {
    let nested: any = {}; for (let i = 0; i < 2000; i++) nested = { a: nested };
    for (const body of [nested, [], "str", 123, null, { email: ["a"], password: { x: 1 } }]) { const r = await post("/auth/login").set("Content-Type", "application/json").send(JSON.stringify(body)); expect(r.status).toBeLessThan(500); }
  });
  it("every error response carries a request id and never a stack trace", async () => {
    const r = await post("/nope/at/all"); expect(r.status).toBe(404); expect(r.body.error.requestId).toBeTruthy(); expect(r.headers["x-request-id"]).toBe(r.body.error.requestId);
    expect(JSON.stringify(r.body)).not.toMatch(/node_modules|\.ts:\d+|stack/);
  });
  it("accepts a safe caller-supplied request id but rejects a hostile one", async () => {
    expect((await request(app).get("/api/v1/live").set("X-Request-Id", "trace-abc-12345")).headers["x-request-id"]).toBe("trace-abc-12345");
    const evil = (await request(app).get("/api/v1/live").set("X-Request-Id", "bad id with spaces <script>")).headers["x-request-id"]; expect(evil).not.toContain("<script>"); expect(evil).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("health endpoints", () => {
  it("liveness is always up; readiness pings the database", async () => {
    expect((await request(app).get("/api/v1/live")).body.data.status).toBe("live");
    const r = await request(app).get("/api/v1/ready"); expect(r.status).toBe(200); expect(r.body.data.status).toBe("ready");
  });
});

describe("response headers", () => {
  it("sets security headers and never advertises the framework", async () => {
    const r = await request(app).get("/api/v1/live");
    expect(r.headers["x-powered-by"]).toBeUndefined(); expect(r.headers["x-content-type-options"]).toBe("nosniff"); expect(r.headers["x-frame-options"]).toBeTruthy(); expect(r.headers["strict-transport-security"]).toBeTruthy(); expect(r.headers["content-security-policy"]).toBeTruthy();
  });
  it("authentication cookies are HTTP-only, with the refresh cookie scoped to the auth path", async () => {
    await makeUser("a@example.com"); const r = await post("/auth/login").send({ email: "a@example.com", password: PASSWORD });
    const cookies = r.headers["set-cookie"] as unknown as string[]; for (const c of cookies.filter((x) => /^wv_(at|rt|csrf)/.test(x))) expect(c).toMatch(/HttpOnly/i); expect(cookies.find((c) => c.startsWith("wv_rt"))).toMatch(/Path=\/api\/v1\/auth/);
    expect(cookies.every((c) => /SameSite=(Lax|Strict|None)/i.test(c))).toBe(true);
  });
  it("API responses to authenticated endpoints are not cached by shared caches", async () => {
    await makeUser("a@example.com", "admin"); const s = await loginAs("a@example.com"); const r = await s.call("get", "/analytics/dashboard"); expect(r.headers["cache-control"]).toMatch(/no-store/);
  });
});

describe("email header injection", () => {
  it("strips line breaks from subjects built from user input", async () => {
    testOutbox.length = 0; await sendMail("x@example.com", "New lead: Eve\r\nBcc: attacker@evil.com\nX-Evil: 1", "<p>hi</p>");
    expect(testOutbox[0].subject).not.toMatch(/[\r\n]/); expect(testOutbox[0].subject).toContain("Bcc: attacker@evil.com"); // present only as inert text in one line
  });
  it("a hostile name on the public form cannot inject headers into the admin notification", async () => {
    await makeUser("a@example.com", "admin"); testOutbox.length = 0;
    const r = await post("/leads/public").send({ fullName: "Eve\r\nBcc: attacker@evil.com", email: "eve@evil.com", country: "Canada", service: "technical-seo", consent: true, source: "contact" });
    expect(r.status).toBe(201); for (const m of testOutbox) expect(m.subject).not.toMatch(/[\r\n]/);
  });
});

describe("authentication hardening (regression)", () => {
  it("cookies from a deactivated user stop working immediately", async () => {
    await makeUser("boss@example.com", "admin"); const u = await makeUser("w@example.com", "manager"); const w = await loginAs("w@example.com"); const boss = await loginAs("boss@example.com");
    expect((await w.call("get", "/leads")).status).toBe(200); await boss.call("patch", `/users/${u.id}`, { status: "deactivated" }); expect((await w.call("get", "/leads")).status).toBe(401);
  });
  it("tampered or algorithm-none JWTs are rejected", async () => {
    await makeUser("a@example.com", "admin"); const s = await loginAs("a@example.com"); const at = s.cookies.find((c) => c.startsWith("wv_at="))!.slice(6);
    const [h, p, sig] = at.split("."); const none = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    for (const forged of [`${none}.${p}.`, `${h}.${p}.${sig.slice(0, -2)}xx`, `${h}.${Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p, "base64url").toString()), role: "super_admin" })).toString("base64url")}.${sig}`, "garbage"])
      expect((await request(app).get("/api/v1/leads").set("Origin", ORIGIN).set("Cookie", `wv_at=${forged}`)).status).toBe(401);
  });
  it("passwords are never stored or returned in plain text", async () => {
    await makeUser("a@example.com"); const u = await User.findOne({ email: "a@example.com" }).select("+passwordHash"); expect(u!.passwordHash).toMatch(/^\$2[aby]\$/); expect(u!.passwordHash).not.toContain(PASSWORD);
    const r = await post("/auth/login").send({ email: "a@example.com", password: PASSWORD }); expect(JSON.stringify(r.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
  });
});
