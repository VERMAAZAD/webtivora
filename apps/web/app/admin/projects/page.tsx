"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PROJECT_STATUSES, SERVICE_SLUGS, hasPermission } from "@webtivora/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { badgeClass, fmtDate, pretty, type Paged } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { Card, Empty, Note, Progress, Skeleton, inputCls, useAction } from "@/lib/ui";

type P = { _id: string; name: string; status: string; dueDate?: string; progress: number; client?: { name: string } };
function Inner() {
  const { user } = useAuth(); const qc = useQueryClient(); const canWrite = !!user && hasPermission(user.role, "projects:write");
  const pre = useSearchParams().get("client") ?? ""; const [status, setStatus] = useState("");
  const [f, setF] = useState({ client: pre, name: "", description: "", dueDate: "", services: [] as string[], team: [] as string[] });
  const list = useQuery({ queryKey: ["projects", status], queryFn: () => api<Paged<P>>(`/projects?limit=50${status ? `&status=${status}` : ""}`) });
  const clients = useQuery({ queryKey: ["clients-all"], queryFn: () => api<Paged<{ _id: string; name: string }>>("/clients?limit=100&status=active"), enabled: canWrite });
  const staff = useQuery({ queryKey: ["assignees"], queryFn: () => api<{ data: { id: string; name: string }[] }>("/leads/assignees"), enabled: canWrite });
  const act = useAction(() => qc.invalidateQueries({ queryKey: ["projects"] })); const tog = (k: "services" | "team", v: string) => setF((s) => ({ ...s, [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] }));
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Projects</h1>
      <select aria-label="Filter by status" className={`${inputCls} max-w-xs`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{PROJECT_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select>
      {list.isLoading ? <Skeleton /> : list.isError ? <p role="alert" className="text-destructive">Could not load projects.</p> : list.data!.data.length === 0 ? <Empty>No projects found.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full text-left text-sm"><thead className="bg-muted/50 text-muted-foreground"><tr><th className="p-3">Project</th><th className="p-3">Client</th><th className="p-3">Status</th><th className="p-3">Progress</th><th className="p-3">Due</th></tr></thead>
          <tbody>{list.data!.data.map((p) => <tr key={p._id} className="border-t border-border"><td className="p-3"><Link className="font-medium text-accent hover:underline" href={`/admin/projects/${p._id}`}>{p.name}</Link></td><td className="p-3">{p.client?.name}</td><td className="p-3"><span className={badgeClass(p.status === "completed" ? "won" : p.status === "on_hold" ? "contacted" : "new")}>{pretty(p.status)}</span></td><td className="p-3"><Progress value={p.progress} /></td><td className="p-3">{fmtDate(p.dueDate)}</td></tr>)}</tbody></table></div>
      )}
      {canWrite && (
        <Card title="New project" id="np">
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); if (await act.run(() => api("/projects", { method: "POST", body: JSON.stringify({ client: f.client, name: f.name, description: f.description || undefined, dueDate: f.dueDate || undefined, services: f.services, team: f.team }) }), "Project created. The client's users were notified.")) setF({ ...f, name: "", description: "", dueDate: "", services: [], team: [] }); }}>
            <label className="text-sm font-medium">Client<select required className={`${inputCls} mt-1`} value={f.client} onChange={(e) => setF({ ...f, client: e.target.value })}><option value="">Select…</option>{clients.data?.data.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
            <label className="text-sm font-medium">Project name<input required minLength={2} className={`${inputCls} mt-1`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label className="text-sm font-medium sm:col-span-2">Description (visible to the client)<textarea rows={2} className={`${inputCls} mt-1`} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
            <label className="text-sm font-medium">Due date<input type="date" className={`${inputCls} mt-1`} value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></label>
            <fieldset className="text-sm"><legend className="font-medium">Services</legend><div className="mt-1 flex flex-wrap gap-x-3">{SERVICE_SLUGS.map((s) => <label key={s} className="flex items-center gap-1"><input type="checkbox" checked={f.services.includes(s)} onChange={() => tog("services", s)} />{pretty(s)}</label>)}</div></fieldset>
            <fieldset className="text-sm sm:col-span-2"><legend className="font-medium">Team</legend><div className="mt-1 flex flex-wrap gap-x-4">{staff.data?.data.map((u) => <label key={u.id} className="flex items-center gap-1"><input type="checkbox" checked={f.team.includes(u.id)} onChange={() => tog("team", u.id)} />{u.name}</label>)}</div></fieldset>
            <div className="sm:col-span-2"><Button type="submit" disabled={act.busy || !f.client}>Create project</Button><Note msg={act.msg} /></div>
          </form>
        </Card>
      )}
    </div>
  );
}
export default function Projects() { return <Suspense><Inner /></Suspense>; }
