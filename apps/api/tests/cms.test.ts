import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, startDb, stopDb, clearDb, makeUser, loginAs, ORIGIN } from "./helpers";
import { BlogPost, Faq, PricingPlan, Service } from "../src/models/cms";
import { ActivityLog } from "../src/models/ActivityLog";
import { seedDefaults, slugify, readingMinutes } from "../src/services/cms";

beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);
const pub = (u: string) => request(app).get(`/api/v1/public${u}`).set("Origin", ORIGIN);
async function staff() { await makeUser("admin@wv.com", "admin"); await makeUser("seo@wv.com", "seo_specialist"); await makeUser("mgr@wv.com", "manager"); await makeUser("c@x.com", "client"); return { a: await loginAs("admin@wv.com"), s: await loginAs("seo@wv.com") }; }
const post = (o: object = {}) => ({ title: "Technical SEO Basics", body: "Some body text for the article.", ...o });
const mk = async (s: any, o: object = {}, publish: boolean | string = false) => { const p = (await s.call("post", "/cms/blog", post(o))).body.data; if (publish) await s.call("post", `/cms/blog/${p._id}/status`, { status: "published", ...(typeof publish === "string" ? { publishedAt: publish } : {}) }); return p; };

describe("helpers", () => {
  it("slugifies accents and punctuation, and estimates reading time", () => {
    expect(slugify("Caf\u00E9 Guide: SEO & AEO!")).toBe("cafe-guide-seo-aeo"); expect(slugify("!!!")).toBe("item");
    expect(readingMinutes("word ".repeat(450))).toBe(3); expect(readingMinutes("")).toBe(1);
  });
});

describe("authorization", () => {
  it("admin endpoints: anonymous 401, client and manager 403, seo_specialist and admin allowed", async () => {
    const { a, s } = await staff(); expect((await request(app).get("/api/v1/cms/blog").set("Origin", ORIGIN)).status).toBe(401);
    expect((await (await loginAs("c@x.com")).call("get", "/cms/blog")).status).toBe(403); expect((await (await loginAs("mgr@wv.com")).call("get", "/cms/faqs")).status).toBe(403);
    expect((await s.call("get", "/cms/blog")).status).toBe(200); expect((await a.call("post", "/cms/blog", post())).status).toBe(201); expect((await s.call("post", "/cms/blog", post({ title: "Second article" }))).status).toBe(201);
    expect((await s.call("post", "/cms/blog", post(), { csrf: false })).status).toBe(403);
  });
  it("public endpoints need no login and are cacheable", async () => {
    for (const u of ["/blog", "/services", "/pricing", "/faqs", "/case-studies", "/portfolio", "/testimonials", "/settings", "/blog-categories"]) { const r = await pub(u); expect(r.status).toBe(200); expect(r.headers["cache-control"]).toMatch(/public/); }
  });
});

describe("blog editing", () => {
  it("auto-generates unique slugs, computes reading time, defaults to draft", async () => {
    const { s } = await staff(); const a = await mk(s, { title: "Caf\u00E9 Guide: SEO!", body: "word ".repeat(450) }), b = await mk(s, { title: "Caf\u00E9 Guide: SEO!" });
    expect(a).toMatchObject({ slug: "cafe-guide-seo", status: "draft", readingMinutes: 3 }); expect(b.slug).toBe("cafe-guide-seo-2");
    expect((await s.call("post", "/cms/blog", post({ title: "Other", slug: "cafe-guide-seo" }))).body.error.code).toBe("DUPLICATE_SLUG");
  });
  it("normalises tags and links a category", async () => {
    const { s } = await staff(); const c = (await s.call("post", "/cms/blog-categories", { name: "Technical SEO" })).body.data; expect(c.slug).toBe("technical-seo");
    const p = await mk(s, { category: c._id, tags: ["Core Web Vitals", "schema"] }); expect(p.tags).toEqual(["core web vitals", "schema"]); expect((await s.call("get", `/cms/blog/${p._id}`)).body.data.category.name).toBe("Technical SEO");
  });
  it("rejects dangerous or invalid fields", async () => {
    const { s } = await staff(); const bad = (o: object) => s.call("post", "/cms/blog", post(o));
    for (const o of [{ featuredImage: { url: "javascript:alert(1)", alt: "x" } }, { featuredImage: { url: "data:text/html;base64,AAAA", alt: "x" } }, { featuredImage: { url: "/relative.png", alt: "x" } }, { featuredImage: { url: "https://cdn.example.com/a.png", alt: "" } }, { canonicalUrl: "/relative" }, { canonicalUrl: "javascript:void(0)" }, { tags: ["bad_tag!"] }, { tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }, { title: "ab" }, { body: "" }, { seoTitle: "x".repeat(71) }, { metaDescription: "x".repeat(171) }, { slug: "Bad Slug" }])
      expect((await bad(o)).status).toBe(422);
    expect((await bad({ featuredImage: { url: "https://cdn.example.com/a.png", alt: "A chart" }, canonicalUrl: "https://example.com/original" })).status).toBe(201);
  });
  it("keeps the slug stable once published, and only deletes unpublished posts", async () => {
    const { s } = await staff(); const p = await mk(s); expect((await s.call("patch", `/cms/blog/${p._id}`, { slug: "new-slug" })).status).toBe(200);
    await s.call("post", `/cms/blog/${p._id}/status`, { status: "published" });
    expect((await s.call("patch", `/cms/blog/${p._id}`, { slug: "another" })).body.error.code).toBe("SLUG_LOCKED"); expect((await s.call("patch", `/cms/blog/${p._id}`, { title: "Edited title" })).status).toBe(200);
    expect((await s.call("delete", `/cms/blog/${p._id}`)).body.error.code).toBe("PUBLISHED"); await s.call("post", `/cms/blog/${p._id}/status`, { status: "archived" }); expect((await s.call("delete", `/cms/blog/${p._id}`)).status).toBe(200);
  });
  it("searches literally and filters by status; bad ids are 404", async () => {
    const { s } = await staff(); await mk(s, { title: "Alpha post" }); await mk(s, { title: "Beta post" }, true);
    expect((await s.call("get", "/cms/blog?q=alpha")).body.data).toHaveLength(1); expect((await s.call("get", "/cms/blog?q=.*(")).body.data).toHaveLength(0); expect((await s.call("get", "/cms/blog?status=published")).body.data).toHaveLength(1);
    expect((await s.call("get", "/cms/blog?status=nope")).status).toBe(400); expect((await s.call("get", "/cms/blog/not-an-id")).status).toBe(404);
  });
  it("records publish actions in the audit log", async () => { const { s } = await staff(); await mk(s, {}, true); expect(await ActivityLog.countDocuments({ action: "blog_post.published" })).toBe(1); });
});

describe("public blog visibility", () => {
  it("shows only published posts whose date has arrived; scheduled ones appear automatically", async () => {
    const { s } = await staff(); const draft = await mk(s, { title: "Draft one" }); const live = await mk(s, { title: "Live one" }, true); const sched = await mk(s, { title: "Scheduled one" }, "2099-01-01T00:00:00Z"); const arch = await mk(s, { title: "Archived one" }, true); await s.call("post", `/cms/blog/${arch._id}/status`, { status: "archived" });
    expect((await pub("/blog")).body.data.map((p: any) => p.title)).toEqual(["Live one"]);
    for (const p of [draft, sched, arch]) expect((await pub(`/blog/${p.slug}`)).status).toBe(404); expect((await pub(`/blog/${live.slug}`)).status).toBe(200);
    await BlogPost.updateOne({ _id: sched._id }, { publishedAt: new Date(Date.now() - 1000) }); expect((await pub(`/blog/${sched.slug}`)).status).toBe(200); // due date passed
  });
  it("never leaks internal fields; list omits the body", async () => {
    const { s } = await staff(); const p = await mk(s, { body: "<script>alert(1)</script> hello" }, true);
    const list = (await pub("/blog")).body.data[0]; expect(list.body).toBeUndefined(); expect(JSON.stringify(list)).not.toMatch(/createdBy|status/);
    const d = (await pub(`/blog/${p.slug}`)).body.data.post; expect(d.body).toBe("<script>alert(1)</script> hello"); expect(JSON.stringify(d)).not.toMatch(/createdBy|"status"/); // stored as data; the web app renders markdown without raw HTML
  });
  it("related posts: same category or tags, excluding self and unpublished, topped up with latest", async () => {
    const { s } = await staff(); const cat = (await s.call("post", "/cms/blog-categories", { name: "Tech" })).body.data;
    const main = await mk(s, { title: "Main", category: cat._id, tags: ["x"] }, true); await mk(s, { title: "Same cat", category: cat._id }, true); await mk(s, { title: "Same tag", tags: ["x"] }, true); await mk(s, { title: "Unrelated" }, true); await mk(s, { title: "Hidden draft", category: cat._id });
    const rel = (await pub(`/blog/${main.slug}`)).body.data.related.map((r: any) => r.title); expect(rel).toHaveLength(3); expect(rel).not.toContain("Main"); expect(rel).not.toContain("Hidden draft"); expect(rel).toEqual(expect.arrayContaining(["Same cat", "Same tag"]));
  });
  it("filters by category and tag, paginates, and lists only categories that have published posts", async () => {
    const { s } = await staff(); const c1 = (await s.call("post", "/cms/blog-categories", { name: "Alpha Cat" })).body.data; await s.call("post", "/cms/blog-categories", { name: "Empty Cat" });
    await mk(s, { title: "Post one", category: c1._id, tags: ["seo"] }, true); await mk(s, { title: "Post two" }, true); await mk(s, { title: "Post three", category: c1._id });
    expect((await pub("/blog?category=alpha-cat")).body.data).toHaveLength(1); expect((await pub("/blog?tag=seo")).body.data).toHaveLength(1); expect((await pub("/blog?limit=1&page=2")).body.meta).toMatchObject({ total: 2, pages: 2 });
    expect((await pub("/blog-categories")).body.data).toEqual([{ name: "Alpha Cat", slug: "alpha-cat", count: 1 }]);
  });
  it("blocks deleting a category that posts use", async () => {
    const { s } = await staff(); const c = (await s.call("post", "/cms/blog-categories", { name: "Used" })).body.data; await mk(s, { category: c._id });
    expect((await s.call("delete", `/cms/blog-categories/${c._id}`)).body.error.code).toBe("IN_USE");
    expect((await s.call("post", "/cms/blog-categories", { name: "Used" })).body.data.slug).toBe("used-2"); // same name gets a suffixed slug
    expect((await s.call("post", "/cms/blog-categories", { name: "Other", slug: "used" })).body.error.code).toBe("DUPLICATE_SLUG"); // an explicit duplicate slug is refused
  });
});

describe("services, defaults and seeding", () => {
  it("seeds empty collections once and never resurrects deleted content", async () => {
    await seedDefaults(); await seedDefaults(); expect(await Service.countDocuments()).toBe(8); expect(await PricingPlan.countDocuments()).toBe(3); expect(await Faq.countDocuments()).toBe(5);
    const plans = await PricingPlan.find().lean(); expect(plans.every((p) => !p.prices || Object.values(p.prices).every((x) => x == null))).toBe(true); // no invented prices
    await Faq.deleteOne({ question: /guarantee/i }); await seedDefaults(); expect(await Faq.countDocuments()).toBe(4);
  });
  it("services can be edited but not created or deleted; related slugs are validated", async () => {
    const { s } = await staff(); await seedDefaults(); const svc = (await s.call("get", "/cms/services")).body.data.find((x: any) => x.slug === "technical-seo");
    expect((await s.call("patch", `/cms/services/${svc._id}`, { intro: "Updated intro text.", benefits: ["One", "Two"] })).status).toBe(200);
    expect((await pub("/services")).body.data.find((x: any) => x.slug === "technical-seo")).toMatchObject({ intro: "Updated intro text.", benefits: ["One", "Two"] });
    expect((await s.call("patch", `/cms/services/${svc._id}`, { related: ["not-a-service"] })).status).toBe(422); expect((await s.call("patch", `/cms/services/${svc._id}`, { slug: "hacked" })).body.data.slug).toBe("technical-seo");
    expect((await s.call("post", "/cms/services", { title: "New service" })).status).toBe(404); expect((await s.call("delete", `/cms/services/${svc._id}`)).status).toBe(404);
  });
});

describe("pricing", () => {
  it("stores per-currency prices in minor units, hides invisible plans, validates everything", async () => {
    const { s } = await staff(); const mkp = (o: object) => s.call("post", "/cms/pricing", { name: "Growth", ...o });
    const p = (await mkp({ prices: { USD: 99900, GBP: 79900 }, features: ["A", "B"], featured: true, ctaHref: "/contact", order: 1 })).body.data; await mkp({ name: "Hidden plan", visible: false, order: 2 });
    const out = (await pub("/pricing")).body.data; expect(out.map((x: any) => x.name)).toEqual(["Growth"]); expect(out[0].prices).toEqual({ USD: 99900, GBP: 79900 }); expect(JSON.stringify(out)).not.toMatch(/createdBy/);
    for (const bad of [{ prices: { USD: -1 } }, { prices: { USD: 10.5 } }, { prices: { GBP: "100" } }, { ctaHref: "javascript:alert(1)" }, { ctaHref: "//evil.com" }, { period: "weekly" }, { name: "x" }]) expect((await mkp(bad)).status).toBe(422);
    expect((await s.call("patch", `/cms/pricing/${p._id}`, { prices: { USD: 109900 } })).status).toBe(200);
  });
});

describe("content that must be verified before it is public", () => {
  it("FAQs: only published", async () => { const { s } = await staff(); const f = (await s.call("post", "/cms/faqs", { question: "Is it fast?", answer: "Yes it is quick." })).body.data; expect((await pub("/faqs")).body.data).toHaveLength(0); await s.call("post", `/cms/faqs/${f._id}/status`, { status: "published" }); expect((await pub("/faqs")).body.data).toHaveLength(1); await s.call("post", `/cms/faqs/${f._id}/status`, { status: "archived" }); expect((await pub("/faqs")).body.data).toHaveLength(0); });
  it("case study results appear only when marked verified", async () => {
    const { s } = await staff(); const c = (await s.call("post", "/cms/case-studies", { title: "Acme growth", overview: "Overview text", results: "Traffic up 300%", resultsVerified: false })).body.data; await s.call("post", `/cms/case-studies/${c._id}/status`, { status: "published" });
    let d = (await pub(`/case-studies/${c.slug}`)).body.data; expect(d.results).toBeUndefined(); expect(d.resultsVerified).toBeUndefined(); expect(JSON.stringify((await pub("/case-studies")).body.data)).not.toContain("300%");
    await s.call("patch", `/cms/case-studies/${c._id}`, { resultsVerified: true }); d = (await pub(`/case-studies/${c.slug}`)).body.data; expect(d.results).toBe("Traffic up 300%"); expect(JSON.stringify(d)).not.toMatch(/createdBy/);
    expect((await s.call("post", "/cms/case-studies", { title: "Bad", images: [{ url: "javascript:1", alt: "x" }] })).status).toBe(422);
  });
  it("portfolio outcomes appear only when verified", async () => {
    const { s } = await staff(); const p = (await s.call("post", "/cms/portfolio", { name: "AlphaHony", description: "A site", outcome: "Ranked #1", outcomeVerified: false, url: "https://alphahony.example" })).body.data; await s.call("post", `/cms/portfolio/${p._id}/status`, { status: "published" });
    expect((await pub("/portfolio")).body.data[0]).toMatchObject({ name: "AlphaHony" }); expect(JSON.stringify((await pub("/portfolio")).body.data)).not.toContain("Ranked #1");
    await s.call("patch", `/cms/portfolio/${p._id}`, { outcomeVerified: true }); expect((await pub("/portfolio")).body.data[0].outcome).toBe("Ranked #1"); expect((await s.call("post", "/cms/portfolio", { name: "Bad", url: "javascript:1" })).status).toBe(422);
  });
  it("testimonials need BOTH published and verified, and never expose the verification note", async () => {
    const { s } = await staff(); const t = (o: object) => s.call("post", "/cms/testimonials", { quote: "Great work from the team.", authorName: "Jane Doe", ...o }).then((r) => r.body.data);
    const a = await t({ verified: false }), b = await t({ verified: true, verificationNote: "Confirmed by email 2026-11-01" }), c = await t({ verified: true, verificationNote: "Confirmed by phone" });
    for (const x of [a, b, c]) await s.call("post", `/cms/testimonials/${x._id}/status`, { status: "published" }); await s.call("post", `/cms/testimonials/${c._id}/status`, { status: "draft" });
    const out = (await pub("/testimonials")).body.data; expect(out).toHaveLength(1); expect(JSON.stringify(out)).not.toMatch(/verificationNote|Confirmed|verified/);
  });
});

describe("site settings", () => {
  it("returns defaults, merges partial updates, restricts writes, hides the timezone from the public", async () => {
    const { a, s } = await staff(); expect((await s.call("get", "/settings/site")).body.data).toMatchObject({ businessName: "Webtivora", defaultCurrency: "USD" });
    expect((await s.call("put", "/settings/site", { defaultCurrency: "GBP" })).status).toBe(403);
    expect((await a.call("put", "/settings/site", { defaultCurrency: "GBP", contactEmail: "hello@example.com", timezone: "Europe/London", socialLinks: [{ label: "LinkedIn", url: "https://linkedin.com/company/x" }] })).status).toBe(200);
    expect((await a.call("put", "/settings/site", { phone: "+44 20 0000 0000" })).body.data).toMatchObject({ defaultCurrency: "GBP", phone: "+44 20 0000 0000" });
    const p = (await pub("/settings")).body.data; expect(p).toMatchObject({ defaultCurrency: "GBP", contactEmail: "hello@example.com" }); expect(p.timezone).toBeUndefined();
    for (const bad of [{ defaultCurrency: "EUR" }, { socialLinks: [{ label: "x", url: "javascript:alert(1)" }] }, { contactEmail: "nope" }, {}]) expect((await a.call("put", "/settings/site", bad)).status).toBe(422);
    expect(await ActivityLog.countDocuments({ action: "settings.site_updated" })).toBe(2);
  });
});
