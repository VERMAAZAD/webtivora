"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MILESTONE_STATUSES, PROJECT_STATUSES, TASK_STATUSES, hasPermission } from "@webtivora/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDate, fmtDateTime, pretty, type Wrapped } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { Card, Empty, Note, Progress, Skeleton, inputCls, toDateInput, useAction } from "@/lib/ui";

type D = { project: { _id: string; name: string; status: string; progress: number; description?: string; dueDate?: string; client: { _id: string; name: string } }; milestones: { _id: string; title: string; status: string; dueDate?: string }[]; tasks: { _id: string; title: string; status: string; dueDate?: string; clientVisible: boolean; assignee?: { name: string } }[]; updates: { _id: string; body: string; clientVisible: boolean; createdAt: string; author?: { name: string } }[] };
export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>(); const { user } = useAuth(); const qc = useQueryClient();
  const canWrite = !!user && hasPermission(user.role, "projects:write"), canTask = !!user && hasPermission(user.role, "tasks:write");
  const q = useQuery({ queryKey: ["project", id], queryFn: () => api<Wrapped<D>>(`/projects/${id}`) });
  const staff = useQuery({ queryKey: ["assignees"], queryFn: () => api<{ data: { id: string; name: string }[] }>("/leads/assignees"), enabled: canTask });
  const act = useAction(() => { qc.invalidateQueries({ queryKey: ["project", id] }); qc.invalidateQueries({ queryKey: ["projects"] }); });
  const [ms, setMs] = useState({ title: "", dueDate: "" }); const [tk, setTk] = useState({ title: "", assignee: "", dueDate: "", clientVisible: false }); const [up, setUp] = useState({ body: "", clientVisible: false });
  if (q.isLoading) return <Skeleton />; if (q.isError || !q.data) return <p role="alert" className="text-destructive">Project not found. <Link className="underline" href="/admin/projects">Back</Link></p>;
  const { project: p, milestones, tasks, updates } = q.data.data; const call = (path: string, method: string, body?: object, ok?: string) => act.run(() => api(path, { method, body: body ? JSON.stringify(body) : undefined }), ok);
  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/admin/projects" className="hover:text-foreground">Projects</Link> / {p.name}</nav>
      <div className="flex flex-wrap items-center gap-4"><h1 className="text-3xl font-semibold">{p.name}</h1><Link className="text-accent underline" href={`/admin/clients/${p.client._id}`}>{p.client.name}</Link><Progress value={p.progress} /></div>
      <Note msg={act.msg} />
      <Card title="Status" id="s"><label className="block max-w-xs text-sm font-medium">Project status<select disabled={!canWrite} className={`${inputCls} mt-1`} value={p.status} onChange={(e) => call(`/projects/${id}`, "PATCH", { status: e.target.value }, "Status updated. The client was notified.")}>{PROJECT_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select></label>{p.description && <p className="mt-3 text-sm text-muted-foreground">{p.description}</p>}</Card>

      <Card title="Milestones" id="m">
        {milestones.length === 0 ? <Empty>No milestones yet.</Empty> : <ul className="divide-y divide-border text-sm">{milestones.map((m) => <li key={m._id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span>{m.title}{m.dueDate && <span className="text-muted-foreground"> · due {fmtDate(m.dueDate)}</span>}</span>
          <span className="flex gap-2"><select aria-label={`Status of ${m.title}`} disabled={!canWrite} className="rounded border border-border bg-background px-1 py-1 text-xs" value={m.status} onChange={(e) => call(`/projects/${id}/milestones/${m._id}`, "PATCH", { status: e.target.value })}>{MILESTONE_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select>{canWrite && <button className="text-xs text-destructive underline" onClick={() => window.confirm("Delete this milestone?") && call(`/projects/${id}/milestones/${m._id}`, "DELETE")}>Delete</button>}</span></li>)}</ul>}
        {canWrite && <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await call(`/projects/${id}/milestones`, "POST", { title: ms.title, dueDate: ms.dueDate || undefined })) setMs({ title: "", dueDate: "" }); }}><label className="text-sm font-medium">New milestone<input required minLength={2} className={`${inputCls} mt-1`} value={ms.title} onChange={(e) => setMs({ ...ms, title: e.target.value })} /></label><label className="text-sm font-medium">Due<input type="date" className={`${inputCls} mt-1`} value={ms.dueDate} onChange={(e) => setMs({ ...ms, dueDate: e.target.value })} /></label><Button type="submit" disabled={act.busy}>Add</Button></form>}
      </Card>

      <Card title="Tasks" id="t">
        {tasks.length === 0 ? <Empty>No tasks yet.</Empty> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-muted-foreground"><tr><th className="py-2">Task</th><th>Assignee</th><th>Due</th><th>Client sees</th><th>Status</th><th /></tr></thead><tbody>{tasks.map((t) => <tr key={t._id} className="border-t border-border"><td className="py-2">{t.title}</td><td>{t.assignee?.name ?? "-"}</td><td>{fmtDate(t.dueDate)}</td>
          <td><input type="checkbox" aria-label={`Visible to client: ${t.title}`} disabled={!canTask} checked={t.clientVisible} onChange={(e) => call(`/tasks/${t._id}`, "PATCH", { clientVisible: e.target.checked })} /></td>
          <td><select aria-label={`Status of ${t.title}`} disabled={!canTask} className="rounded border border-border bg-background px-1 py-1 text-xs" value={t.status} onChange={(e) => call(`/tasks/${t._id}`, "PATCH", { status: e.target.value })}>{TASK_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select></td>
          <td>{canTask && <button className="text-xs text-destructive underline" onClick={() => window.confirm("Delete this task?") && call(`/tasks/${t._id}`, "DELETE")}>Delete</button>}</td></tr>)}</tbody></table></div>}
        {canTask && <form className="mt-3 grid gap-2 sm:grid-cols-5" onSubmit={async (e) => { e.preventDefault(); if (await call("/tasks", "POST", { project: id, title: tk.title, assignee: tk.assignee || undefined, dueDate: tk.dueDate || undefined, clientVisible: tk.clientVisible })) setTk({ title: "", assignee: "", dueDate: "", clientVisible: false }); }}>
          <label className="text-sm font-medium sm:col-span-2">New task<input required minLength={2} className={`${inputCls} mt-1`} value={tk.title} onChange={(e) => setTk({ ...tk, title: e.target.value })} /></label>
          <label className="text-sm font-medium">Assignee<select className={`${inputCls} mt-1`} value={tk.assignee} onChange={(e) => setTk({ ...tk, assignee: e.target.value })}><option value="">Unassigned</option>{staff.data?.data.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
          <label className="text-sm font-medium">Due<input type="date" className={`${inputCls} mt-1`} value={tk.dueDate} onChange={(e) => setTk({ ...tk, dueDate: e.target.value })} /></label>
          <div className="flex items-end gap-2"><label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={tk.clientVisible} onChange={(e) => setTk({ ...tk, clientVisible: e.target.checked })} />Client sees</label><Button type="submit" disabled={act.busy}>Add</Button></div></form>}
      </Card>

      <Card title="Updates and internal notes" id="u">
        {canWrite && <form className="mb-4" onSubmit={async (e) => { e.preventDefault(); if (await call(`/projects/${id}/updates`, "POST", up, up.clientVisible ? "Update shared with the client." : "Internal note saved.")) setUp({ body: "", clientVisible: false }); }}>
          <label className="text-sm font-medium">Write an update<textarea required rows={3} className={`${inputCls} mt-1`} value={up.body} onChange={(e) => setUp({ ...up, body: e.target.value })} /></label>
          <div className="mt-2 flex items-center gap-4"><Button type="submit" disabled={act.busy}>Post</Button><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={up.clientVisible} onChange={(e) => setUp({ ...up, clientVisible: e.target.checked })} />Share with client (otherwise internal only)</label></div></form>}
        {updates.length === 0 ? <Empty>No updates yet.</Empty> : <ol className="space-y-3">{updates.map((u) => <li key={u._id} className={`rounded-lg p-3 text-sm ${u.clientVisible ? "bg-muted/50" : "border border-dashed border-warning"}`}><p className="whitespace-pre-wrap">{u.body}</p><p className="mt-1 text-xs text-muted-foreground">{u.author?.name ?? "System"} · {fmtDateTime(u.createdAt)} · {u.clientVisible ? "visible to client" : "internal only"}</p></li>)}</ol>}
      </Card>
    </div>
  );
}
