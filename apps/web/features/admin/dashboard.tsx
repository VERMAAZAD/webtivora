"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, API_BASE } from "@/lib/api";
import { CHANNEL_LABELS, RANGES, fmtBucket, money, pctChange, type Dashboard } from "@/lib/analytics";
import { pretty } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/features/admin/data-table";
import { BusinessSection } from "@/features/admin/business-section";

const Skeleton = () => <div className="h-64 animate-pulse rounded bg-muted" />;
const TrendChart = dynamic(() => import("@/features/admin/charts").then((m) => m.TrendChart), { ssr: false, loading: Skeleton });
const Donut = dynamic(() => import("@/features/admin/charts").then((m) => m.Donut), { ssr: false, loading: Skeleton });
const HBar = dynamic(() => import("@/features/admin/charts").then((m) => m.HBar), { ssr: false, loading: Skeleton });
const FunnelViz = dynamic(() => import("@/features/admin/charts").then((m) => m.FunnelViz), { ssr: false, loading: Skeleton });

const sel = "rounded-md border border-border bg-background px-2 py-2 text-sm";
const today = () => new Date().toISOString().slice(0, 10);

function Delta({ cur, prev, lowerIsBetter }: { cur: number; prev: number | null | undefined; lowerIsBetter?: boolean }) {
  if (prev == null) return null;
  const p = pctChange(cur, prev);
  if (p === null) return <p className="mt-1 text-xs text-muted-foreground">No data in the previous period</p>;
  const up = p > 0;
  return <p className="mt-1 text-xs text-muted-foreground" aria-label={`${Math.abs(p).toFixed(0)} percent ${up ? "up" : "down"} versus previous period`}>{p === 0 ? "No change" : `${up ? "▲" : "▼"} ${Math.abs(p).toFixed(0)}%`} vs previous period{lowerIsBetter ? "" : ""}</p>;
}
function Kpi({ label, value, hint, children }: { label: string; value: string; hint?: string; children?: React.ReactNode }) {
  return <div className="rounded-lg border border-border p-4" title={hint}><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-3xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>{value}</p>{children}</div>;
}
function Panel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return <section className="rounded-lg border border-border p-5"><h2 className="font-semibold">{title}</h2>{note && <p className="mb-2 text-xs text-muted-foreground">{note}</p>}{children}</section>;
}

export function DashboardView() {
  const [range, setRange] = useState("30d");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [compare, setCompare] = useState(true); const [gran, setGran] = useState("auto");
  const [err, setErr] = useState<string | null>(null);
  const customReady = range !== "custom" || (from && to && from <= to);
  const qs = new URLSearchParams({ range, granularity: gran, compare: String(compare) });
  if (range === "custom") { qs.set("from", from); qs.set("to", to); }
  const q = useQuery({ queryKey: ["analytics", qs.toString()], queryFn: () => api<{ data: Dashboard }>(`/analytics/dashboard?${qs}`), enabled: !!customReady, placeholderData: (p) => p });
  const d = q.data?.data;

  async function exportCsv() {
    setErr(null);
    const res = await fetch(`${API_BASE}/analytics/export.csv?${qs}`, { credentials: "include" });
    if (!res.ok) return setErr("Export failed.");
    const a = document.createElement("a"); a.href = URL.createObjectURL(await res.blob()); a.download = "webtivora-analytics.csv"; a.click(); URL.revokeObjectURL(a.href);
  }
  const k = d?.kpis.current, p = d?.kpis.previous;
  const named = (rows: { key: string; count: number }[], f: (s: string) => string) => rows.map((r) => ({ label: f(r.key), value: r.count }));
  const empty = d && d.kpis.current.total === 0;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-semibold">Overview</h1>
        <div className="flex gap-2"><Button variant="outline" onClick={() => q.refetch()} disabled={q.isFetching}>{q.isFetching ? "Refreshing…" : "Refresh"}</Button><Button variant="outline" onClick={exportCsv}>Export report (CSV)</Button></div></div>

      <div className="mt-5 flex flex-wrap items-center gap-3" role="group" aria-label="Date range">
        <div className="flex flex-wrap gap-1">
          {RANGES.map(([v, l]) => <button key={v} aria-pressed={range === v} onClick={() => setRange(v)} className={`rounded-md border px-3 py-1.5 text-sm ${range === v ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`}>{l}</button>)}
        </div>
        {range === "custom" && <div className="flex items-center gap-2 text-sm"><input aria-label="From date" type="date" max={today()} className={sel} value={from} onChange={(e) => setFrom(e.target.value)} />to<input aria-label="To date" type="date" max={today()} className={sel} value={to} onChange={(e) => setTo(e.target.value)} /></div>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />Compare with previous period</label>
        <label className="flex items-center gap-2 text-sm">Group by<select className={sel} value={gran} onChange={(e) => setGran(e.target.value)}><option value="auto">Auto</option><option value="day">Day</option><option value="week">Week</option><option value="month">Month</option></select></label>
      </div>
      {!customReady && <p className="mt-3 text-sm text-muted-foreground">Choose a start and end date (start on or before end).</p>}
      {d && <p className="mt-2 text-xs text-muted-foreground">{new Date(d.range.from).toLocaleDateString(undefined, { timeZone: "UTC" })} – {new Date(d.range.to).toLocaleDateString(undefined, { timeZone: "UTC" })} · UTC · based on leads created in this period</p>}
      <div role="alert" className="text-sm text-destructive">{err}</div>

      {q.isError && <p role="alert" className="mt-6 text-destructive">Could not load analytics: {(q.error as Error).message}</p>}
      {q.isLoading && customReady && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded bg-muted" />)}</div>}

      {d && k && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="Total leads" value={String(k.total)} hint="Leads created in the selected period"><Delta cur={k.total} prev={p?.total} /></Kpi>
            <Kpi label="New leads" value={String(k.new)} hint="Created in the period and still in the New status"><Delta cur={k.new} prev={p?.new} /></Kpi>
            <Kpi label="Qualified leads" value={String(k.qualified)} hint="Created in the period and now Qualified, Proposal Sent, Negotiation or Won"><Delta cur={k.qualified} prev={p?.qualified} /></Kpi>
            <Kpi label="Won" value={String(k.won)}><Delta cur={k.won} prev={p?.won} /></Kpi>
            <Kpi label="Lost" value={String(k.lost)}><Delta cur={k.lost} prev={p?.lost} /></Kpi>
            <Kpi label="Lead conversion rate" value={k.conversionRate === null ? "-" : `${k.conversionRate.toFixed(1)}%`} hint="Share of leads created in the period that are now Won">{p?.conversionRate != null && k.conversionRate !== null && <p className="mt-1 text-xs text-muted-foreground">Previous period: {p.conversionRate.toFixed(1)}%</p>}</Kpi>
            <Kpi label="Avg. first response" value={k.avgResponseHours === null ? "-" : `${k.avgResponseHours.toFixed(1)} h`} hint="Time from creation to first move out of New"><p className="mt-1 text-xs text-muted-foreground">{k.respondedCount} responded lead{k.respondedCount === 1 ? "" : "s"}</p></Kpi>
            <div className="rounded-lg border border-border p-4"><p className="text-sm text-muted-foreground">Deal value by currency</p>
              {k.valueByCurrency.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No estimated values entered yet.</p> : (
                <ul className="mt-2 space-y-2 text-sm">{k.valueByCurrency.map((v) => <li key={v.currency}><span className="font-medium">{v.currency}</span> · open {money(v.openPipeline, v.currency)} · won {money(v.won, v.currency)}{v.avgWon !== null && ` · avg ${money(v.avgWon, v.currency)}`}</li>)}</ul>)}
              <p className="mt-2 text-xs text-muted-foreground">Currencies are never combined.</p></div>
          </div>

          {empty ? (
            <p className="mt-8 rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">No leads in this period yet. Charts appear as leads arrive.</p>
          ) : (
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div className="lg:col-span-2"><Panel title="Lead generation trend" note={`Leads created per ${d.range.granularity}`}><TrendChart data={d.trend.map((t) => ({ label: fmtBucket(t.date, d.range.granularity), value: t.count }))} /><DataTable head={[d.range.granularity, "Leads"]} rows={d.trend.map((t) => ({ label: fmtBucket(t.date, d.range.granularity), value: t.count }))} /></Panel></div>
              <Panel title="Lead conversion funnel" note="Leads currently at or beyond each stage"><FunnelViz stages={d.funnel.stages} /><DataTable head={["Stage", "Leads"]} rows={d.funnel.stages.map((s) => ({ label: s.stage, value: s.count }))} /><p className="mt-2 text-xs text-muted-foreground">Not in the funnel: {d.funnel.lost} Lost, {d.funnel.nurture} Nurture.</p></Panel>
              <Panel title="Lead sources" note="Traffic channel, derived from UTM tags and referrer"><Donut name="lead sources" data={named(d.channels, (s) => CHANNEL_LABELS[s] ?? pretty(s))} /><DataTable head={["Channel", "Leads"]} rows={named(d.channels, (s) => CHANNEL_LABELS[s] ?? pretty(s))} /></Panel>
              <Panel title="Country distribution"><HBar name="leads by country" data={named(d.countries, (s) => s)} /><DataTable head={["Country", "Leads"]} rows={named(d.countries, (s) => s)} /></Panel>
              <Panel title="Services demand"><HBar name="leads by service" data={named(d.services, pretty)} /><DataTable head={["Service", "Leads"]} rows={named(d.services, pretty)} /></Panel>
              <Panel title="Website enquiries" note="By the form the lead used"><HBar name="enquiries by type" data={named(d.enquiries, (s) => s)} /><DataTable head={["Type", "Leads"]} rows={named(d.enquiries, (s) => s)} /></Panel>
            </div>
          )}

          <BusinessSection params={new URLSearchParams({ range, ...(range === "custom" ? { from, to } : {}) }).toString()} />
          <p className="mt-6 text-xs text-muted-foreground">Not available: revenue by service (invoices are not yet linked to services) and automatic currency conversion (no rate source is configured).</p>
        </>
      )}
    </div>
  );
}
