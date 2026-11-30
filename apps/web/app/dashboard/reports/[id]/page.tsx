"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ISSUE_STATUSES, SEO_CATEGORY_LABELS, SEVERITIES } from "@webtivora/shared";
import { api, downloadFile } from "@/lib/api";
import { badgeClass, fmtDate, pretty } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { Card, Empty, Note, Progress, Skeleton, useAction } from "@/lib/ui";

type Issue = { _id: string; title: string; description?: string; category: string; severity: string; affectedUrl?: string; evidence?: string; recommendation?: string; status: string };
type D = { audit: { title: string; summary?: string; auditDate: string; publishedAt: string }; issues: Issue[]; summary: { total: number; bySeverity: Record<string, number>; byStatus: Record<string, number>; resolved: number; open: number; resolutionRate: number | null } };
const sel = "rounded-md border border-border bg-background px-2 py-2 text-sm";
export default function ReportView() {
  const { id } = useParams<{ id: string }>(); const [sev, setSev] = useState(""); const [st, setSt] = useState(""); const act = useAction();
  const q = useQuery({ queryKey: ["portal-report", id, sev, st], queryFn: () => api<{ data: D }>(`/portal/seo/audits/${id}?${new URLSearchParams({ ...(sev && { severity: sev }), ...(st && { status: st }) })}`), placeholderData: (p) => p });
  if (q.isLoading) return <Skeleton />; if (q.isError || !q.data) return <p role="alert" className="text-destructive">Report not found. <Link className="underline" href="/dashboard/reports">Back to reports</Link></p>;
  const { audit: a, issues, summary: s } = q.data.data;
  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/dashboard/reports" className="hover:text-foreground">SEO reports</Link> / {a.title}</nav>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-semibold">{a.title}</h1><p className="text-sm text-muted-foreground">Audit date {fmtDate(a.auditDate)} · published {fmtDate(a.publishedAt)}</p></div><Button onClick={() => act.run(() => downloadFile(`/portal/seo/audits/${id}/report.pdf`, "webtivora-seo-report.pdf"))} disabled={act.busy}>Download PDF</Button></div>
      <Note msg={act.msg} />
      {a.summary && <Card title="Summary"><p className="whitespace-pre-wrap text-sm">{a.summary}</p></Card>}
      <Card title="Progress" id="p"><p className="text-sm text-muted-foreground">{s.total} finding{s.total === 1 ? "" : "s"} · {s.open} open or in progress · {s.resolved} fixed or verified</p><div className="mt-3"><Progress value={s.resolutionRate ?? 0} /></div>
        <ul className="mt-3 flex flex-wrap gap-3 text-sm">{SEVERITIES.map((x) => <li key={x}><span className={badgeClass(x)}>{pretty(x)}</span> {s.bySeverity[x]}</li>)}</ul></Card>
      <div className="flex flex-wrap gap-2"><select aria-label="Filter by severity" className={sel} value={sev} onChange={(e) => setSev(e.target.value)}><option value="">All severities</option>{SEVERITIES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select><select aria-label="Filter by status" className={sel} value={st} onChange={(e) => setSt(e.target.value)}><option value="">All statuses</option>{ISSUE_STATUSES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select></div>
      {issues.length === 0 ? <Empty>{s.total === 0 ? "No findings have been shared in this report." : "No findings match these filters."}</Empty> : (
        <ul className="space-y-3">{issues.map((i) => <li key={i._id} className="rounded-lg border border-border p-4 text-sm"><div className="flex flex-wrap items-center gap-2"><span className={badgeClass(i.severity)}>{pretty(i.severity)}</span><h2 className="font-semibold">{i.title}</h2><span className="text-muted-foreground">{SEO_CATEGORY_LABELS[i.category as keyof typeof SEO_CATEGORY_LABELS] ?? pretty(i.category)}</span><span className={`ml-auto ${["fixed", "verified"].includes(i.status) ? "text-success" : "text-muted-foreground"}`}>{pretty(i.status)}</span></div>
          {i.affectedUrl && <p className="mt-1 break-all text-muted-foreground">{i.affectedUrl}</p>}{i.description && <p className="mt-2 whitespace-pre-wrap">{i.description}</p>}{i.evidence && <p className="mt-2 whitespace-pre-wrap"><strong>Evidence:</strong> {i.evidence}</p>}{i.recommendation && <p className="mt-2 whitespace-pre-wrap"><strong>Recommended solution:</strong> {i.recommendation}</p>}</li>)}</ul>)}
    </div>
  );
}
