import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { startDb, stopDb, clearDb, makeUser, loginAs } from "./helpers";
import { User } from "../src/models/User";
import { ActivityLog } from "../src/models/ActivityLog";

beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);

describe("authorization on /users (enforced server-side)", () => {
  it("anonymous -> 401", async () => {
    const { app, ORIGIN } = await import("./helpers");
    const request = (await import("supertest")).default;
    expect((await request(app).get("/api/v1/users").set("Origin", ORIGIN)).status).toBe(401);
  });
  it("client and seo_specialist -> 403 on user management", async () => {
    await makeUser("c@example.com", "client"); await makeUser("s@example.com", "seo_specialist");
    for (const e of ["c@example.com", "s@example.com"]) {
      const s = await loginAs(e);
      expect((await s.call("get", "/users")).status).toBe(403);
      expect((await s.call("post", "/users/invite", { name: "X Y", email: "x@example.com", role: "client" })).status).toBe(403);
    }
  });
  it("manager cannot list or manage users", async () => {
    await makeUser("m@example.com", "manager");
    const s = await loginAs("m@example.com");
    expect((await s.call("get", "/users")).status).toBe(403);
    expect((await s.call("post", "/users/invite", { name: "X Y", email: "x@example.com", role: "client" })).status).toBe(403);
  });
});

describe("user management rules", () => {
  it("admin can invite lower roles but not admin or super_admin", async () => {
    await makeUser("a@example.com", "admin");
    const s = await loginAs("a@example.com");
    const ok = await s.call("post", "/users/invite", { name: "New Manager", email: "nm@example.com", role: "manager" });
    expect(ok.status).toBe(201);
    expect((await User.findOne({ email: "nm@example.com" }))?.emailVerifiedAt).toBeFalsy(); // verified only after they set a password
    expect((await s.call("post", "/users/invite", { name: "Evil Admin", email: "ea@example.com", role: "admin" })).status).toBe(403);
    expect((await s.call("post", "/users/invite", { name: "Evil Root", email: "er@example.com", role: "super_admin" })).status).toBe(403);
  });
  it("admin cannot modify a super_admin or themselves", async () => {
    const root = await makeUser("root@example.com", "super_admin"); const adm = await makeUser("a@example.com", "admin");
    const s = await loginAs("a@example.com");
    expect((await s.call("patch", `/users/${root.id}`, { status: "deactivated" })).status).toBe(403);
    expect((await s.call("patch", `/users/${adm.id}`, { role: "super_admin" })).status).toBe(403);
  });
  it("deactivation blocks the user immediately and kills their sessions", async () => {
    await makeUser("a@example.com", "admin"); const m = await makeUser("m@example.com", "manager");
    const admin = await loginAs("a@example.com"); const mgr = await loginAs("m@example.com");
    expect((await mgr.call("get", "/auth/me")).status).toBe(200);
    expect((await admin.call("patch", `/users/${m.id}`, { status: "deactivated" })).status).toBe(200);
    expect((await mgr.call("get", "/auth/me")).status).toBe(401);
    const again = await loginAs("m@example.com");
    expect(again.res.status).toBe(403);
    expect(await ActivityLog.countDocuments({ action: "user.updated" })).toBe(1);
  });
  it("role change takes effect at once (old session revoked)", async () => {
    await makeUser("a@example.com", "admin"); const m = await makeUser("m@example.com", "manager");
    const admin = await loginAs("a@example.com"); const mgr = await loginAs("m@example.com");
    await admin.call("patch", `/users/${m.id}`, { role: "client" });
    expect((await mgr.call("get", "/auth/me")).status).toBe(401);
    expect((await (await loginAs("m@example.com")).call("get", "/users")).status).toBe(403);
  });
  it("validates payloads", async () => {
    await makeUser("a@example.com", "admin");
    const s = await loginAs("a@example.com");
    expect((await s.call("post", "/users/invite", { name: "X", email: "bad", role: "root" })).status).toBe(422);
  });
});
