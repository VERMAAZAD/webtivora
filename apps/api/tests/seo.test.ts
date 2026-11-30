import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { startDb, stopDb, clearDb, makeUser, loginAs } from "./helpers";
import { Client } from "../src/models/Client";
import { Project } from "../src/models/Project";
import { SEOAudit } from "../src/models/SEOAudit";
import { SEOIssue } from "../src/models/SEOIssue";
import { Notification } from "../src/models/Notification";

// Extracts real text from the generated PDF (pdf-parse v2 API) so we assert on what a reader would actually see.
async function pdfParse(b: Buffer): Promise<{ text: string; numpages: number }> {
  const { PDFParse } = (await import("pdf-parse" as string)) as any;
  const parser = new PDFParse({ data: new Uint8Array(b) }); const r = await parser.getText(); await parser.destroy?.();
  return { text: r.text as string, numpages: r.total as number };
}
const bin = (res: any, cb: any) => { const d: Buffer[] = []; res.on("data", (c: Buffer) => d.push(c)); res.on("end", () => cb(null, Buffer.concat(d))); };
beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);

async function world() {
  const admin = await makeUser("admin@wv.com", "admin"), manager = await makeUser("mgr@wv.com", "manager"), seo = await makeUser("seo@wv.com", "seo_specialist");
  const A = await Client.create({ name: "Alpha Ltd" }), B = await Client.create({ name: "Beta Inc" });
  const ua = await makeUser("ua@alpha.com", "client", { client: A._id }), ua2 = await makeUser("ua2@alpha.com", "client", { client: A._id }), ub = await makeUser("ub@beta.com", "client", { client: B._id });
  const pB = await Project.create({ client: B._id, name: "Beta project" });
  return { admin, manager, seo, A, B, ua, ua2, ub, pB };
}
const issue = (o: object = {}) => ({ title: "Redirect chains on category pages", category: "technical_seo", severity: "high", description: "Long chains slow crawling.", affectedUrl: "https://alpha.com/shoes", evidence: "3 hops measured", recommendation: "Point links to the final URL.", ...o });
async function draftAudit(w: Awaited<ReturnType<typeof world>>) {
  const s = await loginAs("seo@wv.com");
  const a = (await s.call("post", "/seo-audits", { client: String(w.A._id), title: "Alpha Technical Audit", summary: "Overall the site is healthy but crawl waste is high." })).body.data;
  const add = async (o: object) => (await s.call("post", `/seo-audits/${a._id}/issues`, issue(o))).body.data;
  const crit = await add({ title: "VISIBLE-CRITICAL robots.txt blocks /shop", severity: "critical", category: "crawlability", clientVisible: true });
  const hidden = await add({ title: "INTERNAL-HIDDEN-FINDING client dev is slow", severity: "high", clientVisible: false });
  const low = await add({ title: "VISIBLE-LOW alt text missing", severity: "low", category: "on_page_seo", clientVisible: true, status: "fixed" });
  return { s, a, crit, hidden, low };
}

describe("authorization", () => {
  it("anonymous 401, client 403, manager read-only, seo_specialist and admin can write", async () => {
    const w = await world(); const ua = await loginAs("ua@alpha.com"), m = await loginAs("mgr@wv.com"), s = await loginAs("seo@wv.com");
    expect((await ua.call("get", "/seo-audits")).status).toBe(403); expect((await ua.call("post", "/seo-audits", { client: String(w.A._id), title: "Mine now" })).status).toBe(403);
    expect((await m.call("get", "/seo-audits")).status).toBe(200); expect((await m.call("post", "/seo-audits", { client: String(w.A._id), title: "Manager audit" })).status).toBe(403);
    expect((await s.call("post", "/seo-audits", { client: String(w.A._id), title: "Specialist audit" })).status).toBe(201);
    expect((await (await loginAs("admin@wv.com")).call("post", "/seo-audits", { client: String(w.A._id), title: "Admin audit" })).status).toBe(201);
  });
  it("mutations need a CSRF token", async () => {
    const w = await world(); const s = await loginAs("seo@wv.com");
    expect((await s.call("post", "/seo-audits", { client: String(w.A._id), title: "No csrf" }, { csrf: false })).status).toBe(403);
  });
});

describe("validation", () => {
  it("rejects bad clients, foreign projects and bad findings", async () => {
    const w = await world(); const s = await loginAs("seo@wv.com");
    expect((await s.call("post", "/seo-audits", { client: "6afd7654cf09af3895e3414c", title: "Ghost client" })).status).toBe(400);
    expect((await s.call("post", "/seo-audits", { client: String(w.A._id), title: "Wrong project", project: String(w.pB._id) })).status).toBe(400);
    expect((await s.call("post", "/seo-audits", { client: String(w.A._id), title: "xy" })).status).toBe(422);
    const a = (await s.call("post", "/seo-audits", { client: String(w.A._id), title: "Valid audit" })).body.data;
    for (const bad of [{ category: "magic" }, { severity: "catastrophic" }, { affectedUrl: "not a url" }, { status: "done" }, { title: "ab" }]) expect((await s.call("post", `/seo-audits/${a._id}/issues`, issue(bad))).status).toBe(422);
    expect((await s.call("post", `/seo-audits/${a._id}/issues`, issue({ affectedUrl: "/relative/path" }))).status).toBe(201);
    expect((await s.call("post", `/seo-audits/${a._id}/issues`, issue({ assignedTo: String(w.ua._id) }))).status).toBe(400); // clients cannot be assignees
    expect((await s.call("get", "/seo-audits/not-an-id")).status).toBe(404);
  });
  it("findings default to hidden from the client", async () => {
    const w = await world(); const s = await loginAs("seo@wv.com");
    const a = (await s.call("post", "/seo-audits", { client: String(w.A._id), title: "Default visibility" })).body.data;
    const i = (await s.call("post", `/seo-audits/${a._id}/issues`, issue())).body.data; expect(i.clientVisible).toBe(false);
  });
});

describe("publishing and client access", () => {
  it("drafts are invisible to clients (list, detail, PDF)", async () => {
    const w = await world(); const { a } = await draftAudit(w); const c = await loginAs("ua@alpha.com");
    expect((await c.call("get", "/portal/seo/audits")).body.data).toEqual([]);
    expect((await c.call("get", `/portal/seo/audits/${a._id}`)).status).toBe(404);
    expect((await c.call("get", `/portal/seo/audits/${a._id}/report.pdf`)).status).toBe(404);
  });
  it("after publishing, the client sees only visible findings and no internal fields", async () => {
    const w = await world(); const { s, a, hidden } = await draftAudit(w);
    const pub = (await s.call("post", `/seo-audits/${a._id}/publish`)).body.data; expect(pub).toMatchObject({ total: 3, visible: 2, alreadyPublished: false });
    const c = await loginAs("ua@alpha.com"); const d = (await c.call("get", `/portal/seo/audits/${a._id}`)).body.data;
    expect(d.issues.map((i: any) => i.severity)).toEqual(["critical", "low"]);
    const flat = JSON.stringify(d); for (const leak of ["INTERNAL-HIDDEN", "assignedTo", "clientVisible", String(hidden._id)]) expect(flat).not.toContain(leak);
    expect(d.summary).toMatchObject({ total: 2, resolved: 1, open: 1, resolutionRate: 50 });
    const list = (await c.call("get", "/portal/seo/audits")).body.data; expect(list).toHaveLength(1); expect(list[0].summary_counts.total).toBe(2);
  });
  it("another company cannot see it at all", async () => {
    const w = await world(); const { s, a } = await draftAudit(w); await s.call("post", `/seo-audits/${a._id}/publish`);
    const b = await loginAs("ub@beta.com");
    expect((await b.call("get", "/portal/seo/audits")).body.data).toEqual([]);
    for (const u of [`/portal/seo/audits/${a._id}`, `/portal/seo/audits/${a._id}/report.pdf`]) expect((await b.call("get", u)).status).toBe(404);
  });
  it("unpublish and soft delete remove client access immediately", async () => {
    const w = await world(); const { s, a } = await draftAudit(w); await s.call("post", `/seo-audits/${a._id}/publish`); const c = await loginAs("ua@alpha.com");
    expect((await c.call("get", `/portal/seo/audits/${a._id}`)).status).toBe(200);
    await s.call("post", `/seo-audits/${a._id}/unpublish`); expect((await c.call("get", `/portal/seo/audits/${a._id}`)).status).toBe(404);
    await s.call("post", `/seo-audits/${a._id}/publish`); await s.call("delete", `/seo-audits/${a._id}`);
    expect((await c.call("get", `/portal/seo/audits/${a._id}`)).status).toBe(404); expect((await s.call("get", "/seo-audits")).body.data).toHaveLength(0);
  });
  it("publishing notifies only that company's users, once", async () => {
    const w = await world(); const { s, a } = await draftAudit(w);
    await s.call("post", `/seo-audits/${a._id}/publish`); const again = (await s.call("post", `/seo-audits/${a._id}/publish`)).body.data; expect(again.alreadyPublished).toBe(true);
    expect(await Notification.countDocuments({ type: "seo_audit_published", user: { $in: [w.ua._id, w.ua2._id] } })).toBe(2); expect(await Notification.countDocuments({ user: w.ub._id })).toBe(0);
  });
  it("bulk visibility is limited to the given audit", async () => {
    const w = await world(); const { s, a, hidden } = await draftAudit(w);
    const other = (await s.call("post", "/seo-audits", { client: String(w.A._id), title: "Other audit" })).body.data; const oi = (await s.call("post", `/seo-audits/${other._id}/issues`, issue())).body.data;
    expect((await s.call("post", `/seo-audits/${a._id}/issues/visibility`, { visible: true, ids: [oi._id] })).body.data.updated).toBe(0);
    expect((await SEOIssue.findById(oi._id))!.clientVisible).toBe(false);
    expect((await s.call("post", `/seo-audits/${a._id}/issues/visibility`, { visible: true })).body.data.updated).toBe(1); expect((await SEOIssue.findById(hidden._id))!.clientVisible).toBe(true);
  });
  it("portal detail filters by severity and status without changing the summary", async () => {
    const w = await world(); const { s, a } = await draftAudit(w); await s.call("post", `/seo-audits/${a._id}/publish`); const c = await loginAs("ua@alpha.com");
    const d = (await c.call("get", `/portal/seo/audits/${a._id}?severity=critical`)).body.data; expect(d.issues).toHaveLength(1); expect(d.summary.total).toBe(2);
    expect((await c.call("get", `/portal/seo/audits/${a._id}?status=fixed`)).body.data.issues).toHaveLength(1);
    expect((await c.call("get", `/portal/seo/audits/${a._id}?severity=bogus`)).status).toBe(422);
  });
  it("overview reports open visible issues and latest reports", async () => {
    const w = await world(); const { s, a } = await draftAudit(w); await s.call("post", `/seo-audits/${a._id}/publish`);
    const o = (await (await loginAs("ua@alpha.com")).call("get", "/portal/overview")).body.data; expect(o.openSeoIssues).toBe(1); expect(o.latestReports.map((r: any) => r.title)).toEqual(["Alpha Technical Audit"]);
    expect((await (await loginAs("ub@beta.com")).call("get", "/portal/overview")).body.data).toMatchObject({ openSeoIssues: 0, latestReports: [] });
  });
});

describe("findings management", () => {
  it("computes the resolution rate excluding ignored findings", async () => {
    const w = await world(); const s = await loginAs("seo@wv.com"); const a = (await s.call("post", "/seo-audits", { client: String(w.A._id), title: "Rate audit" })).body.data;
    for (const status of ["open", "in_progress", "fixed", "verified", "ignored"]) await s.call("post", `/seo-audits/${a._id}/issues`, issue({ status }));
    const d = (await s.call("get", `/seo-audits/${a._id}`)).body.data; expect(d.summary).toMatchObject({ total: 5, resolved: 2, open: 2, resolutionRate: 50 }); expect(d.summary.byStatus.ignored).toBe(1);
    const empty = (await s.call("post", "/seo-audits", { client: String(w.A._id), title: "Empty audit" })).body.data; expect((await s.call("get", `/seo-audits/${empty._id}`)).body.data.summary.resolutionRate).toBeNull();
  });
  it("tracks resolvedAt and notifies the assignee", async () => {
    const w = await world(); const { s, a, crit } = await draftAudit(w);
    await s.call("patch", `/seo-audits/${a._id}/issues/${crit._id}`, { status: "fixed" }); expect((await SEOIssue.findById(crit._id))!.resolvedAt).toBeTruthy();
    await s.call("patch", `/seo-audits/${a._id}/issues/${crit._id}`, { status: "open" }); expect((await SEOIssue.findById(crit._id))!.resolvedAt).toBeUndefined();
    const adm = await loginAs("admin@wv.com"); await adm.call("patch", `/seo-audits/${a._id}/issues/${crit._id}`, { assignedTo: String(w.seo._id) });
    expect(await Notification.countDocuments({ user: w.seo._id, type: "issue_assigned" })).toBe(1);
    expect((await s.call("patch", `/seo-audits/${a._id}/issues/${crit._id}`, {})).status).toBe(422);
    expect((await s.call("delete", `/seo-audits/${a._id}/issues/${crit._id}`)).status).toBe(200); expect((await s.call("delete", `/seo-audits/${a._id}/issues/${crit._id}`)).status).toBe(404);
  });
});

describe("PDF reports", () => {
  it("staff PDF is a real PDF with all findings; client versions exclude hidden ones", async () => {
    const w = await world(); const { s, a } = await draftAudit(w); await s.call("post", `/seo-audits/${a._id}/publish`);
    const staff = await s.call("get", `/seo-audits/${a._id}/report.pdf`).buffer(true).parse(bin);
    expect(staff.status).toBe(200); expect(staff.headers["content-type"]).toBe("application/pdf"); expect(staff.headers["content-disposition"]).toMatch(/^attachment; filename="webtivora-seo-audit-alpha-technical-audit-\d{4}-\d{2}-\d{2}\.pdf"$/);
    expect((staff.body as Buffer).subarray(0, 5).toString()).toBe("%PDF-");
    const st = (await pdfParse(staff.body)).text; for (const t of ["Alpha Technical Audit", "Alpha Ltd", "Technical SEO", "VISIBLE-CRITICAL", "INTERNAL-HIDDEN-FINDING", "Internal version", "3 findings", "Page 1 of"]) expect(st).toContain(t);
    const prev = await s.call("get", `/seo-audits/${a._id}/report.pdf?audience=client`).buffer(true).parse(bin); expect((await pdfParse(prev.body)).text).not.toContain("INTERNAL-HIDDEN-FINDING");
    const c = await loginAs("ua@alpha.com"); const cl = await c.call("get", `/portal/seo/audits/${a._id}/report.pdf`).buffer(true).parse(bin);
    expect(cl.status).toBe(200); const ct = (await pdfParse(cl.body)).text; expect(ct).toContain("VISIBLE-CRITICAL"); expect(ct).toContain("2 findings");
    for (const leak of ["INTERNAL-HIDDEN", "Internal version", "Hidden from client", "assigned to"]) expect(ct).not.toContain(leak);
  });
  it("flags drafts clearly in the staff PDF", async () => {
    const w = await world(); const { s, a } = await draftAudit(w); const r = await s.call("get", `/seo-audits/${a._id}/report.pdf`).buffer(true).parse(bin);
    expect((await pdfParse(r.body)).text).toContain("DRAFT - not yet shared with the client");
  });
  it("survives unsupported characters and hostile titles, with a safe filename", async () => {
    const w = await world(); const s = await loginAs("seo@wv.com");
    const a = (await s.call("post", "/seo-audits", { client: String(w.A._id), title: 'Audit "quoted" \u{1F680} \u65E5\u672C\u8A9E\r\nX-Injected: yes', summary: "Smart \u201Cquotes\u201D \u2014 and \u2026" })).body.data;
    await s.call("post", `/seo-audits/${a._id}/issues`, issue({ title: "Emoji \u{1F600} in title", description: "caf\u00E9 \u4E2D\u6587" }));
    const r = await s.call("get", `/seo-audits/${a._id}/report.pdf`).buffer(true).parse(bin);
    expect(r.status).toBe(200); expect(r.headers["content-disposition"]).toMatch(/^attachment; filename="[a-z0-9.\-]+"$/); expect(r.headers["x-injected"]).toBeUndefined();
    const t = (await pdfParse(r.body)).text; expect(t).toContain("caf\u00E9"); expect(t).toContain('"quotes"');
  });
  it("paginates long reports with a running footer", async () => {
    const w = await world(); const s = await loginAs("seo@wv.com"); const a = (await s.call("post", "/seo-audits", { client: String(w.A._id), title: "Big audit" })).body.data;
    await Promise.all(Array.from({ length: 40 }, (_, n) => s.call("post", `/seo-audits/${a._id}/issues`, issue({ title: `Finding number ${n + 1}`, description: "Detail ".repeat(60) }))));
    const r = await s.call("get", `/seo-audits/${a._id}/report.pdf`).buffer(true).parse(bin); const p = await pdfParse(r.body);
    expect(p.numpages).toBeGreaterThan(3); expect(p.text).toContain(`Page ${p.numpages} of ${p.numpages}`); expect(p.text).toContain("40 findings");
  });
});
