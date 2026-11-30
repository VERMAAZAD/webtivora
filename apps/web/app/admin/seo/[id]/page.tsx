"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ISSUE_STATUSES, SEO_CATEGORY_LABELS, SEVERITIES, SEO_CATEGORIES, hasPermission } from "@webtivora/shared";
import { api, downloadFile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { badgeClass, fmtDate, pretty, type Wrapped } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { IssueForm, type IssueValues } from "@/features/admin/issue-form";
import { Card, Empty, Note, Skeleton, inputCls, toDateInput, useAction } from "@/lib/ui";

type Issue = { _id: string; title: string; description?: string; category: string; severity: string; affectedUrl?: string; evidence?: string; recommendation?: string; status: string; priority: string; clientVisible: boolean; assignedTo?: { _id: string; name: string } | null };
type Sum = { total: number; bySeverity: Record<string, number>; byStatus: Record<string, number>; resolved: number; open: number; resolutionRate: number | null };
type D = { audit: { _id: string; title: string; summary?: string; status: string; auditDate: string; client: { _id: string; name: string } }; issues: Issue[]; summary: Sum; visibleCount: number };
const mini = "rounded border border-border bg-background px-1 py-1 text-xs";

export default function AuditDetail() {
  const { id } = useParams<{ id: string }>(); const { user } = useAuth(); const qc = useQueryClient(); const canWrite = !!user && hasPermission(user.role, "seo:write");
  const q = useQuery({ queryKey: ["audit", id], queryFn: () => api<Wrapped<D>>(`/seo-audits/${id}`) });
  const staff = useQuery({ queryKey: ["assignees"], queryFn: () => api<{ data: { id: string; name: string }[] }>("/leads/assignees") });
  const act = useAction(() => { qc.invalidateQueries({ queryKey: ["audit", id] }); qc.invalidateQueries({ queryKey: ["audits"] }); });
  const [editing, setEditing] = useState<string | null>(null); const [fSev, setFSev] = useState(""); const [fStat, setFStat] = useState(""); const [fCat, setFCat] = useState(""); const [summary, setSummary] = useState<string | null>(null);
  if (q.isLoading) return <Skeleton />; if (q.isError || !q.data) return <p role="alert" className="text-destructive">Audit not found. <Link className="underline" href="/admin/seo">Back</Link></p>;
  const { audit: a, issues, summary: s, visibleCount } = q.data.data; const people = staff.data?.data ?? [];
  const call = (path: string, method: string, body?: object, ok?: string) => act.run(() => api(path, { method, body: body ? JSON.stringify(body) : undefined }), ok);
  const dl = (aud: string) => act.run(() => downloadFile(`/seo-audits/${id}/report.pdf?audience=${aud}`, "webtivora-seo-audit.pdf"));
  const shown = issues.filter((i) => (!fSev || i.severity === fSev) && (!fStat || i.status === fStat) && (!fCat || i.category === fCat));
  const toForm = (i: Issue): IssueValues => ({ title: i.title, category: i.category, severity: i.severity, affectedUrl: i.affectedUrl ?? "", description: i.description ?? "", evidence: i.evidence ?? "", recommendation: i.recommendation ?? "", priority: i.priority, assignedTo: i.assignedTo?._id ?? "", clientVisible: i.clientVisible });
  const publish = () => window.confirm(`Publish this report to ${a.client.name}? ${visibleCount} of ${s.total} findings are visible to the client. Their users will be notified.`) && call(`/seo-audits/${id}/publish`, "POST", undefined, "Published. The client's users were notified.");
  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/admin/seo" className="hover:text-foreground">SEO audits</Link> / {a.title}</nav>
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-semibold">{a.title}</h1><span className={badgeClass(a.status === "published" ? "qualified" : "nurture")}>{pretty(a.status)}</span><Link className="text-accent underline" href={`/admin/clients/${a.client._id}`}>{a.client.name}</Link></div>
      <div className="flex flex-wrap gap-2">
        {canWrite && (a.status === "draft" ? <Button onClick={publish} disabled={act.busy}>Publish to client</Button> : <Button variant="outline" disabled={act.busy} onClick={() => window.confirm("Unpublish? The client loses access immediately.") && call(`/seo-audits/${id}/unpublish`, "POST", undefined, "Unpublished.")}>Unpublish</Button>)}
        <Button variant="outline" onClick={() => dl("staff")}>Download PDF (internal)</Button><Button variant="outline" onClick={() => dl("client")}>Preview client PDF</Button>
        {canWrite && <Button variant="outline" disabled={act.busy} onClick={() => call(`/seo-audits/${id}/issues/visibility`, "POST", { visible: true }, "All findings are now visible to the client.")}>Show all findings to client</Button>}
      </div>
      <Note msg={act.msg} />
      <Card title="Overview" id="o">
        <p className="text-sm text-muted-foreground">Audit date {fmtDate(a.auditDate)} · {s.total} finding{s.total === 1 ? "" : "s"} ({visibleCount} visible to client) · {s.open} open or in progress · {s.resolved} fixed or verified{s.resolutionRate !== null ? ` · resolution rate ${s.resolutionRate}%` : ""}</p>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">{SEVERITIES.map((x) => <li key={x}><span className={badgeClass(x)}>{pretty(x)}</span> {s.bySeverity[x]}</li>)}</ul>
        <label className="mt-4 block text-sm font-medium">Summary shown in the report<textarea rows={3} disabled={!canWrite} className={`${inputCls} mt-1`} value={summary ?? a.summary ?? ""} onChange={(e) => setSummary(e.target.value)} onBlur={() => summary !== null && summary !== (a.summary ?? "") && call(`/seo-audits/${id}`, "PATCH", { summary }, "Summary saved.")} /></label>
        <label className="mt-3 block max-w-xs text-sm font-medium">Audit date<input type="date" disabled={!canWrite} className={`${inputCls} mt-1`} defaultValue={toDateInput(a.auditDate)} onBlur={(e) => e.target.value && e.target.value !== toDateInput(a.auditDate) && call(`/seo-audits/${id}`, "PATCH", { auditDate: e.target.value }, "Date saved.")} /></label>
      </Card>
      <Card title="Findings" id="f">
        <div className="mb-4 flex flex-wrap gap-2"><select aria-label="Filter severity" className={mini} value={fSev} onChange={(e) => setFSev(e.target.value)}><option value="">All severities</option>{SEVERITIES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select><select aria-label="Filter status" className={mini} value={fStat} onChange={(e) => setFStat(e.target.value)}><option value="">All statuses</option>{ISSUE_STATUSES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select><select aria-label="Filter category" className={mini} value={fCat} onChange={(e) => setFCat(e.target.value)}><option value="">All categories</option>{SEO_CATEGORIES.map((x) => <option key={x} value={x}>{SEO_CATEGORY_LABELS[x]}</option>)}</select></div>
        {shown.length === 0 ? <Empty>{issues.length === 0 ? "No findings yet. Add the first one below." : "No findings match these filters."}</Empty> : (
          <ul className="space-y-4">{shown.map((i) => editing === i._id ? <li key={i._id} className="rounded-lg border border-accent p-4"><IssueForm initial={toForm(i)} staff={people} submitLabel="Save changes" onCancel={() => setEditing(null)} onSubmit={async (v) => { const ok = await call(`/seo-audits/${id}/issues/${i._id}`, "PATCH", v, "Finding saved."); if (ok) setEditing(null); return ok; }} /></li> : (
            <li key={i._id} className="rounded-lg border border-border p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2"><span className={badgeClass(i.severity)}>{pretty(i.severity)}</span><h3 className="font-semibold">{i.title}</h3><span className="text-muted-foreground">{SEO_CATEGORY_LABELS[i.category as keyof typeof SEO_CATEGORY_LABELS] ?? pretty(i.category)}</span></div>
              {i.affectedUrl && <p className="mt-1 break-all text-muted-foreground">{i.affectedUrl}</p>}
              {i.description && <p className="mt-2 whitespace-pre-wrap">{i.description}</p>}{i.evidence && <p className="mt-2 whitespace-pre-wrap"><strong>Evidence:</strong> {i.evidence}</p>}{i.recommendation && <p className="mt-2 whitespace-pre-wrap"><strong>Fix:</strong> {i.recommendation}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <select aria-label={`Status of ${i.title}`} disabled={!canWrite} className={mini} value={i.status} onChange={(e) => call(`/seo-audits/${id}/issues/${i._id}`, "PATCH", { status: e.target.value })}>{ISSUE_STATUSES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select>
                <select aria-label={`Assignee of ${i.title}`} disabled={!canWrite} className={mini} value={i.assignedTo?._id ?? ""} onChange={(e) => call(`/seo-audits/${id}/issues/${i._id}`, "PATCH", { assignedTo: e.target.value || null })}><option value="">Unassigned</option>{people.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" disabled={!canWrite} checked={i.clientVisible} onChange={(e) => call(`/seo-audits/${id}/issues/${i._id}`, "PATCH", { clientVisible: e.target.checked })} />Visible to client</label>
                {canWrite && <><button className="text-xs text-accent underline" onClick={() => setEditing(i._id)}>Edit</button><button className="text-xs text-destructive underline" onClick={() => window.confirm("Delete this finding?") && call(`/seo-audits/${id}/issues/${i._id}`, "DELETE")}>Delete</button></>}
              </div></li>))}</ul>)}
      </Card>
      {canWrite && <Card title="Add a finding" id="af"><IssueForm staff={people} submitLabel="Add finding" onSubmit={(v) => call(`/seo-audits/${id}/issues`, "POST", v, "Finding added.")} /></Card>}
    </div>
  );
}
