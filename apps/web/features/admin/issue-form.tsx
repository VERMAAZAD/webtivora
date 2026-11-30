"use client";
import { useState } from "react";
import { PRIORITIES, SEO_CATEGORIES, SEO_CATEGORY_LABELS, SEVERITIES } from "@webtivora/shared";
import { pretty } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { inputCls } from "@/lib/ui";

export type IssueValues = { title: string; category: string; severity: string; affectedUrl: string; description: string; evidence: string; recommendation: string; priority: string; assignedTo: string; clientVisible: boolean };
export const blankIssue: IssueValues = { title: "", category: "technical_seo", severity: "medium", affectedUrl: "", description: "", evidence: "", recommendation: "", priority: "medium", assignedTo: "", clientVisible: false };
export function IssueForm({ initial = blankIssue, staff, submitLabel, onSubmit, onCancel }: { initial?: IssueValues; staff: { id: string; name: string }[]; submitLabel: string; onSubmit: (v: Record<string, unknown>) => Promise<boolean>; onCancel?: () => void }) {
  const [v, setV] = useState(initial); const [busy, setBusy] = useState(false); const set = (k: keyof IssueValues, x: string | boolean) => setV({ ...v, [k]: x });
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const ok = await onSubmit({ title: v.title, category: v.category, severity: v.severity, priority: v.priority, clientVisible: v.clientVisible, affectedUrl: v.affectedUrl, description: v.description, evidence: v.evidence, recommendation: v.recommendation, assignedTo: v.assignedTo || null }); setBusy(false); if (ok && !onCancel) setV(blankIssue); }}>
      <label className="text-sm font-medium sm:col-span-2">Issue title<input required minLength={3} className={`${inputCls} mt-1`} value={v.title} onChange={(e) => set("title", e.target.value)} /></label>
      <label className="text-sm font-medium">Category<select className={`${inputCls} mt-1`} value={v.category} onChange={(e) => set("category", e.target.value)}>{SEO_CATEGORIES.map((c) => <option key={c} value={c}>{SEO_CATEGORY_LABELS[c]}</option>)}</select></label>
      <label className="text-sm font-medium">Severity<select className={`${inputCls} mt-1`} value={v.severity} onChange={(e) => set("severity", e.target.value)}>{SEVERITIES.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}</select></label>
      <label className="text-sm font-medium">Priority<select className={`${inputCls} mt-1`} value={v.priority} onChange={(e) => set("priority", e.target.value)}>{PRIORITIES.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}</select></label>
      <label className="text-sm font-medium">Assigned specialist<select className={`${inputCls} mt-1`} value={v.assignedTo} onChange={(e) => set("assignedTo", e.target.value)}><option value="">Unassigned</option>{staff.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
      <label className="text-sm font-medium sm:col-span-2">Affected URL or path<input className={`${inputCls} mt-1`} placeholder="https://example.com/page or /page" value={v.affectedUrl} onChange={(e) => set("affectedUrl", e.target.value)} /></label>
      <label className="text-sm font-medium sm:col-span-2">Description<textarea rows={2} className={`${inputCls} mt-1`} value={v.description} onChange={(e) => set("description", e.target.value)} /></label>
      <label className="text-sm font-medium sm:col-span-2">Evidence (what you observed, and how)<textarea rows={2} className={`${inputCls} mt-1`} value={v.evidence} onChange={(e) => set("evidence", e.target.value)} /></label>
      <label className="text-sm font-medium sm:col-span-2">Recommended solution<textarea rows={2} className={`${inputCls} mt-1`} value={v.recommendation} onChange={(e) => set("recommendation", e.target.value)} /></label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={v.clientVisible} onChange={(e) => set("clientVisible", e.target.checked)} />Visible to the client once the audit is published</label>
      <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={busy}>{submitLabel}</Button>{onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}</div>
    </form>
  );
}
