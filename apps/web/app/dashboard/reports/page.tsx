"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/leads";
import { Empty, Progress, Skeleton } from "@/lib/ui";

type R = { _id: string; title: string; summary?: string; auditDate: string; publishedAt: string; summary_counts: { total: number; open: number; resolutionRate: number | null; bySeverity: Record<string, number> } };
export default function Reports() {
  const q = useQuery({ queryKey: ["portal-reports"], queryFn: () => api<{ data: R[] }>("/portal/seo/audits") });
  return (
    <div className="space-y-6"><h1 className="text-3xl font-semibold">SEO reports</h1>
      {q.isLoading ? <Skeleton /> : q.isError ? <p role="alert" className="text-destructive">Could not load reports.</p> : q.data!.data.length === 0 ? <Empty>No reports have been published yet.</Empty> : (
        <ul className="grid gap-4 md:grid-cols-2">{q.data!.data.map((r) => <li key={r._id}><Link href={`/dashboard/reports/${r._id}`} className="block rounded-lg border border-border p-5 hover:border-accent"><h2 className="text-lg font-semibold">{r.title}</h2><p className="text-sm text-muted-foreground">Published {fmtDate(r.publishedAt)}</p>
          <p className="mt-2 text-sm">{r.summary_counts.total} finding{r.summary_counts.total === 1 ? "" : "s"} · {r.summary_counts.open} open · {r.summary_counts.bySeverity.critical + r.summary_counts.bySeverity.high} critical or high</p>{r.summary_counts.resolutionRate !== null && <div className="mt-3"><p className="mb-1 text-xs text-muted-foreground">Resolved</p><Progress value={r.summary_counts.resolutionRate} /></div>}</Link></li>)}</ul>
      )}
    </div>
  );
}
