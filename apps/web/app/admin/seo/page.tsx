"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { hasPermission } from "@webtivora/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { badgeClass, fmtDate, pretty, type Paged } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { Card, Empty, Note, Skeleton, inputCls, useAction } from "@/lib/ui";

type A = { _id: string; title: string; status: string; auditDate: string; client?: { name: string }; summary_counts: { total: number; open: number; resolutionRate: number | null; bySeverity: Record<string, number> } };
export default function Audits() {
  const { user } = useAuth(); const qc = useQueryClient(); const canWrite = !!user && hasPermission(user.role, "seo:write"); const [status, setStatus] = useState("");
  const [f, setF] = useState({ client: "", title: "", summary: "" });
  const list = useQuery({ queryKey: ["audits", status], queryFn: () => api<Paged<A>>(`/seo-audits?limit=50${status ? `&status=${status}` : ""}`) });
  const clients = useQuery({ queryKey: ["clients-all"], queryFn: () => api<Paged<{ _id: string; name: string }>>("/clients?limit=100&status=active"), enabled: canWrite });
  const act = useAction(() => qc.invalidateQueries({ queryKey: ["audits"] }));
  return (
    <div className="space-y-6"><h1 className="text-3xl font-semibold">SEO audits</h1>
      <p className="max-w-2xl text-sm text-muted-foreground">Audits are written and reviewed by your team. Nothing here is generated automatically: every finding is entered or confirmed by a specialist.</p>
      <select aria-label="Filter by status" className={`${inputCls} max-w-xs`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All audits</option><option value="draft">Drafts</option><option value="published">Published</option></select>
      {list.isLoading ? <Skeleton /> : list.isError ? <p role="alert" className="text-destructive">Could not load audits.</p> : list.data!.data.length === 0 ? <Empty>No audits yet.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full text-left text-sm"><thead className="bg-muted/50 text-muted-foreground"><tr><th className="p-3">Audit</th><th className="p-3">Client</th><th className="p-3">Status</th><th className="p-3">Findings</th><th className="p-3">Open</th><th className="p-3">Critical/High</th><th className="p-3">Date</th></tr></thead>
          <tbody>{list.data!.data.map((a) => <tr key={a._id} className="border-t border-border"><td className="p-3"><Link className="font-medium text-accent hover:underline" href={`/admin/seo/${a._id}`}>{a.title}</Link></td><td className="p-3">{a.client?.name}</td><td className="p-3"><span className={badgeClass(a.status === "published" ? "qualified" : "nurture")}>{pretty(a.status)}</span></td><td className="p-3">{a.summary_counts.total}</td><td className="p-3">{a.summary_counts.open}</td><td className="p-3">{a.summary_counts.bySeverity.critical + a.summary_counts.bySeverity.high}</td><td className="p-3">{fmtDate(a.auditDate)}</td></tr>)}</tbody></table></div>
      )}
      {canWrite && <Card title="New audit" id="na"><form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); if (await act.run(() => api("/seo-audits", { method: "POST", body: JSON.stringify({ client: f.client, title: f.title, summary: f.summary || undefined }) }), "Draft audit created.")) setF({ client: "", title: "", summary: "" }); }}>
        <label className="text-sm font-medium">Client<select required className={`${inputCls} mt-1`} value={f.client} onChange={(e) => setF({ ...f, client: e.target.value })}><option value="">Select…</option>{clients.data?.data.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
        <label className="text-sm font-medium">Title<input required minLength={3} className={`${inputCls} mt-1`} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
        <label className="text-sm font-medium sm:col-span-2">Summary (optional, shown in the report)<textarea rows={3} className={`${inputCls} mt-1`} value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} /></label>
        <div className="sm:col-span-2"><Button type="submit" disabled={act.busy}>Create draft</Button><Note msg={act.msg} /></div></form></Card>}
    </div>
  );
}
