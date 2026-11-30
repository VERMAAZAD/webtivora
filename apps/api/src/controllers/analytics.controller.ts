import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler";
import { audit } from "../utils/audit";
import { cell } from "../utils/csv";
import { dashboard } from "../services/analytics.service";

const schema = z.object({
  range: z.enum(["today", "7d", "30d", "90d", "year", "custom"]).default("30d"),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  granularity: z.enum(["auto", "day", "week", "month"]).default("auto"),
  compare: z.enum(["true", "false"]).default("true").transform((v) => v === "true"),
});
export const get = asyncHandler(async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ success: true, data: await dashboard(schema.parse(req.query)) });
});
export const exportCsv = asyncHandler(async (req, res) => {
  const d = await dashboard(schema.parse(req.query));
  const rows: unknown[][] = [["Section", "Label", "Value"], ["Period", "From", d.range.from], ["Period", "To", d.range.to], ["Period", "Timezone", "UTC"]];
  const k = d.kpis.current;
  rows.push(["KPI", "Total leads", k.total], ["KPI", "New leads", k.new], ["KPI", "Qualified leads", k.qualified], ["KPI", "Won", k.won], ["KPI", "Lost", k.lost], ["KPI", "Conversion rate %", k.conversionRate?.toFixed(1)], ["KPI", "Avg response hours", k.avgResponseHours?.toFixed(1)]);
  for (const v of k.valueByCurrency) rows.push(["Value", `${v.currency} open pipeline`, v.openPipeline], ["Value", `${v.currency} won`, v.won]);
  for (const t of d.trend) rows.push([`Leads per ${d.range.granularity}`, t.date, t.count]);
  for (const f of d.funnel.stages) rows.push(["Funnel", f.stage, f.count]);
  for (const [n, arr] of [["Channel", d.channels], ["Country", d.countries], ["Service", d.services], ["Enquiry type", d.enquiries]] as const) for (const x of arr) rows.push([n, x.key, x.count]);
  await audit(req, "analytics.exported", { meta: { range: d.range.key } });
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="webtivora-analytics-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send("\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n"));
});
