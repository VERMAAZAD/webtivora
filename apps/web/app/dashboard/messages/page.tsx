"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { Card, Empty, Note, Skeleton, Thread, inputCls, useAction } from "@/lib/ui";

type Conv = { _id: string; subject: string; unread: number; lastMessageAt: string; project?: { name: string } };
type Msg = { _id: string; body: string; senderRole: string; createdAt: string };
export default function Messages() {
  const qc = useQueryClient(); const [sel, setSel] = useState<string | null>(null); const [nc, setNc] = useState({ subject: "", body: "", project: "" });
  const list = useQuery({ queryKey: ["portal-convs"], queryFn: () => api<{ data: Conv[] }>("/portal/conversations"), refetchInterval: 20_000 });
  const projects = useQuery({ queryKey: ["portal-projects"], queryFn: () => api<{ data: { _id: string; name: string }[] }>("/portal/projects") });
  const thread = useQuery({ queryKey: ["portal-conv", sel], enabled: !!sel, refetchInterval: 15_000, queryFn: () => api<{ data: { conversation: Conv; messages: Msg[] } }>(`/portal/conversations/${sel}`) });
  const act = useAction(() => { qc.invalidateQueries({ queryKey: ["portal-conv", sel] }); qc.invalidateQueries({ queryKey: ["portal-convs"] }); qc.invalidateQueries({ queryKey: ["portal-overview"] }); });
  return (
    <div className="space-y-6"><h1 className="text-3xl font-semibold">Messages</h1>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          {list.isLoading ? <Skeleton /> : list.data!.data.length === 0 ? <Empty>No conversations yet.</Empty> : <ul className="space-y-2">{list.data!.data.map((c) => <li key={c._id}><button onClick={() => setSel(c._id)} aria-current={sel === c._id} className={`w-full rounded-lg border p-3 text-left text-sm ${sel === c._id ? "border-accent" : "border-border"}`}><p className="flex justify-between font-medium">{c.subject}{c.unread > 0 && <span className="rounded-full bg-destructive px-2 text-xs text-white">{c.unread}</span>}</p><p className="text-xs text-muted-foreground">{c.project?.name ? `${c.project.name} · ` : ""}{fmtDate(c.lastMessageAt)}</p></button></li>)}</ul>}
          <Card title="New message" id="nm"><form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); if (await act.run(() => api<{ data: { _id: string } }>("/portal/conversations", { method: "POST", body: JSON.stringify({ subject: nc.subject, body: nc.body, project: nc.project || undefined }) }).then((r) => setSel(r.data._id)), "Message sent.")) setNc({ subject: "", body: "", project: "" }); }}>
            <label className="block text-sm font-medium">Subject<input required minLength={2} className={`${inputCls} mt-1`} value={nc.subject} onChange={(e) => setNc({ ...nc, subject: e.target.value })} /></label>
            <label className="block text-sm font-medium">Project (optional)<select className={`${inputCls} mt-1`} value={nc.project} onChange={(e) => setNc({ ...nc, project: e.target.value })}><option value="">General</option>{projects.data?.data.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select></label>
            <label className="block text-sm font-medium">Message<textarea required rows={3} className={`${inputCls} mt-1`} value={nc.body} onChange={(e) => setNc({ ...nc, body: e.target.value })} /></label>
            <Button type="submit" disabled={act.busy}>Send</Button><Note msg={act.msg} /></form></Card>
        </div>
        <div className="lg:col-span-2">{!sel ? <Empty>Select a conversation.</Empty> : thread.isLoading ? <Skeleton /> : thread.data && <Card title={thread.data.data.conversation.subject}><Thread items={thread.data.data.messages.map((m) => ({ id: m._id, who: m.senderRole === "client" ? "You" : "Webtivora", body: m.body, at: m.createdAt, mine: m.senderRole === "client" }))} onSend={(body) => act.run(() => api(`/portal/conversations/${sel}/messages`, { method: "POST", body: JSON.stringify({ body }) }))} /></Card>}</div>
      </div>
    </div>
  );
}
