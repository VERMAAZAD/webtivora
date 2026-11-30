"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtDate, fmtDateTime, pretty } from "@/lib/leads";
import { Card, Empty, Progress, Skeleton } from "@/lib/ui";

type D = { project: { name: string; description?: string; scope?: string; status: string; dueDate?: string; progress: number }; milestones: { _id: string; title: string; status: string; dueDate?: string }[]; tasks: { _id: string; title: string; status: string; dueDate?: string }[]; updates: { _id: string; body: string; createdAt: string }[] };
export default function ProjectView() {
  const { id } = useParams<{ id: string }>(); const q = useQuery({ queryKey: ["portal-project", id], queryFn: () => api<{ data: D }>(`/portal/projects/${id}`) });
  if (q.isLoading) return <Skeleton />; if (q.isError || !q.data) return <p role="alert" className="text-destructive">Project not found. <Link className="underline" href="/dashboard/projects">Back to projects</Link></p>;
  const { project: p, milestones, tasks, updates } = q.data.data;
  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/dashboard/projects" className="hover:text-foreground">My projects</Link> / {p.name}</nav>
      <div><h1 className="text-3xl font-semibold">{p.name}</h1><p className="mt-1 text-muted-foreground">{pretty(p.status)}{p.dueDate ? ` · due ${fmtDate(p.dueDate)}` : ""}</p><div className="mt-3"><Progress value={p.progress} /></div></div>
      {(p.description || p.scope) && <Card title="About this project">{p.description && <p className="whitespace-pre-wrap text-sm">{p.description}</p>}{p.scope && <><h3 className="mt-3 text-sm font-medium">Scope</h3><p className="whitespace-pre-wrap text-sm">{p.scope}</p></>}</Card>}
      <Card title="Milestones" id="m">{milestones.length === 0 ? <Empty>No milestones yet.</Empty> : <ul className="divide-y divide-border text-sm">{milestones.map((m) => <li key={m._id} className="flex justify-between py-2"><span>{m.title}{m.dueDate ? ` · ${fmtDate(m.dueDate)}` : ""}</span><span className={m.status === "completed" ? "text-success" : "text-muted-foreground"}>{pretty(m.status)}</span></li>)}</ul>}</Card>
      <Card title="Tasks" id="t">{tasks.length === 0 ? <Empty>No shared tasks yet.</Empty> : <ul className="divide-y divide-border text-sm">{tasks.map((t) => <li key={t._id} className="flex justify-between py-2"><span>{t.title}{t.dueDate ? ` · due ${fmtDate(t.dueDate)}` : ""}</span><span className={t.status === "done" ? "text-success" : "text-muted-foreground"}>{pretty(t.status)}</span></li>)}</ul>}</Card>
      <Card title="Updates" id="u">{updates.length === 0 ? <Empty>No updates yet.</Empty> : <ol className="space-y-3 text-sm">{updates.map((u) => <li key={u._id} className="rounded-lg bg-muted/50 p-3"><p className="whitespace-pre-wrap">{u.body}</p><p className="mt-1 text-xs text-muted-foreground">{fmtDateTime(u.createdAt)}</p></li>)}</ol>}</Card>
    </div>
  );
}
