"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDate } from "@/lib/leads";
import { money } from "@/lib/money";
import { Card, Empty, Progress, Skeleton } from "@/lib/ui";
import type { Overview } from "@/features/portal/portal-frame";

const Stat = ({ label, value, href }: { label: string; value: number | string; href?: string }) => { const c = <div className="rounded-lg border border-border p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-3xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>{value}</p></div>; return href ? <Link href={href}>{c}</Link> : c; };
export default function Overview() {
  const { user } = useAuth(); const q = useQuery({ queryKey: ["portal-overview"], queryFn: () => api<{ data: Overview }>("/portal/overview") }); const o = q.data?.data;
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Welcome back, {user?.name.split(" ")[0]}</h1>
      {q.isLoading ? <Skeleton /> : q.isError ? <p role="alert" className="text-destructive">Could not load your overview.</p> : o && (<>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Active projects" value={o.activeProjects} href="/dashboard/projects" /><Stat label="Pending tasks" value={o.pendingTasks} href="/dashboard/tasks" /><Stat label="Completed tasks" value={o.completedTasks} href="/dashboard/tasks" /><Stat label="Unread messages" value={o.unreadMessages} href="/dashboard/messages" />
          <Stat label="Open support tickets" value={o.openTickets} href="/dashboard/support" /><Stat label="Outstanding invoices" value={o.outstandingInvoices.length ? o.outstandingInvoices.map((x) => money(x.amountMinor, x.currency)).join(" · ") : "None"} href="/dashboard/invoices" />{o.overdueInvoices > 0 && <Stat label="Overdue invoices" value={o.overdueInvoices} href="/dashboard/invoices" />}<Stat label="Open SEO issues" value={o.openSeoIssues} href="/dashboard/reports" /><Stat label="Completed projects" value={o.completedProjects} />
          <div className="rounded-lg border border-border p-4 sm:col-span-2"><p className="text-sm text-muted-foreground">Average completion of active projects</p><div className="mt-3"><Progress value={o.averageCompletion} /></div></div>
        </div>
        <Card title="Recent updates" id="ru">{o.recentUpdates.length === 0 ? <Empty>No updates yet. We will post progress here.</Empty> : <ul className="space-y-3 text-sm">{o.recentUpdates.map((u) => <li key={u._id}><p className="font-medium">{u.project?.name}</p><p className="whitespace-pre-wrap">{u.body}</p><p className="text-xs text-muted-foreground">{fmtDate(u.createdAt)}</p></li>)}</ul>}</Card>
        <Card title="Latest SEO reports" id="lr">{o.latestReports.length === 0 ? <Empty>No reports yet. They will appear here when published.</Empty> : <ul className="space-y-2 text-sm">{o.latestReports.map((r) => <li key={r._id}><Link className="text-accent hover:underline" href={`/dashboard/reports/${r._id}`}>{r.title}</Link> <span className="text-muted-foreground">· {fmtDate(r.publishedAt)}</span></li>)}</ul>}</Card>
        
      </>)}
    </div>
  );
}
