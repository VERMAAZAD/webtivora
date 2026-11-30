"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PRIORITIES, TICKET_STATUSES } from "@webtivora/shared";
import { api } from "@/lib/api";
import { badgeClass, fmtDate, pretty, type Paged, type Wrapped } from "@/lib/leads";
import { Card, Empty, Note, Skeleton, Thread, inputCls, useAction } from "@/lib/ui";

type Conv = { _id: string; subject: string; unread: number; lastMessageAt: string; client?: { name: string }; project?: { name: string } };
type Msg = { _id: string; body: string; senderRole: string; createdAt: string; sender?: { name: string } };
type Ticket = { _id: string; reference: string; subject: string; status: string; priority: string; updatedAt: string; client?: { name: string }; replies?: { _id: string; body: string; authorRole: string; internal: boolean; createdAt: string; author?: { name: string } }[] };

function Messages({ initial }: { initial: string | null }) {
  const qc = useQueryClient(); const [sel, setSel] = useState<string | null>(initial);
  const list = useQuery({ queryKey: ["staff-convs"], queryFn: () => api<Paged<Conv>>("/conversations?limit=50"), refetchInterval: 20_000 });
  const thread = useQuery({ queryKey: ["staff-conv", sel], enabled: !!sel, refetchInterval: 15_000, queryFn: () => api<Wrapped<{ conversation: Conv; messages: Msg[] }>>(`/conversations/${sel}`) });
  const act = useAction(() => { qc.invalidateQueries({ queryKey: ["staff-conv", sel] }); qc.invalidateQueries({ queryKey: ["staff-convs"] }); });
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div>{list.isLoading ? <Skeleton /> : list.data!.data.length === 0 ? <Empty>No conversations yet.</Empty> : <ul className="space-y-2">{list.data!.data.map((c) => <li key={c._id}><button onClick={() => setSel(c._id)} aria-current={sel === c._id} className={`w-full rounded-lg border p-3 text-left text-sm ${sel === c._id ? "border-accent" : "border-border"}`}><p className="flex justify-between font-medium">{c.subject}{c.unread > 0 && <span className="rounded-full bg-destructive px-2 text-xs text-white">{c.unread}</span>}</p><p className="text-xs text-muted-foreground">{c.client?.name}{c.project ? ` · ${c.project.name}` : ""} · {fmtDate(c.lastMessageAt)}</p></button></li>)}</ul>}</div>
      <div className="lg:col-span-2">{!sel ? <Empty>Select a conversation.</Empty> : thread.isLoading ? <Skeleton /> : thread.data && <Card title={`${thread.data.data.conversation.subject} · ${thread.data.data.conversation.client?.name ?? ""}`}><Note msg={act.msg} /><Thread items={thread.data.data.messages.map((m) => ({ id: m._id, who: m.sender?.name ?? m.senderRole, body: m.body, at: m.createdAt, mine: m.senderRole === "staff" }))} onSend={(body) => act.run(() => api(`/conversations/${sel}/messages`, { method: "POST", body: JSON.stringify({ body }) }))} /></Card>}</div>
    </div>
  );
}
function Tickets({ initial }: { initial: string | null }) {
  const qc = useQueryClient(); const [sel, setSel] = useState<string | null>(initial); const [status, setStatus] = useState("");
  const list = useQuery({ queryKey: ["staff-tickets", status], queryFn: () => api<Paged<Ticket>>(`/support-tickets?limit=50${status ? `&status=${status}` : ""}`), refetchInterval: 20_000 });
  const t = useQuery({ queryKey: ["staff-ticket", sel], enabled: !!sel, queryFn: () => api<Wrapped<Ticket>>(`/support-tickets/${sel}`) });
  const act = useAction(() => { qc.invalidateQueries({ queryKey: ["staff-ticket", sel] }); qc.invalidateQueries({ queryKey: ["staff-tickets"] }); }); const tk = t.data?.data;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div><select aria-label="Filter by status" className={`${inputCls} mb-3`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{TICKET_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select>
        {list.isLoading ? <Skeleton /> : list.data!.data.length === 0 ? <Empty>No tickets.</Empty> : <ul className="space-y-2">{list.data!.data.map((x) => <li key={x._id}><button onClick={() => setSel(x._id)} aria-current={sel === x._id} className={`w-full rounded-lg border p-3 text-left text-sm ${sel === x._id ? "border-accent" : "border-border"}`}><p className="font-medium">{x.subject}</p><p className="text-xs text-muted-foreground">{x.reference} · {x.client?.name}</p><span className={badgeClass(x.priority)}>{pretty(x.priority)}</span> <span className="text-xs">{pretty(x.status)}</span></button></li>)}</ul>}</div>
      <div className="lg:col-span-2">{!sel ? <Empty>Select a ticket.</Empty> : !tk ? <Skeleton /> : (
        <Card title={`${tk.reference} · ${tk.subject}`}><Note msg={act.msg} />
          <div className="mb-4 flex flex-wrap gap-3"><label className="text-sm font-medium">Status<select className={`${inputCls} mt-1`} value={tk.status} onChange={(e) => act.run(() => api(`/support-tickets/${sel}`, { method: "PATCH", body: JSON.stringify({ status: e.target.value }) }))}>{TICKET_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select></label>
            <label className="text-sm font-medium">Priority<select className={`${inputCls} mt-1`} value={tk.priority} onChange={(e) => act.run(() => api(`/support-tickets/${sel}`, { method: "PATCH", body: JSON.stringify({ priority: e.target.value }) }))}>{PRIORITIES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select></label></div>
          <Thread allowInternal items={(tk.replies ?? []).map((r) => ({ id: r._id, who: r.author?.name ?? r.authorRole, body: r.body, at: r.createdAt, mine: r.authorRole === "staff", internal: r.internal }))} onSend={(body, internal) => act.run(() => api(`/support-tickets/${sel}/replies`, { method: "POST", body: JSON.stringify({ body, internal }) }))} />
        </Card>)}</div>
    </div>
  );
}
function Inner() {
  const sp = useSearchParams(); const c = sp.get("c"), t = sp.get("t"); const [tab, setTab] = useState<"messages" | "tickets">(t ? "tickets" : "messages");
  return (
    <div className="space-y-4"><h1 className="text-3xl font-semibold">Inbox</h1>
      <div role="tablist" className="flex gap-2">{(["messages", "tickets"] as const).map((k) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-md border px-4 py-1.5 text-sm ${tab === k ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{pretty(k)}</button>)}</div>
      {tab === "messages" ? <Messages initial={c} /> : <Tickets initial={t} />}</div>
  );
}
export default function Inbox() { return <Suspense><Inner /></Suspense>; }
