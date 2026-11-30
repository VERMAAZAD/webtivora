"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtDate, pretty } from "@/lib/leads";
import { Empty, Progress, Skeleton } from "@/lib/ui";

type P = { _id: string; name: string; description?: string; status: string; dueDate?: string; progress: number };
export default function Projects() {
  const q = useQuery({ queryKey: ["portal-projects"], queryFn: () => api<{ data: P[] }>("/portal/projects") });
  return (
    <div className="space-y-6"><h1 className="text-3xl font-semibold">My projects</h1>
      {q.isLoading ? <Skeleton /> : q.isError ? <p role="alert" className="text-destructive">Could not load projects.</p> : q.data!.data.length === 0 ? <Empty>No projects yet. Your team will add them here.</Empty> : (
        <ul className="grid gap-4 md:grid-cols-2">{q.data!.data.map((p) => <li key={p._id}><Link href={`/dashboard/projects/${p._id}`} className="block rounded-lg border border-border p-5 hover:border-accent"><h2 className="text-lg font-semibold">{p.name}</h2><p className="text-sm text-muted-foreground">{pretty(p.status)}{p.dueDate ? ` · due ${fmtDate(p.dueDate)}` : ""}</p>{p.description && <p className="mt-2 line-clamp-2 text-sm">{p.description}</p>}<div className="mt-3"><Progress value={p.progress} /></div></Link></li>)}</ul>
      )}
    </div>
  );
}
