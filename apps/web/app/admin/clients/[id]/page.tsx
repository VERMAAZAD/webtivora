"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CLIENT_STATUSES, hasPermission } from "@webtivora/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { badgeClass, fmtDate, pretty, type Wrapped } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { Card, Empty, Note, Skeleton, inputCls, useAction } from "@/lib/ui";

type D = { client: { _id: string; name: string; status: string; website?: string; country?: string; industry?: string; notes?: string }; users: { id: string; name: string; email: string; status: string }[]; projects: { _id: string; name: string; status: string; dueDate?: string }[] };
export default function ClientDetail() {
  const { id } = useParams<{ id: string }>(); const { user } = useAuth(); const qc = useQueryClient(); const canWrite = !!user && hasPermission(user.role, "clients:write");
  const q = useQuery({ queryKey: ["client", id], queryFn: () => api<Wrapped<D>>(`/clients/${id}`) });
  const act = useAction(() => qc.invalidateQueries({ queryKey: ["client", id] })); const [inv, setInv] = useState({ name: "", email: "" }); const [notes, setNotes] = useState<string | null>(null);
  if (q.isLoading) return <Skeleton />; if (q.isError || !q.data) return <p role="alert" className="text-destructive">Client not found. <Link className="underline" href="/admin/clients">Back</Link></p>;
  const { client, users, projects } = q.data.data; const patch = (b: object, ok = "Saved.") => act.run(() => api(`/clients/${id}`, { method: "PATCH", body: JSON.stringify(b) }), ok);
  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/admin/clients" className="hover:text-foreground">Clients</Link> / {client.name}</nav>
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-semibold">{client.name}</h1><span className={badgeClass(client.status === "active" ? "qualified" : "nurture")}>{pretty(client.status)}</span></div>
      <Note msg={act.msg} />
      <Card title="Details" id="d">
        <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm"><dt className="text-muted-foreground">Website</dt><dd>{client.website ?? "-"}</dd><dt className="text-muted-foreground">Country</dt><dd>{client.country ?? "-"}</dd><dt className="text-muted-foreground">Industry</dt><dd>{client.industry ?? "-"}</dd></dl>
        {canWrite && <label className="mt-4 block max-w-xs text-sm font-medium">Account status<select className={`${inputCls} mt-1`} value={client.status} onChange={(e) => patch({ status: e.target.value })}>{CLIENT_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select></label>}
        {client.status !== "active" && <p className="mt-2 text-xs text-muted-foreground">While not active, this company's users cannot access the portal.</p>}
        <label className="mt-4 block text-sm font-medium">Internal notes (never shown to the client)<textarea rows={3} disabled={!canWrite} className={`${inputCls} mt-1`} value={notes ?? client.notes ?? ""} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== null && notes !== (client.notes ?? "") && patch({ notes })} /></label>
      </Card>
      <Card title="Portal users" id="u">
        {users.length === 0 ? <Empty>No portal users yet. Invite the client's contact below.</Empty> : <ul className="divide-y divide-border text-sm">{users.map((u) => <li key={u.id} className="flex justify-between py-2"><span>{u.name} · {u.email}</span><span className="text-muted-foreground">{pretty(u.status)}</span></li>)}</ul>}
        {canWrite && <form className="mt-4 grid gap-3 sm:grid-cols-3" onSubmit={async (e) => { e.preventDefault(); if (await act.run(() => api(`/clients/${id}/invite`, { method: "POST", body: JSON.stringify(inv) }), "Invitation sent. They will get an email to set a password.")) setInv({ name: "", email: "" }); }}>
          <label className="text-sm font-medium">Name<input required className={`${inputCls} mt-1`} value={inv.name} onChange={(e) => setInv({ ...inv, name: e.target.value })} /></label>
          <label className="text-sm font-medium">Email<input required type="email" className={`${inputCls} mt-1`} value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value })} /></label>
          <div className="flex items-end"><Button type="submit" disabled={act.busy}>Send invitation</Button></div></form>}
      </Card>
      <Card title="Projects" id="p">
        {projects.length === 0 ? <Empty>No projects yet.</Empty> : <ul className="divide-y divide-border text-sm">{projects.map((p) => <li key={p._id} className="flex justify-between py-2"><Link className="text-accent hover:underline" href={`/admin/projects/${p._id}`}>{p.name}</Link><span className="text-muted-foreground">{pretty(p.status)}{p.dueDate ? ` · due ${fmtDate(p.dueDate)}` : ""}</span></li>)}</ul>}
        <Link className="mt-3 inline-block text-sm text-accent underline" href={`/admin/projects?client=${id}`}>Create a project for this client</Link>
      </Card>
    </div>
  );
}
