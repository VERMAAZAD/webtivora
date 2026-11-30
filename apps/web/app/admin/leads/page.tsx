"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { COUNTRIES, LEAD_STATUSES, SERVICE_SLUGS, hasPermission } from "@webtivora/shared";
import { api, API_BASE } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { badgeClass, fmtDate, pretty, statusLabel, type LeadRow, type Paged, type Wrapped } from "@/lib/leads";
import { Button } from "@/components/ui/button";

const sel = "rounded-md border border-border bg-background px-2 py-2 text-sm";

export default function LeadsPage() {
  const { user } = useAuth(); const qc = useQueryClient();
  const canWrite = !!user && hasPermission(user.role, "leads:write");
  const [f, setF] = useState({ q: "", status: "", country: "", service: "", assignedTo: "", followUp: false, sort: "createdAt", order: "desc", page: 1 });
  const [debounced, setDebounced] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [bulk, setBulk] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => { const t = setTimeout(() => setDebounced(f.q), 300); return () => clearTimeout(t); }, [f.q]);

  const params = new URLSearchParams({ page: String(f.page), limit: "20", sort: f.sort, order: f.order });
  if (debounced) params.set("q", debounced);
  for (const k of ["status", "country", "service", "assignedTo"] as const) if (f[k]) params.set(k, f[k]);
  if (f.followUp) params.set("followUp", "due");

  const leads = useQuery({ queryKey: ["leads", params.toString()], queryFn: () => api<Paged<LeadRow>>(`/leads?${params}`), placeholderData: (p) => p });
  const staff = useQuery({ queryKey: ["assignees"], queryFn: () => api<Wrapped<{ id: string; name: string }[]>>("/leads/assignees") });
  const bulkMut = useMutation({
    mutationFn: () => api<Wrapped<{ updated: number }>>("/leads/bulk-status", { method: "POST", body: JSON.stringify({ ids: picked, status: bulk }) }),
    onSuccess: (r) => { setNotice(`${r.data.updated} lead(s) updated.`); setPicked([]); setBulk(""); qc.invalidateQueries({ queryKey: ["leads"] }); qc.invalidateQueries({ queryKey: ["board"] }); },
    onError: (e: Error) => setNotice(e.message),
  });
  const set = (patch: Partial<typeof f>) => { setF((s) => ({ ...s, page: 1, ...patch })); setPicked([]); };

  async function exportCsv() {
    const p = new URLSearchParams(params); p.delete("page"); p.delete("limit");
    const res = await fetch(`${API_BASE}/leads/export.csv?${p}`, { credentials: "include" });
    if (!res.ok) return setNotice("Export failed.");
    const a = document.createElement("a"); a.href = URL.createObjectURL(await res.blob()); a.download = "webtivora-leads.csv"; a.click(); URL.revokeObjectURL(a.href);
  }
  const rows = leads.data?.data ?? []; const meta = leads.data?.meta;
  const allPicked = rows.length > 0 && rows.every((r) => picked.includes(r._id));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Leads</h1>
        <Button variant="outline" onClick={exportCsv}>Export CSV</Button>
      </div>
      <div className="mt-6 flex flex-wrap gap-2" role="search">
        <input aria-label="Search leads" placeholder="Search name, email, company, reference…" className={`${sel} w-72`} value={f.q} onChange={(e) => set({ q: e.target.value })} />
        <select aria-label="Status" className={sel} value={f.status} onChange={(e) => set({ status: e.target.value })}><option value="">All statuses</option>{LEAD_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select>
        <select aria-label="Country" className={sel} value={f.country} onChange={(e) => set({ country: e.target.value })}><option value="">All countries</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Service" className={sel} value={f.service} onChange={(e) => set({ service: e.target.value })}><option value="">All services</option>{SERVICE_SLUGS.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select>
        <select aria-label="Assignee" className={sel} value={f.assignedTo} onChange={(e) => set({ assignedTo: e.target.value })}><option value="">Anyone</option><option value="unassigned">Unassigned</option>{staff.data?.data.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
        <select aria-label="Sort" className={sel} value={`${f.sort}:${f.order}`} onChange={(e) => { const [sort, order] = e.target.value.split(":"); set({ sort, order }); }}>
          <option value="createdAt:desc">Newest first</option><option value="createdAt:asc">Oldest first</option><option value="score.total:desc">Highest score</option><option value="followUpAt:asc">Follow-up soonest</option><option value="fullName:asc">Name A–Z</option>
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.followUp} onChange={(e) => set({ followUp: e.target.checked })} />Follow-ups due</label>
      </div>

      {canWrite && picked.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/40 p-3 text-sm">
          <span>{picked.length} selected</span>
          <select aria-label="Bulk status" className={sel} value={bulk} onChange={(e) => setBulk(e.target.value)}><option value="">Change status to…</option>{LEAD_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select>
          <Button disabled={!bulk || bulkMut.isPending} onClick={() => bulkMut.mutate()}>Apply</Button>
        </div>
      )}
      <div aria-live="polite" className="mt-3 min-h-5 text-sm text-muted-foreground">{notice}</div>

      <div className="mt-2 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-muted/50 text-muted-foreground"><tr>
            {canWrite && <th className="w-10 p-3"><input type="checkbox" aria-label="Select all" checked={allPicked} onChange={() => setPicked(allPicked ? [] : rows.map((r) => r._id))} /></th>}
            <th className="p-3">Lead</th><th className="p-3">Service</th><th className="p-3">Status</th><th className="p-3">Priority</th><th className="p-3">Score</th><th className="p-3">Assigned</th><th className="p-3">Created</th>
          </tr></thead>
          <tbody>
            {leads.isLoading && Array.from({ length: 5 }, (_, i) => <tr key={i}><td colSpan={8} className="p-3"><div className="h-5 animate-pulse rounded bg-muted" /></td></tr>)}
            {leads.isError && <tr><td colSpan={8} className="p-6 text-destructive" role="alert">Could not load leads. {(leads.error as Error).message}</td></tr>}
            {!leads.isLoading && !leads.isError && rows.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No leads match these filters yet.</td></tr>}
            {rows.map((l) => (
              <tr key={l._id} className="border-t border-border hover:bg-muted/30">
                {canWrite && <td className="p-3"><input type="checkbox" aria-label={`Select ${l.fullName}`} checked={picked.includes(l._id)} onChange={() => setPicked((p) => p.includes(l._id) ? p.filter((x) => x !== l._id) : [...p, l._id])} /></td>}
                <td className="p-3"><Link href={`/admin/leads/${l._id}`} className="font-medium text-accent hover:underline">{l.fullName}</Link><div className="text-xs text-muted-foreground">{l.reference} · {l.company || l.email}</div></td>
                <td className="p-3">{pretty(l.service)}</td>
                <td className="p-3"><span className={badgeClass(l.status)}>{statusLabel(l.status)}</span></td>
                <td className="p-3"><span className={badgeClass(l.priority)}>{pretty(l.priority)}</span></td>
                <td className="p-3">{l.score ? `${l.score.total}/${l.score.max}` : "-"}</td>
                <td className="p-3">{l.assignedTo?.name ?? <span className="text-muted-foreground">Unassigned</span>}</td>
                <td className="p-3 whitespace-nowrap">{fmtDate(l.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {meta && meta.pages > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{meta.total} lead{meta.total === 1 ? "" : "s"} · page {meta.page} of {meta.pages}</span>
          <div className="flex gap-2"><Button variant="outline" disabled={f.page <= 1} onClick={() => setF((s) => ({ ...s, page: s.page - 1 }))}>Previous</Button><Button variant="outline" disabled={f.page >= meta.pages} onClick={() => setF((s) => ({ ...s, page: s.page + 1 }))}>Next</Button></div>
        </div>
      )}
    </div>
  );
}
