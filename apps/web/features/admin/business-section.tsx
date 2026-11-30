"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtBucket } from "@/lib/analytics";
import { money } from "@/lib/money";
import { pretty } from "@/lib/leads";
import { DataTable } from "@/features/admin/data-table";

const Skel = () => <div className="h-64 animate-pulse rounded bg-muted" />;
const MoneyBars = dynamic(() => import("@/features/admin/charts").then((m) => m.MoneyBars), { ssr: false, loading: Skel });
const HBar = dynamic(() => import("@/features/admin/charts").then((m) => m.HBar), { ssr: false, loading: Skel });
type Cur = { currency: string; invoiced: number; collected: number; outstanding: number; overdue: number; series: { date: string; invoiced: number; collected: number }[]; topClients: { name: string; invoiced: number }[] };
type B = { range: { from: string; to: string }; currencies: Cur[]; invoiceStatus: { key: string; count: number }[]; clients: { active: number }; projects: { active: number; pending: number; onHold: number; completed: number; delayed: number } };
const Kpi = ({ label, value, hint }: { label: string; value: string | number; hint?: string }) => <div className="rounded-lg border border-border p-4" title={hint}><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-3xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>{value}</p></div>;
const Panel = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => <section className="rounded-lg border border-border p-5"><h2 className="font-semibold">{title}</h2>{note && <p className="mb-2 text-xs text-muted-foreground">{note}</p>}{children}</section>;

export function BusinessSection({ params }: { params: string }) {
  const [cur, setCur] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["analytics-business", params], queryFn: () => api<{ data: B }>(`/analytics/business?${params}`), placeholderData: (p) => p }); const d = q.data?.data;
  if (q.isLoading) return <div className="mt-8 h-40 animate-pulse rounded bg-muted" />; if (q.isError || !d) return <p role="alert" className="mt-8 text-destructive">Could not load finance and operations data.</p>;
  const active = d.currencies.find((c) => c.currency === cur) ?? d.currencies[0]; const g = d.range ? "month" : "month";
  const ops = [{ label: "Active", value: d.projects.active }, { label: "Completed", value: d.projects.completed }, { label: "Delayed", value: d.projects.delayed }, { label: "Pending", value: d.projects.pending }, { label: "On hold", value: d.projects.onHold }];
  const statuses = d.invoiceStatus.map((s) => ({ label: pretty(s.key), value: s.count })).filter((s) => s.value > 0);
  return (
    <div className="mt-10 space-y-6">
      <h2 className="text-2xl font-semibold">Revenue and operations</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Kpi label="Active clients" value={d.clients.active} /><Kpi label="Active projects" value={d.projects.active} hint="Planning, In Progress or Review" /><Kpi label="Completed projects" value={d.projects.completed} /><Kpi label="Delayed projects" value={d.projects.delayed} hint="Past their due date and not completed or cancelled" /></div>
      <Panel title="Project performance" note="Current snapshot of all projects"><HBar name="projects by state" data={ops} /><DataTable head={["State", "Projects"]} rows={ops} /></Panel>
      {d.currencies.length === 0 ? <p className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">No issued invoices or payments in this period yet. Revenue figures appear here once invoices are issued and payments recorded.</p> : active && (<>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Currency">{d.currencies.map((c) => <button key={c.currency} aria-pressed={c.currency === active.currency} onClick={() => setCur(c.currency)} className={`rounded-md border px-3 py-1.5 text-sm ${c.currency === active.currency ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`}>{c.currency}</button>)}<span className="text-xs text-muted-foreground">Figures are per currency and never converted or combined.</span></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Kpi label={`Total invoiced (${active.currency})`} value={money(active.invoiced, active.currency)} hint="Invoices issued in the period, excluding drafts and cancelled" /><Kpi label={`Total collected (${active.currency})`} value={money(active.collected, active.currency)} hint="Completed payments dated in the period; refunds excluded" /><Kpi label={`Outstanding (${active.currency})`} value={money(active.outstanding, active.currency)} hint="Unpaid balance of all issued invoices, any date" /><Kpi label={`Overdue (${active.currency})`} value={money(active.overdue, active.currency)} hint="Unpaid balance past the due date" /></div>
        <Panel title="Invoiced vs collected by month" note={`${active.currency}, UTC`}><MoneyBars currency={active.currency} data={active.series.map((s) => ({ label: fmtBucket(s.date, g), invoiced: s.invoiced, collected: s.collected }))} /><DataTable head={["Month", "Invoiced / collected"]} rows={active.series.map((x) => ({ label: fmtBucket(x.date, g), value: `${money(x.invoiced, active.currency)} / ${money(x.collected, active.currency)}` }))} /></Panel>
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Invoice status" note="Invoices issued in the period (all currencies, counted not summed)">{statuses.length === 0 ? <p className="text-sm text-muted-foreground">No invoices issued in this period.</p> : <><HBar name="invoices by status" data={statuses} /><DataTable head={["Status", "Invoices"]} rows={statuses} /></>}</Panel>
          <Panel title={`Revenue by client (${active.currency})`} note="Invoiced in the period"><ul className="divide-y divide-border text-sm">{active.topClients.length === 0 ? <li className="py-2 text-muted-foreground">No data.</li> : active.topClients.map((c) => <li key={c.name} className="flex justify-between py-2"><span>{c.name}</span><span>{money(c.invoiced, active.currency)}</span></li>)}</ul></Panel>
        </div>
      </>)}
    </div>
  );
}
