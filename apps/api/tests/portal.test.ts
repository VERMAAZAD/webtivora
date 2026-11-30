import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, startDb, stopDb, clearDb, makeUser, loginAs, ORIGIN } from "./helpers";
import { Client } from "../src/models/Client";
import { Project } from "../src/models/Project";
import { Milestone } from "../src/models/Milestone";
import { Task } from "../src/models/Task";
import { ProjectUpdate } from "../src/models/ProjectUpdate";
import { Conversation } from "../src/models/Conversation";
import { Message } from "../src/models/Message";
import { SupportTicket } from "../src/models/SupportTicket";
import { Notification } from "../src/models/Notification";
import { User } from "../src/models/User";

beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);

async function world() {
  const admin = await makeUser("admin@wv.com", "admin"), manager = await makeUser("mgr@wv.com", "manager"), seo = await makeUser("seo@wv.com", "seo_specialist");
  const A = await Client.create({ name: "Alpha Ltd", notes: "INTERNAL: alpha is difficult" }), B = await Client.create({ name: "Beta Inc", notes: "INTERNAL: beta pays late" });
  const ua = await makeUser("ua@alpha.com", "client", { client: A._id }), ua2 = await makeUser("ua2@alpha.com", "client", { client: A._id }), ub = await makeUser("ub@beta.com", "client", { client: B._id });
  const pA = await Project.create({ client: A._id, name: "Alpha SEO", status: "in_progress", team: [seo._id], scope: "alpha scope" }), pB = await Project.create({ client: B._id, name: "Beta SEO", status: "in_progress" });
  await Milestone.create([{ project: pA._id, title: "A milestone", status: "completed" }, { project: pB._id, title: "B milestone" }]);
  const tA1 = await Task.create({ project: pA._id, title: "A visible todo", clientVisible: true }), tA2 = await Task.create({ project: pA._id, title: "A visible done", clientVisible: true, status: "done" });
  await Task.create({ project: pA._id, title: "INTERNAL ONLY A", clientVisible: false }); await Task.create({ project: pB._id, title: "B visible", clientVisible: true });
  await ProjectUpdate.create([{ project: pA._id, body: "visible A", clientVisible: true }, { project: pA._id, body: "secret A note", clientVisible: false }, { project: pB._id, body: "visible B", clientVisible: true }]);
  const cA = await Conversation.create({ client: A._id, subject: "A thread" }), cB = await Conversation.create({ client: B._id, subject: "B thread" });
  await Message.create([{ conversation: cA._id, sender: admin._id, senderRole: "staff", body: "hello A" }, { conversation: cB._id, sender: admin._id, senderRole: "staff", body: "hello B" }]);
  const tkA = await SupportTicket.create({ reference: "TK-A", client: A._id, subject: "A ticket", category: "general", replies: [{ author: ua._id, authorRole: "client", body: "A question" }, { author: admin._id, authorRole: "staff", body: "internal note A", internal: true }, { author: admin._id, authorRole: "staff", body: "public answer A" }] });
  const tkB = await SupportTicket.create({ reference: "TK-B", client: B._id, subject: "B ticket", category: "general", replies: [{ author: ub._id, authorRole: "client", body: "B question" }] });
  return { admin, manager, seo, A, B, ua, ua2, ub, pA, pB, tA1, tA2, cA, cB, tkA, tkB };
}
const as = (email: string) => loginAs(email);

describe("client data isolation (the core security property)", () => {
  it("lists only the caller's own projects, with no internal fields", async () => {
    await world(); const r = await (await as("ua@alpha.com")).call("get", "/portal/projects");
    expect(r.status).toBe(200); expect(r.body.data.map((p: any) => p.name)).toEqual(["Alpha SEO"]);
    const flat = JSON.stringify(r.body); for (const leak of ["team", "createdBy", "client\":", "Beta"]) expect(flat).not.toContain(leak);
  });
  it("returns 404 (not 403) for another company's project, and for malformed ids", async () => {
    const w = await world(); const a = await as("ua@alpha.com");
    expect((await a.call("get", `/portal/projects/${w.pB._id}`)).status).toBe(404);
    expect((await a.call("get", "/portal/projects/not-an-id")).status).toBe(404);
    expect((await a.call("get", `/portal/projects/${w.pA._id}`)).status).toBe(200);
  });
  it("hides non-client-visible tasks and internal project notes", async () => {
    const w = await world(); const a = await as("ua@alpha.com");
    const d = (await a.call("get", `/portal/projects/${w.pA._id}`)).body.data;
    expect(d.tasks.map((t: any) => t.title).sort()).toEqual(["A visible done", "A visible todo"]);
    expect(d.updates.map((u: any) => u.body)).toEqual(["visible A"]);
    expect(JSON.stringify(d)).not.toMatch(/INTERNAL ONLY|secret A note|alpha is difficult/);
    expect(d.project.progress).toBe(50); // 1 of 2 visible tasks done; hidden task not counted
    const tasks = (await a.call("get", "/portal/tasks")).body.data; expect(tasks).toHaveLength(2);
  });
  it("cannot list another company's tasks via the project filter", async () => {
    const w = await world(); const a = await as("ua@alpha.com");
    expect((await a.call("get", `/portal/tasks?project=${w.pB._id}`)).status).toBe(404);
  });
  it("two users of the same company share data; other company's user does not", async () => {
    const w = await world();
    expect((await (await as("ua2@alpha.com")).call("get", `/portal/projects/${w.pA._id}`)).status).toBe(200);
    expect((await (await as("ub@beta.com")).call("get", `/portal/projects/${w.pA._id}`)).status).toBe(404);
  });
  it("ignores any client id supplied by the caller", async () => {
    const w = await world(); const a = await as("ua@alpha.com");
    const t = await a.call("post", `/portal/tickets?client=${w.B._id}`, { client: String(w.B._id), subject: "Sneaky", category: "general", priority: "high", body: "hi" });
    expect(t.status).toBe(201);
    expect((await SupportTicket.findOne({ subject: "Sneaky" }))!.client.toString()).toBe(w.A._id.toString());
    const c = await a.call("post", "/portal/conversations", { client: String(w.B._id), subject: "Sneaky thread", body: "hi" });
    expect((await Conversation.findById(c.body.data._id))!.client.toString()).toBe(w.A._id.toString());
    expect((await a.call("get", `/portal/overview?client=${w.B._id}`)).body.data.activeProjects).toBe(1);
  });
  it("cannot attach a conversation to another company's project", async () => {
    const w = await world();
    expect((await (await as("ua@alpha.com")).call("post", "/portal/conversations", { subject: "Valid subject", body: "Valid body", project: String(w.pB._id) })).status).toBe(404);
  });
  it("cannot read or write another company's conversations", async () => {
    const w = await world(); const a = await as("ua@alpha.com");
    expect((await a.call("get", `/portal/conversations/${w.cB._id}`)).status).toBe(404);
    expect((await a.call("post", `/portal/conversations/${w.cB._id}/messages`, { body: "intrude" })).status).toBe(404);
    expect(await Message.countDocuments({ conversation: w.cB._id })).toBe(1);
    expect((await a.call("get", "/portal/conversations")).body.data.map((c: any) => c.subject)).toEqual(["A thread"]);
  });
  it("cannot read or reply to another company's tickets; internal replies stay hidden", async () => {
    const w = await world(); const a = await as("ua@alpha.com");
    expect((await a.call("get", `/portal/tickets/${w.tkB._id}`)).status).toBe(404);
    expect((await a.call("post", `/portal/tickets/${w.tkB._id}/replies`, { body: "intrude" })).status).toBe(404);
    const t = (await a.call("get", `/portal/tickets/${w.tkA._id}`)).body.data;
    expect(t.replies.map((r: any) => r.body)).toEqual(["A question", "public answer A"]);
    expect(JSON.stringify(t)).not.toContain("internal note A");
    expect((await a.call("get", "/portal/tickets")).body.data.map((x: any) => x.reference)).toEqual(["TK-A"]);
  });
  it("never exposes internal client notes", async () => {
    await world(); const a = await as("ua@alpha.com");
    for (const u of ["/portal/overview", "/portal/projects", "/portal/tasks", "/portal/conversations", "/portal/tickets"]) expect(JSON.stringify((await a.call("get", u)).body)).not.toMatch(/INTERNAL:|difficult|pays late/);
  });
  it("a self-registered account with no company sees nothing", async () => {
    await world(); await makeUser("lone@x.com", "client"); const l = await as("lone@x.com");
    const r = await l.call("get", "/portal/projects"); expect(r.status).toBe(403); expect(r.body.error.code).toBe("NO_COMPANY");
  });
  it("blocks the portal when the company is inactive", async () => {
    const w = await world(); await Client.updateOne({ _id: w.A._id }, { status: "inactive" });
    const r = await (await as("ua@alpha.com")).call("get", "/portal/overview"); expect(r.status).toBe(403); expect(r.body.error.code).toBe("COMPANY_INACTIVE");
  });
  it("staff cannot use the portal, and clients cannot use staff APIs", async () => {
    const w = await world();
    expect((await (await as("admin@wv.com")).call("get", "/portal/overview")).status).toBe(403);
    const a = await as("ua@alpha.com");
    for (const u of ["/clients", "/projects", `/projects/${w.pA._id}`, "/tasks", "/conversations", "/support-tickets", "/leads", "/users", "/analytics/dashboard"]) expect((await a.call("get", u)).status).toBe(403);
    expect((await a.call("post", "/projects", { client: String(w.A._id), name: "Mine now" })).status).toBe(403);
    expect((await a.call("patch", `/clients/${w.A._id}`, { status: "archived" })).status).toBe(403);
  });
  it("anonymous requests get 401 everywhere", async () => {
    const w = await world();
    for (const u of ["/portal/overview", `/portal/projects/${w.pA._id}`, "/notifications"]) expect((await request(app).get(`/api/v1${u}`).set("Origin", ORIGIN)).status).toBe(401);
  });
  it("portal mutations require a CSRF token", async () => {
    await world(); const a = await as("ua@alpha.com");
    expect((await a.call("post", "/portal/tickets", { subject: "x", category: "general", priority: "low", body: "y" }, { csrf: false })).status).toBe(403);
  });
  it("account updates cannot change role, email or company", async () => {
    const w = await world(); const a = await as("ua@alpha.com");
    const r = await a.call("patch", "/portal/account", { name: "New Name", role: "super_admin", email: "evil@x.com", client: String(w.B._id) });
    expect(r.status).toBe(200);
    const u = (await User.findOne({ _id: w.ua._id }))!; expect(u).toMatchObject({ name: "New Name", role: "client", email: "ua@alpha.com" }); expect(u.client!.toString()).toBe(w.A._id.toString());
  });
});

describe("portal features", () => {
  it("overview aggregates the caller's own data", async () => {
    await world(); const o = (await (await as("ua@alpha.com")).call("get", "/portal/overview")).body.data;
    expect(o).toMatchObject({ activeProjects: 1, completedProjects: 0, pendingTasks: 1, completedTasks: 1, openTickets: 1, unreadMessages: 1, averageCompletion: 50 });
    expect(o.recentUpdates).toHaveLength(1);
  });
  it("opening a thread marks staff messages read; client replies notify staff only", async () => {
    const w = await world(); const a = await as("ua@alpha.com");
    const d = (await a.call("get", `/portal/conversations/${w.cA._id}`)).body.data; expect(d.messages).toHaveLength(1);
    expect((await a.call("get", "/portal/overview")).body.data.unreadMessages).toBe(0);
    await a.call("post", `/portal/conversations/${w.cA._id}/messages`, { body: "thanks" });
    expect(await Notification.countDocuments({ user: w.admin._id, type: "new_message" })).toBe(1);
    expect(await Notification.countDocuments({ user: w.ua._id })).toBe(0); expect(await Notification.countDocuments({ user: w.seo._id })).toBe(0);
  });
  it("a client reply reopens a resolved ticket; closed tickets reject replies", async () => {
    const w = await world(); const a = await as("ua@alpha.com");
    await SupportTicket.updateOne({ _id: w.tkA._id }, { status: "resolved" });
    expect((await a.call("post", `/portal/tickets/${w.tkA._id}/replies`, { body: "still broken" })).status).toBe(200);
    expect((await SupportTicket.findById(w.tkA._id))!.status).toBe("open");
    await SupportTicket.updateOne({ _id: w.tkA._id }, { status: "closed" });
    expect((await a.call("post", `/portal/tickets/${w.tkA._id}/replies`, { body: "again" })).status).toBe(409);
  });
  it("validates ticket and message payloads", async () => {
    const w = await world(); const a = await as("ua@alpha.com");
    expect((await a.call("post", "/portal/tickets", { subject: "x", category: "nope", priority: "low", body: "y" })).status).toBe(422);
    expect((await a.call("post", `/portal/conversations/${w.cA._id}/messages`, { body: "   " })).status).toBe(422);
  });
  it("closure request notifies staff and is audited, nothing is deleted", async () => {
    const w = await world(); expect((await (await as("ua@alpha.com")).call("post", "/portal/account/closure-request")).status).toBe(200);
    expect(await Notification.countDocuments({ user: w.admin._id, type: "account_closure_requested" })).toBe(1); expect(await User.countDocuments({ _id: w.ua._id })).toBe(1);
  });
  it("change password needs the current password and signs out other devices", async () => {
    await world(); const a1 = await as("ua@alpha.com"), a2 = await as("ua@alpha.com");
    expect((await a1.call("post", "/auth/change-password", { currentPassword: "WrongPass999", newPassword: "BrandNewPass99" })).status).toBe(400);
    expect((await a1.call("post", "/auth/change-password", { currentPassword: "CorrectHorse42", newPassword: "short" })).status).toBe(422);
    expect((await a1.call("post", "/auth/change-password", { currentPassword: "CorrectHorse42", newPassword: "BrandNewPass99" })).status).toBe(200);
    expect((await a1.call("get", "/auth/me")).status).toBe(200); expect((await a2.call("get", "/auth/me")).status).toBe(401);
  });
});

describe("staff: clients, conversion, invitations", () => {
  const lead = (o = {}) => import("../src/models/Lead").then(({ Lead }) => Lead.create({ reference: `WV-${Math.random()}`, fullName: "Pat Lead", email: "pat@lead.com", company: "Lead Co", source: "contact", country: "Canada", service: "local-seo", status: "qualified", ...o }));
  it("converts a qualified lead to a client and optionally invites the contact", async () => {
    const w = await world(); const l = await lead(); const m = await as("mgr@wv.com");
    const r = await m.call("post", `/clients/from-lead/${l._id}`, { invite: true });
    expect(r.status).toBe(201); expect(r.body.data.client.name).toBe("Lead Co"); expect(r.body.data.invitation.sent).toBe(true);
    const u = await User.findOne({ email: "pat@lead.com" }); expect(u).toMatchObject({ role: "client" }); expect(u!.client!.toString()).toBe(r.body.data.client._id);
    const { Lead } = await import("../src/models/Lead"); expect((await Lead.findById(l._id))).toMatchObject({ status: "won" });
    expect((await m.call("post", `/clients/from-lead/${l._id}`, { invite: false })).status).toBe(409);
    void w;
  });
  it("refuses to convert unqualified or lost leads", async () => {
    await world(); const m = await as("mgr@wv.com");
    for (const status of ["new", "lost", "contacted"]) expect((await m.call("post", `/clients/from-lead/${(await lead({ status, email: `${status}@x.com` }))._id}`, { invite: false })).status).toBe(409);
  });
  it("invite: creates a client user bound to that company; rejects existing emails", async () => {
    const w = await world(); const m = await as("mgr@wv.com");
    const r = await m.call("post", `/clients/${w.A._id}/invite`, { name: "New Person", email: "new@alpha.com" });
    expect(r.status).toBe(201); expect((await User.findOne({ email: "new@alpha.com" }))!.client!.toString()).toBe(w.A._id.toString());
    expect((await m.call("post", `/clients/${w.A._id}/invite`, { name: "Dup", email: "ua@alpha.com" })).status).toBe(409);
  });
  it("RBAC: seo_specialist reads clients but cannot create or invite; manager can", async () => {
    const w = await world(); const s = await as("seo@wv.com");
    expect((await s.call("get", "/clients")).status).toBe(200);
    expect((await s.call("post", "/clients", { name: "Nope Co" })).status).toBe(403);
    expect((await s.call("post", `/clients/${w.A._id}/invite`, { name: "X Y", email: "x@y.com" })).status).toBe(403);
    expect((await (await as("mgr@wv.com")).call("post", "/clients", { name: "Fresh Co", website: "fresh.co" })).status).toBe(201);
  });
  it("deactivating a company's user blocks them immediately", async () => {
    const w = await world(); const a = await as("ua@alpha.com"); const ad = await as("admin@wv.com");
    await ad.call("patch", `/users/${w.ua._id}`, { status: "deactivated" });
    expect((await a.call("get", "/portal/overview")).status).toBe(401);
  });
});

describe("staff: projects, tasks and notifications", () => {
  it("creates a project for an active client and notifies only that company's users", async () => {
    const w = await world(); const m = await as("mgr@wv.com");
    const r = await m.call("post", "/projects", { client: String(w.A._id), name: "Audit 2026", team: [String(w.seo._id)] });
    expect(r.status).toBe(201);
    expect(await Notification.countDocuments({ user: w.ua._id, type: "project_created" })).toBe(1); expect(await Notification.countDocuments({ user: w.ua2._id, type: "project_created" })).toBe(1);
    expect(await Notification.countDocuments({ user: w.ub._id })).toBe(0);
    expect((await m.call("post", "/projects", { client: String(w.A._id), name: "Bad team", team: [String(w.ua._id)] })).status).toBe(400); // clients cannot be team members
    expect((await m.call("post", "/projects", { client: "6afd7654cf09af3895e3414c", name: "Ghost" })).status).toBe(400);
  });
  it("client-visible updates notify the client; internal notes do not", async () => {
    const w = await world(); const m = await as("mgr@wv.com");
    await m.call("post", `/projects/${w.pA._id}/updates`, { body: "Internal only", clientVisible: false });
    expect(await Notification.countDocuments({ user: w.ua._id })).toBe(0);
    await m.call("post", `/projects/${w.pA._id}/updates`, { body: "Great news", clientVisible: true });
    expect(await Notification.countDocuments({ user: w.ua._id, type: "project_update" })).toBe(1); expect(await Notification.countDocuments({ user: w.ub._id })).toBe(0);
  });
  it("assigns tasks only to active staff, notifies the assignee, tracks completion", async () => {
    const w = await world(); const m = await as("mgr@wv.com");
    expect((await m.call("post", "/tasks", { project: String(w.pA._id), title: "Bad assign", assignee: String(w.ua._id) })).status).toBe(400);
    const t = await m.call("post", "/tasks", { project: String(w.pA._id), title: "Fix sitemap", assignee: String(w.seo._id), clientVisible: true });
    expect(t.status).toBe(201); expect(await Notification.countDocuments({ user: w.seo._id, type: "task_assigned" })).toBe(1);
    await m.call("patch", `/tasks/${t.body.data._id}`, { status: "done" });
    expect((await Task.findById(t.body.data._id))!.completedAt).toBeTruthy(); expect(await Notification.countDocuments({ user: w.ua._id, type: "task_completed" })).toBe(1);
  });
  it("milestones and soft-deleted projects", async () => {
    const w = await world(); const m = await as("mgr@wv.com");
    const ms = await m.call("post", `/projects/${w.pA._id}/milestones`, { title: "Launch", dueDate: "2026-12-01" }); expect(ms.status).toBe(201);
    expect((await m.call("patch", `/projects/${w.pB._id}/milestones/${ms.body.data._id}`, { status: "completed" })).status).toBe(404); // wrong project
    await m.call("delete", `/projects/${w.pA._id}`);
    expect((await (await as("ua@alpha.com")).call("get", `/portal/projects/${w.pA._id}`)).status).toBe(404);
    expect((await m.call("get", "/projects")).body.data.map((p: any) => p.name)).toEqual(["Beta SEO"]);
  });
  it("staff reply notifies the client and increments their unread count; internal ticket notes do not", async () => {
    const w = await world(); const m = await as("mgr@wv.com");
    await m.call("post", `/conversations/${w.cA._id}/messages`, { body: "Following up" });
    expect((await (await as("ua@alpha.com")).call("get", "/portal/overview")).body.data.unreadMessages).toBe(2);
    await m.call("post", `/support-tickets/${w.tkA._id}/replies`, { body: "just between us", internal: true });
    expect(await Notification.countDocuments({ user: w.ua._id, type: "ticket_updated" })).toBe(0);
    await m.call("post", `/support-tickets/${w.tkA._id}/replies`, { body: "visible reply" });
    expect(await Notification.countDocuments({ user: w.ua._id, type: "ticket_updated" })).toBe(1);
    const full = (await m.call("get", `/support-tickets/${w.tkA._id}`)).body.data; expect(full.replies.some((r: any) => r.internal)).toBe(true);
  });
  it("notifications are private: list, mark read, cannot touch someone else's", async () => {
    const w = await world(); await Notification.create([{ user: w.ua._id, type: "x", title: "for ua" }, { user: w.ub._id, type: "x", title: "for ub" }]);
    const a = await as("ua@alpha.com"); const list = (await a.call("get", "/notifications")).body;
    expect(list.data.map((n: any) => n.title)).toEqual(["for ua"]); expect(list.meta.unreadCount).toBe(1);
    const other = await Notification.findOne({ title: "for ub" });
    expect((await a.call("post", `/notifications/${other!._id}/read`)).status).toBe(404); expect((await Notification.findById(other!._id))!.readAt).toBeUndefined();
    expect((await a.call("post", "/notifications/read-all")).status).toBe(200); expect((await a.call("get", "/notifications")).body.meta.unreadCount).toBe(0);
    expect((await Notification.findById(other!._id))!.readAt).toBeUndefined();
  });
});
