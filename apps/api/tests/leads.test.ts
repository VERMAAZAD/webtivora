import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, startDb, stopDb, clearDb, makeUser, loginAs, ORIGIN } from "./helpers";
import { Lead } from "../src/models/Lead";
import { LeadActivity } from "../src/models/LeadActivity";
import { Setting } from "../src/models/Setting";
import { ActivityLog } from "../src/models/ActivityLog";

beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);

const valid = (o: Record<string, unknown> = {}) => ({
  fullName: "Jane Buyer", email: "Jane@Acme-Corp.com", website: "acme-corp.com", company: "Acme Corp", country: "United States",
  industry: "SaaS", service: "technical-seo", challenge: "Our key pages are not being indexed by search engines at all.",
  consent: true, source: "free_seo_audit", tracking: { landingPage: "/free-seo-audit", utmSource: "google", utmMedium: "cpc", utmCampaign: "spring" }, ...o,
});
const submit = (b: object) => request(app).post("/api/v1/leads/public").set("Origin", ORIGIN).send(b);

describe("public lead capture", () => {
  it("creates a lead with reference, tracking, channel, score and email history", async () => {
    const r = await submit(valid());
    expect(r.status).toBe(201);
    expect(r.body.data.reference).toMatch(/^WV-\d{4}-[A-Z2-9]{6}$/);
    const l = await Lead.findOne({ reference: r.body.data.reference });
    expect(l?.email).toBe("jane@acme-corp.com");
    expect(l?.website).toBe("https://acme-corp.com");
    expect(l?.status).toBe("new");
    expect(l?.channel).toBe("paid_campaign");
    expect(l?.tracking?.utmCampaign).toBe("spring");
    expect(l?.consentAt).toBeTruthy();
    expect(l?.score?.total).toBe(l?.score?.breakdown?.filter((b) => b.met).reduce((n, b) => n + (b.points ?? 0), 0));
    expect(l?.score?.total).toBe(100); // every rule met
    expect(l?.priority).toBe("high");
    expect(await LeadActivity.countDocuments({ lead: l!._id, type: "email" })).toBe(2);
  });
  it("scores a sparse free-email lead lower and explains why", async () => {
    const r = await submit(valid({ email: "bob@gmail.com", website: "", company: "", industry: "", challenge: "", country: "Other" }));
    const l = await Lead.findOne({ reference: r.body.data.reference });
    expect(l!.score!.total).toBe(10); // only "selected a service"
    expect(l!.score!.breakdown!.find((b) => b.key === "businessEmail")?.met).toBe(false);
    expect(l?.priority).toBe("low");
  });
  it("ignores attempts to set staff-only fields (mass assignment)", async () => {
    const r = await submit(valid({ status: "won", priority: "low", assignedTo: "6afd7654cf09af3895e3414c", source: "manual", estimatedValue: { amount: 9e6, currency: "USD" } }));
    expect(r.status).toBe(422); // "manual" source is not a public source
    const r2 = await submit(valid({ status: "won", assignedTo: "6afd7654cf09af3895e3414c" }));
    const l = await Lead.findOne({ reference: r2.body.data.reference });
    expect(l?.status).toBe("new"); expect(l?.assignedTo).toBeUndefined();
  });
  it("silently discards honeypot submissions", async () => {
    const r = await submit(valid({ hp: "http://spam.example" }));
    expect(r.status).toBe(201);
    expect(await Lead.countDocuments()).toBe(0);
  });
  it("validates input", async () => {
    expect((await submit(valid({ email: "nope" }))).status).toBe(422);
    expect((await submit(valid({ consent: false }))).status).toBe(422);
    expect((await submit(valid({ website: "not a url" }))).status).toBe(422);
    expect((await submit(valid({ service: "hacking" }))).status).toBe(422);
    expect((await submit(valid({ email: { $ne: "" } }))).status).toBe(422);
  });
  it("merges a same-email same-service resubmission within 24h, flags other repeats", async () => {
    const a = await submit(valid()); const b = await submit(valid({ message: "Following up" }));
    expect(b.body.data.reference).toBe(a.body.data.reference);
    expect(await Lead.countDocuments()).toBe(1);
    expect(await LeadActivity.countDocuments({ type: "resubmitted" })).toBe(1);
    const c = await submit(valid({ service: "local-seo" }));
    expect(c.body.data.reference).not.toBe(a.body.data.reference);
    expect((await Lead.findOne({ reference: c.body.data.reference }))?.duplicateOf).toBeTruthy();
  });
  it("works for a logged-in staff member without a CSRF header", async () => {
    await makeUser("a@example.com", "admin"); const s = await loginAs("a@example.com");
    const r = await request(app).post("/api/v1/leads/public").set("Origin", ORIGIN).set("Cookie", s.cookies.join("; ")).send(valid());
    expect(r.status).toBe(201);
  });
  it("rejects a foreign Origin", async () => {
    expect((await request(app).post("/api/v1/leads/public").set("Origin", "https://evil.example").send(valid())).status).toBe(403);
  });
});

describe("CRM authorization", () => {
  it("anonymous 401, client 403, seo_specialist read-only, manager can write", async () => {
    await submit(valid());
    const lead = await Lead.findOne();
    expect((await request(app).get("/api/v1/leads").set("Origin", ORIGIN)).status).toBe(401);
    await makeUser("c@example.com", "client"); await makeUser("s@example.com", "seo_specialist"); await makeUser("m@example.com", "manager");
    expect((await (await loginAs("c@example.com")).call("get", "/leads")).status).toBe(403);
    const seo = await loginAs("s@example.com");
    expect((await seo.call("get", "/leads")).status).toBe(200);
    expect((await seo.call("patch", `/leads/${lead!.id}`, { status: "contacted" })).status).toBe(403);
    expect((await seo.call("post", `/leads/${lead!.id}/notes`, { body: "hi" })).status).toBe(403);
    expect((await (await loginAs("m@example.com")).call("patch", `/leads/${lead!.id}`, { status: "contacted" })).status).toBe(200);
  });
  it("requires a CSRF token for mutations", async () => {
    await submit(valid()); const lead = await Lead.findOne();
    await makeUser("m@example.com", "manager"); const m = await loginAs("m@example.com");
    expect((await m.call("patch", `/leads/${lead!.id}`, { status: "contacted" }, { csrf: false })).status).toBe(403);
  });
  it("returns 404 for malformed ids", async () => {
    await makeUser("m@example.com", "manager"); const m = await loginAs("m@example.com");
    expect((await m.call("get", "/leads/not-an-id")).status).toBe(404);
  });
});

describe("lead management", () => {
  async function setup() {
    for (const [i, e] of ["a@acme.com", "b@beta.io", "c@gamma.co"].entries())
      await submit(valid({ email: e, fullName: ["Alice Adams", "Bob Brown", "Cara Cole"][i], country: ["United States", "Canada", "Australia"][i], service: ["technical-seo", "local-seo", "geo-aeo"][i], website: "" }));
    await makeUser("m@example.com", "manager");
    return loginAs("m@example.com");
  }
  it("paginates, sorts, filters and searches", async () => {
    const m = await setup();
    const p = (await m.call("get", "/leads?limit=2&page=2&sort=fullName&order=asc")).body;
    expect(p.meta).toMatchObject({ page: 2, limit: 2, total: 3, pages: 2 }); expect(p.data).toHaveLength(1);
    expect((await m.call("get", "/leads?country=Canada")).body.data).toHaveLength(1);
    expect((await m.call("get", "/leads?service=geo-aeo")).body.data[0].fullName).toBe("Cara Cole");
    expect((await m.call("get", "/leads?q=bob")).body.data).toHaveLength(1);
    expect((await m.call("get", "/leads?status=won,lost")).body.data).toHaveLength(0);
    expect((await m.call("get", "/leads?sort=passwordHash")).status).toBe(422);
  });
  it("treats search text literally (no regex injection)", async () => {
    const m = await setup();
    const r = await m.call("get", "/leads?q=.*(");
    expect(r.status).toBe(200); expect(r.body.data).toHaveLength(0);
  });
  it("tracks changes: status, assignment, follow-up, value, with response time", async () => {
    const m = await setup(); const lead = await Lead.findOne({ fullName: "Alice Adams" });
    const staff = (await m.call("get", "/leads/assignees")).body.data; expect(staff.length).toBeGreaterThan(0);
    const when = new Date(Date.now() + 86400000).toISOString();
    const r = await m.call("patch", `/leads/${lead!.id}`, { status: "contacted", assignedTo: staff[0].id, followUpAt: when, estimatedValue: { amount: 1500, currency: "GBP" }, priority: "high" });
    expect(r.status).toBe(200);
    const after = await Lead.findById(lead!.id);
    expect(after).toMatchObject({ status: "contacted", priority: "high" });
    expect(after?.firstResponseAt).toBeTruthy();
    expect(after?.estimatedValue).toMatchObject({ amount: 1500, currency: "GBP" });
    const types = (await LeadActivity.find({ lead: lead!._id })).map((a) => a.type);
    expect(types).toEqual(expect.arrayContaining(["status_change", "assignment", "follow_up", "field_update"]));
    const d = (await m.call("get", `/leads/${lead!.id}`)).body.data;
    expect(d.activities.length).toBeGreaterThan(3); expect(d.lead.assignedTo.name).toBeTruthy();
  });
  it("only assigns to active staff, never to clients", async () => {
    const m = await setup(); const lead = await Lead.findOne(); const client = await makeUser("cl@example.com", "client");
    expect((await m.call("patch", `/leads/${lead!.id}`, { assignedTo: client.id })).status).toBe(400);
    expect((await m.call("patch", `/leads/${lead!.id}`, { assignedTo: "6afd7654cf09af3895e3414c" })).status).toBe(400);
  });
  it("rejects invalid updates", async () => {
    const m = await setup(); const lead = await Lead.findOne();
    expect((await m.call("patch", `/leads/${lead!.id}`, { status: "banana" })).status).toBe(422);
    expect((await m.call("patch", `/leads/${lead!.id}`, {})).status).toBe(422);
    expect((await m.call("patch", `/leads/${lead!.id}`, { estimatedValue: { amount: -5, currency: "USD" } })).status).toBe(422);
  });
  it("re-scores when contact fields change", async () => {
    const m = await setup(); const lead = await Lead.findOne({ fullName: "Alice Adams" });
    const before = lead!.score!.total!;
    await m.call("patch", `/leads/${lead!.id}`, { website: "alice-site.com" });
    expect((await Lead.findById(lead!.id))!.score!.total).toBe(before + 15);
  });
  it("adds notes and shows them in the activity history", async () => {
    const m = await setup(); const lead = await Lead.findOne();
    expect((await m.call("post", `/leads/${lead!.id}/notes`, { body: "Called, wants a proposal" })).status).toBe(201);
    expect((await m.call("post", `/leads/${lead!.id}/notes`, { body: "  " })).status).toBe(422);
    expect((await m.call("get", `/leads/${lead!.id}`)).body.data.activities.some((a: any) => a.type === "note")).toBe(true);
  });
  it("bulk status changes only affected leads and logs each", async () => {
    const m = await setup(); const ids = (await Lead.find()).map((l) => l.id);
    const r = await m.call("post", "/leads/bulk-status", { ids, status: "qualified" });
    expect(r.body.data.updated).toBe(3);
    expect(await Lead.countDocuments({ status: "qualified" })).toBe(3);
    expect((await m.call("post", "/leads/bulk-status", { ids, status: "qualified" })).body.data.updated).toBe(0);
    expect((await m.call("post", "/leads/bulk-status", { ids: [], status: "won" })).status).toBe(422);
  });
  it("kanban board groups leads by status with counts", async () => {
    const m = await setup(); const l = await Lead.findOne();
    await m.call("patch", `/leads/${l!.id}`, { status: "qualified" });
    const cols = (await m.call("get", "/leads/board")).body.data;
    expect(cols).toHaveLength(8);
    expect(cols.find((c: any) => c.status === "new").count).toBe(2);
    expect(cols.find((c: any) => c.status === "qualified").items).toHaveLength(1);
  });
  it("soft-deletes and hides from lists", async () => {
    const m = await setup(); const l = await Lead.findOne();
    expect((await m.call("delete", `/leads/${l!.id}`)).status).toBe(200);
    expect((await m.call("get", "/leads")).body.meta.total).toBe(2);
    expect((await m.call("get", `/leads/${l!.id}`)).status).toBe(404);
    expect(await Lead.countDocuments()).toBe(3); // still in the database
    expect(await ActivityLog.countDocuments({ action: "lead.deleted" })).toBe(1);
  });
  it("lets staff create a manual lead (no emails to the lead)", async () => {
    const m = await setup();
    const r = await m.call("post", "/leads", { fullName: "Walk In", email: "walkin@shop.com", country: "Canada", service: "local-seo" });
    expect(r.status).toBe(201); expect(r.body.data.source).toBe("manual");
    expect(await LeadActivity.countDocuments({ lead: r.body.data._id, type: "email" })).toBe(0);
  });
});

describe("CSV export", () => {
  it("exports with formula-injection protection and audit trail", async () => {
    await submit(valid({ fullName: "=HYPERLINK(\"http://evil\")", email: "x@acme.com" }));
    await makeUser("m@example.com", "manager"); const m = await loginAs("m@example.com");
    const r = await m.call("get", "/leads/export.csv");
    expect(r.status).toBe(200); expect(r.headers["content-type"]).toMatch(/text\/csv/);
    expect(r.text).toContain('"Reference","Created"'); expect(r.text).toContain(`"'=HYPERLINK`);
    expect(r.text).not.toMatch(/(^|,)"=HYPERLINK/);
    expect(await ActivityLog.countDocuments({ action: "lead.exported" })).toBe(1);
  });
});

describe("scoring rules", () => {
  it("only settings managers can change them; changes affect new leads", async () => {
    await makeUser("m@example.com", "manager"); await makeUser("a@example.com", "admin");
    const rules = (await (await loginAs("m@example.com")).call("get", "/leads/scoring-rules")).body.data;
    const next = rules.map((r: any) => (r.key === "website" ? { key: r.key, points: 0, enabled: false } : { key: r.key, points: r.points, enabled: r.enabled }));
    expect((await (await loginAs("m@example.com")).call("put", "/leads/scoring-rules", { rules: next })).status).toBe(403);
    expect((await (await loginAs("a@example.com")).call("put", "/leads/scoring-rules", { rules: next })).status).toBe(200);
    expect((await (await loginAs("a@example.com")).call("put", "/leads/scoring-rules", { rules: [{ key: "evil", points: 5, enabled: true }] })).status).toBe(400);
    const r = await submit(valid());
    const l = await Lead.findOne({ reference: r.body.data.reference });
    expect(l!.score!.max).toBe(85); expect(l!.score!.breakdown!.some((b) => b.key === "website")).toBe(false);
    expect(await Setting.countDocuments({ key: "lead_scoring" })).toBe(1);
  });
});
