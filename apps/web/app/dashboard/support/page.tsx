"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PRIORITIES, TICKET_CATEGORIES } from "@webtivora/shared";
import { api } from "@/lib/api";
import { badgeClass, fmtDate, pretty } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { Card, Empty, Note, Skeleton, Thread, inputCls, useAction } from "@/lib/ui";

type T = { _id: string; reference: string; subject: string; status: string; priority: string; category: string; updatedAt: string; replies?: { _id: string; body: string; authorRole: string; createdAt: string }[] };
export default function Support() {
  const qc = useQueryClient(); const [sel, setSel] = useState<string | null>(null); const [f, setF] = useState({ subject: "", category: "general", priority: "medium", body: "" });
  const list = useQuery({ queryKey: ["portal-tickets"], queryFn: () => api<{ data: T[] }>("/portal/tickets"), refetchInterval: 30_000 });
  const t = useQuery({ queryKey: ["portal-ticket", sel], enabled: !!sel, queryFn: () => api<{ data: T }>(`/portal/tickets/${sel}`) });
  const act = useAction(() => { qc.invalidateQueries({ queryKey: ["portal-tickets"] }); qc.invalidateQueries({ queryKey: ["portal-ticket", sel] }); qc.invalidateQueries({ queryKey: ["portal-overview"] }); }); const tk = t.data?.data;
  return (
    <div className="space-y-6"><h1 className="text-3xl font-semibold">Support</h1>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          {list.isLoading ? <Skeleton /> : list.data!.data.length === 0 ? <Empty>No tickets yet.</Empty> : <ul className="space-y-2">{list.data!.data.map((x) => <li key={x._id}><button onClick={() => setSel(x._id)} aria-current={sel === x._id} className={`w-full rounded-lg border p-3 text-left text-sm ${sel === x._id ? "border-accent" : "border-border"}`}><p className="font-medium">{x.subject}</p><p className="text-xs text-muted-foreground">{x.reference} · {fmtDate(x.updatedAt)}</p><span className={badgeClass(x.priority)}>{pretty(x.priority)}</span> <span className="text-xs">{pretty(x.status)}</span></button></li>)}</ul>}
          <Card title="New support request" id="ns"><form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); if (await act.run(() => api<{ data: { _id: string } }>("/portal/tickets", { method: "POST", body: JSON.stringify(f) }).then((r) => setSel(r.data._id)), "Ticket created.")) setF({ subject: "", category: "general", priority: "medium", body: "" }); }}>
            <label className="block text-sm font-medium">Subject<input required minLength={2} className={`${inputCls} mt-1`} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></label>
            <div className="grid grid-cols-2 gap-2"><label className="block text-sm font-medium">Category<select className={`${inputCls} mt-1`} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{TICKET_CATEGORIES.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}</select></label><label className="block text-sm font-medium">Priority<select className={`${inputCls} mt-1`} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>{PRIORITIES.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}</select></label></div>
            <label className="block text-sm font-medium">How can we help?<textarea required rows={4} className={`${inputCls} mt-1`} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></label>
            <Button type="submit" disabled={act.busy}>Submit</Button><Note msg={act.msg} /></form></Card>
        </div>
        <div className="lg:col-span-2">{!sel ? <Empty>Select a ticket to view the conversation.</Empty> : !tk ? <Skeleton /> : <Card title={`${tk.reference} · ${tk.subject}`}><p className="mb-4 text-sm text-muted-foreground">Status: {pretty(tk.status)}</p><Thread items={(tk.replies ?? []).map((r) => ({ id: r._id, who: r.authorRole === "client" ? "You" : "Webtivora", body: r.body, at: r.createdAt, mine: r.authorRole === "client" }))} disabled={tk.status === "closed" ? "This ticket is closed. Please open a new request." : undefined} onSend={(body) => act.run(() => api(`/portal/tickets/${sel}/replies`, { method: "POST", body: JSON.stringify({ body }) }))} /></Card>}</div>
      </div>
    </div>
  );
}
