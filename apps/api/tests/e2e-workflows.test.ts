import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, startDb, stopDb, clearDb, makeUser, loginAs, ORIGIN } from "./helpers";
import { testOutbox } from "../src/utils/mailer";

beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);
const bin = (res: any, cb: any) => { const d: Buffer[] = []; res.on("data", (c: Buffer) => d.push(c)); res.on("end", () => cb(null, Buffer.concat(d))); };

// The 13 workflows from section 18 of the brief, executed end to end through the real HTTP API against a real MongoDB.
// Browser-level versions of the same journeys live in /e2e (Playwright) and need a browser to run.
describe("end-to-end business workflow (API level)", () => {
  it("lead -> client -> project -> report -> invoice -> payment, with strict client isolation throughout", async () => {
    await makeUser("owner@webtivora.test", "admin"); const admin = await loginAs("owner@webtivora.test"); testOutbox.length = 0;

    // 1. Visitor submits the free SEO audit form
    const submit = await request(app).post("/api/v1/leads/public").set("Origin", ORIGIN).send({ fullName: "Priya Shah", email: "priya@brightleaf.co.uk", website: "brightleaf.co.uk", company: "Brightleaf Ltd", country: "United Kingdom", industry: "E-commerce", service: "technical-seo", challenge: "Our product pages vanished from Google after a replatform.", consent: true, source: "free_seo_audit", tracking: { landingPage: "/free-seo-audit", utmSource: "newsletter", utmMedium: "email" } });
    expect(submit.status).toBe(201); const ref = submit.body.data.reference; expect(ref).toMatch(/^WV-\d{4}-/);
    expect(testOutbox.some((m) => m.to === "priya@brightleaf.co.uk" && m.subject.includes(ref))).toBe(true); // acknowledgement email

    // 2. The lead appears in the admin dashboard
    const leads = (await admin.call("get", "/leads")).body.data; const lead = leads.find((l: any) => l.reference === ref); expect(lead).toBeTruthy(); expect(lead.status).toBe("new");
    expect(testOutbox.some((m) => m.to === "owner@webtivora.test" && m.subject.includes(ref))).toBe(true); // admin notification

    // 3. Admin updates the lead status
    expect((await admin.call("patch", `/leads/${lead._id}`, { status: "qualified" })).status).toBe(200);

    // 4. Admin converts the lead into a client (and invites the contact)
    const conv = await admin.call("post", `/clients/from-lead/${lead._id}`, { invite: true }); expect(conv.status).toBe(201); const clientId = conv.body.data.client._id; expect(conv.body.data.client.name).toBe("Brightleaf Ltd"); expect(conv.body.data.invitation.sent).toBe(true);

    // 5. Admin creates a project for that client
    const proj = await admin.call("post", "/projects", { client: clientId, name: "Post-replatform SEO recovery", description: "Restore product page indexation." }); expect(proj.status).toBe(201); const projectId = proj.body.data._id;
    await admin.call("post", `/projects/${projectId}/updates`, { body: "Kick-off complete.", clientVisible: true }); await admin.call("post", "/tasks", { project: projectId, title: "Fix robots.txt", clientVisible: true }); await admin.call("post", "/tasks", { project: projectId, title: "INTERNAL chase client dev", clientVisible: false });

    // 6. The client receives an invitation (follow the real emailed link)
    const invite = testOutbox.find((m) => m.to === "priya@brightleaf.co.uk" && /invited/i.test(m.subject)); expect(invite?.link).toMatch(/reset-password\?token=/); const token = new URL(invite!.link!).searchParams.get("token")!;

    // 7. The client sets a password and logs in
    expect((await request(app).post("/api/v1/auth/reset-password").set("Origin", ORIGIN).send({ token, password: "ClientPass2026" })).status).toBe(200);
    expect((await request(app).post("/api/v1/auth/reset-password").set("Origin", ORIGIN).send({ token, password: "AnotherPass2026" })).status).toBe(400); // single-use link
    const client = await loginAs("priya@brightleaf.co.uk", "ClientPass2026"); expect(client.res.status).toBe(200);

    // 8. The client views the assigned project (and only client-visible content)
    const projects = (await client.call("get", "/portal/projects")).body.data; expect(projects.map((p: any) => p.name)).toEqual(["Post-replatform SEO recovery"]);
    const detail = (await client.call("get", `/portal/projects/${projectId}`)).body.data; expect(detail.tasks.map((t: any) => t.title)).toEqual(["Fix robots.txt"]); expect(JSON.stringify(detail)).not.toContain("INTERNAL");

    // 9. Admin uploads (creates and publishes) an SEO report
    const audit = (await admin.call("post", "/seo-audits", { client: clientId, project: projectId, title: "Brightleaf Technical Audit", summary: "Several indexation blockers found." })).body.data;
    await admin.call("post", `/seo-audits/${audit._id}/issues`, { title: "robots.txt blocks /products/", category: "crawlability", severity: "critical", affectedUrl: "https://brightleaf.co.uk/products/", evidence: "Disallow rule present", recommendation: "Remove the rule", clientVisible: true });
    await admin.call("post", `/seo-audits/${audit._id}/issues`, { title: "INTERNAL-ONLY client dev delay", category: "technical_seo", severity: "high", clientVisible: false });
    expect((await admin.call("post", `/seo-audits/${audit._id}/publish`)).status).toBe(200);

    // 10. The client views and downloads the report
    const rep = (await client.call("get", `/portal/seo/audits/${audit._id}`)).body.data; expect(rep.issues.map((i: any) => i.title)).toEqual(["robots.txt blocks /products/"]);
    const pdf = await client.call("get", `/portal/seo/audits/${audit._id}/report.pdf`).buffer(true).parse(bin); expect(pdf.status).toBe(200); expect((pdf.body as Buffer).subarray(0, 5).toString()).toBe("%PDF-"); expect((pdf.body as Buffer).toString("latin1")).not.toContain("INTERNAL-ONLY");

    // 11. Admin creates an invoice
    const inv = (await admin.call("post", "/invoices", { client: clientId, project: projectId, currency: "GBP", dueDate: "2099-01-31", lineItems: [{ description: "Technical SEO audit", quantity: 1, unitPriceMinor: 150000 }], taxRatePercent: 20 })).body.data; expect(inv.totalMinor).toBe(180000);
    const issued = (await admin.call("post", `/invoices/${inv._id}/issue`)).body.data; expect(issued.number).toMatch(/^INV-\d{4}-0001$/);

    // 12. The client views the invoice
    const cinv = (await client.call("get", `/portal/invoices/${inv._id}`)).body.data; expect(cinv.invoice).toMatchObject({ number: issued.number, status: "sent", balanceMinor: 180000, currency: "GBP" });
    const ipdf = await client.call("get", `/portal/invoices/${inv._id}/pdf`).buffer(true).parse(bin); expect((ipdf.body as Buffer).subarray(0, 5).toString()).toBe("%PDF-");

    // 13. Payment status updates after a payment is recorded (manual: no payment gateway is integrated, so there are no webhooks to verify)
    expect((await admin.call("post", `/invoices/${inv._id}/payments`, { amountMinor: 80000, method: "bank_transfer", transactionReference: "FPS-1" })).body.data.invoice.status).toBe("partially_paid");
    expect((await admin.call("post", `/invoices/${inv._id}/payments`, { amountMinor: 100000, method: "bank_transfer", transactionReference: "FPS-2" })).body.data.invoice.status).toBe("paid");
    expect((await client.call("get", `/portal/invoices/${inv._id}`)).body.data.invoice).toMatchObject({ status: "paid", balanceMinor: 0 });
    const rev = (await admin.call("get", "/analytics/business?range=30d")).body.data.currencies.find((c: any) => c.currency === "GBP"); expect(rev).toMatchObject({ invoiced: 180000, collected: 180000, outstanding: 0 });

    // Isolation: a second company sees none of it
    await makeUser("other@elsewhere.test", "client"); const otherCo = (await admin.call("post", "/clients", { name: "Elsewhere Inc" })).body.data; await admin.call("post", `/clients/${otherCo._id}/invite`, { name: "Other", email: "other2@elsewhere.test" });
    const t2 = new URL(testOutbox.filter((m) => m.to === "other2@elsewhere.test").at(-1)!.link!).searchParams.get("token")!; await request(app).post("/api/v1/auth/reset-password").set("Origin", ORIGIN).send({ token: t2, password: "OtherPass2026" });
    const other = await loginAs("other2@elsewhere.test", "OtherPass2026");
    for (const u of [`/portal/projects/${projectId}`, `/portal/seo/audits/${audit._id}`, `/portal/invoices/${inv._id}`, `/portal/invoices/${inv._id}/pdf`, `/portal/seo/audits/${audit._id}/report.pdf`]) expect((await other.call("get", u)).status).toBe(404);
    expect((await other.call("get", "/portal/projects")).body.data).toEqual([]);

    // Everything above left an audit trail an administrator can read
    const logs = (await admin.call("get", "/audit-logs?limit=100")).body.data.map((l: any) => l.action); for (const a of ["client.converted_from_lead", "seo_audit.published", "invoice.issued", "payment.recorded"]) expect(logs).toContain(a);
  });
});
