"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { hasPermission } from "@webtivora/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDateTime, type Paged } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { Empty, Skeleton, inputCls } from "@/lib/ui";

type Log = { _id: string; action: string; targetType?: string; target?: string; ip?: string; createdAt: string; actor?: { name: string; email: string; role: string } | null; meta?: Record<string, unknown> };
const GROUPS = ["auth.", "user.", "lead.", "client.", "project.", "seo_audit.", "invoice.", "payment.", "settings.", "analytics.", "blog_post.", "account."];
export default function AuditLogs() {
  const { user } = useAuth(); const [action, setAction] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [page, setPage] = useState(1);
  const allowed = !!user && hasPermission(user.role, "audit:read");
  const qs = new URLSearchParams({ page: String(page), limit: "50", ...(action && { action }), ...(from && { from }), ...(to && { to: `${to}T23:59:59.999Z` }) });
  const q = useQuery({ queryKey: ["audit-logs", qs.toString()], queryFn: () => api<Paged<Log>>(`/audit-logs?${qs}`), enabled: allowed, placeholderData: (p) => p });
  if (user && !allowed) return <p className="text-muted-foreground">Only administrators can view the audit log.</p>;
  const meta = q.data?.meta; const reset = (fn: () => void) => { fn(); setPage(1); };
  return (
    <div className="space-y-6"><h1 className="text-3xl font-semibold">Audit log</h1>
      <p className="max-w-2xl text-sm text-muted-foreground">A record of sensitive actions: sign-ins, role and status changes, publishing, invoices, payments, exports and settings. Entries cannot be edited or deleted here.</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">Action<select className={`${inputCls} mt-1`} value={action} onChange={(e) => reset(() => setAction(e.target.value))}><option value="">All actions</option>{GROUPS.map((g) => <option key={g} value={g}>{g.replace(/[._]/g, " ").trim()}…</option>)}</select></label>
        <label className="text-sm font-medium">From<input type="date" className={`${inputCls} mt-1`} value={from} onChange={(e) => reset(() => setFrom(e.target.value))} /></label>
        <label className="text-sm font-medium">To<input type="date" className={`${inputCls} mt-1`} value={to} onChange={(e) => reset(() => setTo(e.target.value))} /></label>
      </div>
      {q.isLoading ? <Skeleton /> : q.isError ? <p role="alert" className="text-destructive">Could not load the audit log.</p> : q.data!.data.length === 0 ? <Empty>No entries match these filters.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-muted/50 text-muted-foreground"><tr><th className="p-3">When</th><th className="p-3">Who</th><th className="p-3">Action</th><th className="p-3">Target</th><th className="p-3">Details</th><th className="p-3">IP</th></tr></thead>
          <tbody>{q.data!.data.map((l) => <tr key={l._id} className="border-t border-border align-top"><td className="whitespace-nowrap p-3">{fmtDateTime(l.createdAt)}</td><td className="p-3">{l.actor ? <>{l.actor.name}<div className="text-xs text-muted-foreground">{l.actor.role.replace("_", " ")}</div></> : <span className="text-muted-foreground">System / visitor</span>}</td><td className="p-3 font-mono text-xs">{l.action}</td><td className="p-3 text-xs">{l.targetType}{l.target ? ` · ${l.target.slice(-6)}` : ""}</td><td className="max-w-xs break-words p-3 text-xs text-muted-foreground">{l.meta ? JSON.stringify(l.meta).slice(0, 160) : ""}</td><td className="p-3 text-xs">{l.ip}</td></tr>)}</tbody></table></div>
      )}
      {meta && meta.pages > 1 && <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{meta.total} entries · page {meta.page} of {meta.pages}</span><div className="flex gap-2"><Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="outline" disabled={page >= meta.pages} onClick={() => setPage(page + 1)}>Next</Button></div></div>}
    </div>
  );
}
