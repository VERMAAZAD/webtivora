"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { COUNTRIES, hasPermission } from "@webtivora/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { badgeClass, fmtDate, pretty, type Paged } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { Card, Empty, Note, Skeleton, inputCls, useAction } from "@/lib/ui";

type C = { _id: string; name: string; status: string; country?: string; industry?: string; createdAt: string };
export default function Clients() {
  const { user } = useAuth(); const qc = useQueryClient(); const canWrite = !!user && hasPermission(user.role, "clients:write");
  const [q, setQ] = useState(""); const [f, setF] = useState({ name: "", website: "", country: "", industry: "" });
  const list = useQuery({ queryKey: ["clients", q], queryFn: () => api<Paged<C>>(`/clients?limit=50${q ? `&q=${encodeURIComponent(q)}` : ""}`) });
  const act = useAction(() => qc.invalidateQueries({ queryKey: ["clients"] }));
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Clients</h1>
      <input aria-label="Search clients" placeholder="Search by company name…" className={`${inputCls} max-w-sm`} value={q} onChange={(e) => setQ(e.target.value)} />
      {list.isLoading ? <Skeleton /> : list.isError ? <p role="alert" className="text-destructive">Could not load clients.</p> : list.data!.data.length === 0 ? <Empty>No clients yet. Convert a qualified lead or add one below.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full text-left text-sm"><thead className="bg-muted/50 text-muted-foreground"><tr><th className="p-3">Company</th><th className="p-3">Status</th><th className="p-3">Country</th><th className="p-3">Added</th></tr></thead>
          <tbody>{list.data!.data.map((c) => <tr key={c._id} className="border-t border-border"><td className="p-3"><Link className="font-medium text-accent hover:underline" href={`/admin/clients/${c._id}`}>{c.name}</Link></td><td className="p-3"><span className={badgeClass(c.status === "active" ? "qualified" : "nurture")}>{pretty(c.status)}</span></td><td className="p-3">{c.country ?? "-"}</td><td className="p-3">{fmtDate(c.createdAt)}</td></tr>)}</tbody></table></div>
      )}
      {canWrite && (
        <Card title="Add a client" id="add">
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); if (await act.run(() => api("/clients", { method: "POST", body: JSON.stringify({ ...f, country: f.country || undefined, website: f.website || undefined, industry: f.industry || undefined }) }), "Client added.")) setF({ name: "", website: "", country: "", industry: "" }); }}>
            <label className="text-sm font-medium">Company name<input required minLength={2} className={`${inputCls} mt-1`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label className="text-sm font-medium">Website<input className={`${inputCls} mt-1`} value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></label>
            <label className="text-sm font-medium">Country<select className={`${inputCls} mt-1`} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })}><option value="">-</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="text-sm font-medium">Industry<input className={`${inputCls} mt-1`} value={f.industry} onChange={(e) => setF({ ...f, industry: e.target.value })} /></label>
            <div className="sm:col-span-2"><Button type="submit" disabled={act.busy}>Add client</Button><Note msg={act.msg} /></div>
          </form>
        </Card>
      )}
    </div>
  );
}
