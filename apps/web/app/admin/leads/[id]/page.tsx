"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CURRENCIES, LEAD_STATUSES, PRIORITIES, hasPermission } from "@webtivora/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Activity, LeadRow, badgeClass, describeActivity, fmtDate, fmtDateTime, pretty, statusLabel, type Wrapped } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

type Detail = { lead: LeadRow; activities: Activity[]; duplicates: Pick<LeadRow, "_id" | "reference" | "fullName" | "status" | "createdAt">[] };
const sel = "w-full rounded-md border border-border bg-background px-2 py-2 text-sm";
const toDateInput = (d?: string) => (d ? new Date(d).toISOString().slice(0, 10) : "");

export default function LeadDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth(); const qc = useQueryClient();
  const canWrite = !!user && hasPermission(user.role, "leads:write");
  const router = useRouter(); const canConvert = !!user && hasPermission(user.role, "clients:write") && hasPermission(user.role, "leads:write");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const q = useQuery({ queryKey: ["lead", id], queryFn: () => api<Wrapped<Detail>>(`/leads/${id}`) });
  const staff = useQuery({ queryKey: ["assignees"], queryFn: () => api<Wrapped<{ id: string; name: string }[]>>("/leads/assignees") });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["lead", id] }); qc.invalidateQueries({ queryKey: ["leads"] }); qc.invalidateQueries({ queryKey: ["board"] }); };
  const patch = useMutation({
    mutationFn: (body: object) => api(`/leads/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => { setMsg({ ok: true, text: "Saved." }); refresh(); }, onError: (e: Error) => setMsg({ ok: false, text: e.message }),
  });
  const addNote = useMutation({
    mutationFn: () => api(`/leads/${id}/notes`, { method: "POST", body: JSON.stringify({ body: note }) }),
    onSuccess: () => { setNote(""); refresh(); }, onError: (e: Error) => setMsg({ ok: false, text: e.message }),
  });

  const convert = useMutation({
    mutationFn: (invite: boolean) => api<{ data: { client: { _id: string }; invitation: { sent: boolean; reason?: string } | null } }>(`/clients/from-lead/${id}`, { method: "POST", body: JSON.stringify({ invite }) }),
    onSuccess: (r) => router.push(`/admin/clients/${r.data.client._id}`), onError: (e: Error) => setMsg({ ok: false, text: e.message }),
  });
  if (q.isLoading) return <div className="h-40 animate-pulse rounded bg-muted" />;
  if (q.isError || !q.data) return <p role="alert" className="text-destructive">Lead not found or you do not have access. <Link className="underline" href="/admin/leads">Back to leads</Link></p>;
  const { lead, activities, duplicates } = q.data.data;
  const respond = lead.firstResponseAt ? Math.max(0, Math.round((+new Date(lead.firstResponseAt) - +new Date(lead.createdAt)) / 3600000)) : null;

  return (
    <div>
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/admin/leads" className="hover:text-foreground">Leads</Link> / {lead.reference}</nav>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold">{lead.fullName}</h1>
        <span className={badgeClass(lead.status)}>{statusLabel(lead.status)}</span><span className={badgeClass(lead.priority)}>{pretty(lead.priority)} priority</span>
      </div>
      <p className="mt-1 text-muted-foreground">{lead.company ? `${lead.company} · ` : ""}<a className="text-accent underline" href={`mailto:${lead.email}`}>{lead.email}</a></p>
      <div aria-live="polite" role="status" className={`mt-2 min-h-5 text-sm ${msg?.ok ? "text-success" : "text-destructive"}`}>{msg?.text}</div>

      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-lg border border-border p-5" aria-labelledby="manage">
            <h2 id="manage" className="text-lg font-semibold">Manage</h2>
            {canConvert && !lead.client && ["qualified", "proposal_sent", "negotiation", "won"].includes(lead.status) && <div className="mt-3 flex flex-wrap gap-2"><Button disabled={convert.isPending} onClick={() => window.confirm("Create a client from this lead and mark it Won?") && convert.mutate(false)}>Convert to client</Button><Button variant="outline" disabled={convert.isPending} onClick={() => window.confirm("Create a client and email a portal invitation to the contact?") && convert.mutate(true)}>Convert and invite contact</Button></div>}
            {lead.client && <p className="mt-3 text-sm">Converted to a client. <Link className="text-accent underline" href={`/admin/clients/${lead.client}`}>Open client</Link></p>}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">Status<select disabled={!canWrite} className={sel} value={lead.status} onChange={(e) => patch.mutate({ status: e.target.value })}>{LEAD_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></label>
              <label className="text-sm font-medium">Priority<select disabled={!canWrite} className={sel} value={lead.priority} onChange={(e) => patch.mutate({ priority: e.target.value })}>{PRIORITIES.map((p) => <option key={p} value={p}>{pretty(p)}</option>)}</select></label>
              <label className="text-sm font-medium">Assigned to<select disabled={!canWrite} className={sel} value={lead.assignedTo?._id ?? ""} onChange={(e) => patch.mutate({ assignedTo: e.target.value || null })}><option value="">Unassigned</option>{staff.data?.data.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
              <label className="text-sm font-medium">Follow-up date<input type="date" disabled={!canWrite} className={sel} defaultValue={toDateInput(lead.followUpAt)} onBlur={(e) => { if (e.target.value !== toDateInput(lead.followUpAt)) patch.mutate({ followUpAt: e.target.value ? new Date(e.target.value).toISOString() : null }); }} /></label>
              <ValueEditor key={lead.updatedAt} lead={lead} disabled={!canWrite} onSave={(v) => patch.mutate({ estimatedValue: v })} />
            </div>
          </section>

          <section className="rounded-lg border border-border p-5" aria-labelledby="req">
            <h2 id="req" className="text-lg font-semibold">Request</h2>
            <dl className="mt-3 grid grid-cols-[9rem_1fr] gap-y-2 text-sm">
              {([["Service", pretty(lead.service)], ["Country", lead.country], ["Industry", lead.industry], ["Website", lead.website], ["Source", pretty(lead.source)], ["Channel", pretty(lead.channel)], ["Landing page", lead.tracking?.landingPage], ["Referrer", lead.tracking?.referrer], ["UTM", [lead.tracking?.utmSource, lead.tracking?.utmMedium, lead.tracking?.utmCampaign].filter(Boolean).join(" / ")], ["Created", fmtDateTime(lead.createdAt)], ["Follow-up", fmtDate(lead.followUpAt)], ["First response", respond === null ? "Not yet" : `${respond}h after creation`]] as [string, string | undefined][]).map(([k, v]) => (
                <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="break-words">{v || "-"}</dd></div>
              ))}
            </dl>
            {lead.challenge && <><h3 className="mt-4 text-sm font-medium">Main challenge</h3><p className="mt-1 whitespace-pre-wrap text-sm">{lead.challenge}</p></>}
            {lead.message && <><h3 className="mt-4 text-sm font-medium">Message</h3><p className="mt-1 whitespace-pre-wrap text-sm">{lead.message}</p></>}
          </section>

          <section className="rounded-lg border border-border p-5" aria-labelledby="hist">
            <h2 id="hist" className="text-lg font-semibold">Notes and activity</h2>
            {canWrite && (
              <form className="mt-3" onSubmit={(e) => { e.preventDefault(); if (note.trim()) addNote.mutate(); }}>
                <label className="text-sm font-medium">Add an internal note<textarea rows={3} className={`${sel} mt-1`} value={note} onChange={(e) => setNote(e.target.value)} /></label>
                <Button type="submit" className="mt-2" disabled={!note.trim() || addNote.isPending}>Add note</Button>
              </form>
            )}
            <ol className="mt-5 space-y-3 border-l border-border pl-4">
              {activities.map((a) => (
                <li key={a._id} className="text-sm">
                  <p className={a.type === "note" ? "whitespace-pre-wrap rounded bg-muted/50 p-2" : ""}>{describeActivity(a)}</p>
                  <p className="text-xs text-muted-foreground">{a.actor?.name ?? "System"} · {fmtDateTime(a.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-lg border border-border p-5" aria-labelledby="score">
            <h2 id="score" className="text-lg font-semibold">Lead score: {lead.score?.total ?? 0}/{lead.score?.max ?? 0}</h2>
            <p className="mt-1 text-xs text-muted-foreground">Rule-based, from the details the lead provided. Priority is suggested from this score and can be overridden.</p>
            <ul className="mt-3 space-y-2 text-sm">
              {lead.score?.breakdown.map((b) => (
                <li key={b.key} className="flex justify-between gap-2"><span className={b.met ? "" : "text-muted-foreground line-through"}>{b.label}</span><span className={b.met ? "text-success" : "text-muted-foreground"}>{b.met ? `+${b.points}` : "0"}</span></li>
              ))}
            </ul>
          </section>
          <section className="rounded-lg border border-border p-5" aria-labelledby="dups">
            <h2 id="dups" className="text-lg font-semibold">Possible duplicates</h2>
            {duplicates.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">None found (same email or website).</p> : (
              <ul className="mt-2 space-y-2 text-sm">{duplicates.map((d) => <li key={d._id}><Link className="text-accent underline" href={`/admin/leads/${d._id}`}>{d.reference}</Link> · {statusLabel(d.status)} · {fmtDate(d.createdAt)}</li>)}</ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function ValueEditor({ lead, disabled, onSave }: { lead: LeadRow; disabled: boolean; onSave: (v: { amount: number; currency: string } | null) => void }) {
  const [amount, setAmount] = useState(lead.estimatedValue?.amount?.toString() ?? "");
  const [currency, setCurrency] = useState(lead.estimatedValue?.currency ?? "USD");
  const commit = () => { if (amount === "") return lead.estimatedValue ? onSave(null) : undefined; const n = Number(amount); if (Number.isFinite(n) && n >= 0 && (n !== lead.estimatedValue?.amount || currency !== lead.estimatedValue?.currency)) onSave({ amount: n, currency }); };
  return (
    <div className="text-sm font-medium"><label htmlFor="ev">Estimated deal value</label>
      <div className="mt-1 flex gap-2">
        <input id="ev" type="number" min={0} disabled={disabled} className={sel} value={amount} onChange={(e) => setAmount(e.target.value)} onBlur={commit} />
        <select aria-label="Currency" disabled={disabled} className="rounded-md border border-border bg-background px-2 text-sm" value={currency} onChange={(e) => setCurrency(e.target.value)} onBlur={commit}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
    </div>
  );
}
