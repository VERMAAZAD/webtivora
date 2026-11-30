import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, startDb, stopDb, clearDb, makeUser, loginAs, ORIGIN } from "./helpers";
import { Lead } from "../src/models/Lead";
import { ActivityLog } from "../src/models/ActivityLog";
import { resolveRange } from "../src/services/analytics.service";

beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);

const DAY = 86_400_000, now = new Date();
const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
let n = 0;
type Seed = { ago: number; status?: string; channel?: string; country?: string; service?: string; source?: string; value?: [number, string]; respondH?: number; deleted?: boolean };
const seed = (rows: Seed[]) => Lead.collection.insertMany(rows.map((r) => {
  const createdAt = new Date(midnight - r.ago * DAY + 12 * 3_600_000);
  return {
    reference: `WV-T-${++n}`, fullName: `Lead ${n}`, email: `l${n}@example.com`, status: r.status ?? "new", channel: r.channel ?? "direct",
    country: r.country ?? "United States", service: r.service ?? "technical-seo", source: r.source ?? "contact", createdAt, updatedAt: createdAt,
    ...(r.value && { estimatedValue: { amount: r.value[0], currency: r.value[1] } }),
    ...(r.respondH !== undefined && { firstResponseAt: new Date(+createdAt + r.respondH * 3_600_000) }),
    ...(r.deleted && { deletedAt: new Date() }),
  };
}) as never);

async function dataset() {
  await seed([
    { ago: 2, status: "new", channel: "organic_search", source: "free_seo_audit" },
    { ago: 2, status: "qualified", channel: "direct", country: "United Kingdom", source: "contact", value: [1000, "GBP"], respondH: 2 },
    { ago: 3, status: "won", channel: "paid_campaign", service: "local-seo", source: "free_seo_audit", value: [5000, "USD"], respondH: 4 },
    { ago: 5, status: "won", channel: "referral", country: "Canada", service: "geo-aeo", source: "service_page", value: [3000, "USD"], respondH: 6 },
    { ago: 5, status: "lost", channel: "social_media", country: "Australia", service: "local-seo", source: "consultation" },
    { ago: 6, status: "proposal_sent", channel: "organic_search", source: "pricing", value: [2000, "CAD"] },
    { ago: 3, status: "nurture", channel: "direct", country: "Other", source: "contact" },
    { ago: 2, deleted: true },                                   // soft-deleted: must be ignored
    { ago: 9 }, { ago: 9 }, { ago: 10, status: "won" },          // previous period
  ]);
  await makeUser("m@example.com", "manager");
  return loginAs("m@example.com");
}

describe("authorization", () => {
  it("401 anonymous, 403 client and seo_specialist, 200 manager and admin", async () => {
    expect((await request(app).get("/api/v1/analytics/dashboard").set("Origin", ORIGIN)).status).toBe(401);
    await makeUser("c@example.com", "client"); await makeUser("s@example.com", "seo_specialist"); await makeUser("m@example.com", "manager"); await makeUser("a@example.com", "admin");
    expect((await (await loginAs("c@example.com")).call("get", "/analytics/dashboard")).status).toBe(403);
    expect((await (await loginAs("s@example.com")).call("get", "/analytics/dashboard")).status).toBe(403);
    expect((await (await loginAs("m@example.com")).call("get", "/analytics/dashboard")).status).toBe(200);
    expect((await (await loginAs("a@example.com")).call("get", "/analytics/export.csv")).status).toBe(200);
  });
});

describe("KPIs computed from real records", () => {
  it("counts, conversion, response time, and excludes soft-deleted leads", async () => {
    const m = await dataset();
    const r = await m.call("get", "/analytics/dashboard?range=7d");
    expect(r.headers["cache-control"]).toMatch(/no-store/);
    const k = r.body.data.kpis.current;
    expect(k).toMatchObject({ total: 7, new: 1, qualified: 4, won: 2, lost: 1, respondedCount: 3 });
    expect(k.conversionRate).toBeCloseTo((2 / 7) * 100, 5);
    expect(k.avgResponseHours).toBeCloseTo(4, 5);
  });
  it("compares with the preceding period of equal length", async () => {
    const m = await dataset();
    const d = (await m.call("get", "/analytics/dashboard?range=7d")).body.data;
    expect(d.kpis.previous).toMatchObject({ total: 3, won: 1 });
    expect(+new Date(d.range.prevTo)).toBe(+new Date(d.range.from) - 1);
    const off = (await m.call("get", "/analytics/dashboard?range=7d&compare=false")).body.data;
    expect(off.kpis.previous).toBeNull(); expect(off.range.prevFrom).toBeNull();
  });
  it("never adds amounts across currencies", async () => {
    const m = await dataset();
    const v = (await m.call("get", "/analytics/dashboard?range=7d")).body.data.kpis.current.valueByCurrency;
    expect(v).toEqual([
      { currency: "CAD", openPipeline: 2000, won: 0, wonCount: 0, avgWon: null },
      { currency: "GBP", openPipeline: 1000, won: 0, wonCount: 0, avgWon: null },
      { currency: "USD", openPipeline: 0, won: 8000, wonCount: 2, avgWon: 4000 },
    ]);
  });
  it("handles an empty database without errors or NaN", async () => {
    await makeUser("m@example.com", "manager"); const m = await loginAs("m@example.com");
    const d = (await m.call("get", "/analytics/dashboard?range=30d")).body.data;
    expect(d.kpis.current).toMatchObject({ total: 0, conversionRate: null, avgResponseHours: null, valueByCurrency: [] });
    expect(d.trend.length).toBe(30); expect(d.trend.every((t: any) => t.count === 0)).toBe(true);
    expect(d.channels).toEqual([]);
  });
});

describe("charts data", () => {
  it("trend is gap-filled and sums to the total", async () => {
    const m = await dataset();
    const d = (await m.call("get", "/analytics/dashboard?range=7d")).body.data;
    expect(d.range.granularity).toBe("day"); expect(d.trend).toHaveLength(7);
    expect(d.trend.reduce((s: number, t: any) => s + t.count, 0)).toBe(7);
    expect(d.trend.some((t: any) => t.count === 0)).toBe(true);
  });
  it("supports weekly (Monday-start) and monthly buckets", async () => {
    const m = await dataset();
    const w = (await m.call("get", "/analytics/dashboard?range=30d&granularity=week")).body.data.trend;
    expect(w.every((t: any) => new Date(t.date).getUTCDay() === 1)).toBe(true);
    const mo = (await m.call("get", "/analytics/dashboard?range=year&granularity=month")).body.data.trend;
    expect(mo.every((t: any) => t.date.endsWith("-01"))).toBe(true);
    expect((await m.call("get", "/analytics/dashboard?range=30d&granularity=hour")).status).toBe(422);
  });
  it("funnel counts leads currently at or beyond each stage; lost/nurture separate", async () => {
    const m = await dataset();
    const f = (await m.call("get", "/analytics/dashboard?range=7d")).body.data.funnel;
    expect(f.stages.map((s: any) => [s.stage, s.count])).toEqual([["New", 5], ["Contacted", 4], ["Qualified", 4], ["Proposal Sent", 3], ["Won", 2]]);
    expect(f).toMatchObject({ lost: 1, nurture: 1 });
  });
  it("breaks down by channel, country, service and enquiry type", async () => {
    const m = await dataset();
    const d = (await m.call("get", "/analytics/dashboard?range=7d")).body.data;
    const map = (a: any[]) => Object.fromEntries(a.map((x) => [x.key, x.count]));
    expect(map(d.channels)).toEqual({ organic_search: 2, direct: 2, paid_campaign: 1, referral: 1, social_media: 1 });
    expect(map(d.countries)).toEqual({ "United States": 3, "United Kingdom": 1, Canada: 1, Australia: 1, Other: 1 });
    expect(map(d.services)).toEqual({ "technical-seo": 4, "local-seo": 2, "geo-aeo": 1 });
    expect(map(d.enquiries)).toEqual({ "Audit requests": 2, "Contact enquiries": 2, "Service enquiries": 2, "Consultation requests": 1 });
  });
});

describe("date ranges", () => {
  it("validates custom ranges and bad input", async () => {
    const m = await dataset();
    for (const q of ["range=custom", "range=custom&from=2026-02-01&to=2026-01-01", "range=custom&from=2020-01-01&to=2026-01-01", "range=forever", "range=custom&from=bad&to=worse"])
      expect((await m.call("get", `/analytics/dashboard?${q}`)).status).toBe(422);
  });
  it("custom range is inclusive of whole UTC days", async () => {
    const m = await dataset();
    const day = (ago: number) => new Date(midnight - ago * DAY).toISOString().slice(0, 10);
    const d = (await m.call("get", `/analytics/dashboard?range=custom&from=${day(3)}&to=${day(2)}`)).body.data;
    expect(d.kpis.current.total).toBe(4); // 3 leads two days ago (one deleted excluded -> 2) + 2 three days ago
    expect(d.trend).toHaveLength(2);
  });
  it("resolveRange boundaries are exact", () => {
    const at = new Date("2026-11-19T15:30:00Z");
    expect(resolveRange("7d", undefined, undefined, at).from.toISOString()).toBe("2026-11-13T00:00:00.000Z");
    expect(resolveRange("today", undefined, undefined, at).from.toISOString()).toBe("2026-11-19T00:00:00.000Z");
    expect(resolveRange("year", undefined, undefined, at).from.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    const c = resolveRange("custom", "2026-11-01", "2026-11-03");
    expect(c.to.toISOString()).toBe("2026-11-03T23:59:59.999Z");
    expect(c.prevTo.getTime()).toBe(c.from.getTime() - 1);
  });
});

describe("export", () => {
  it("exports a CSV report and writes an audit entry", async () => {
    const m = await dataset();
    const r = await m.call("get", "/analytics/export.csv?range=7d");
    expect(r.status).toBe(200); expect(r.headers["content-type"]).toMatch(/text\/csv/);
    expect(r.text).toContain('"KPI","Total leads","7"'); expect(r.text).toContain('"Funnel","Won","2"');
    expect(await ActivityLog.countDocuments({ action: "analytics.exported" })).toBe(1);
  });
});
