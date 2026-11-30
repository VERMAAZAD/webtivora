"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LEAD_STATUSES, hasPermission, type LeadStatus } from "@webtivora/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { badgeClass, pretty, statusLabel, type LeadRow, type Wrapped } from "@/lib/leads";

type Col = { status: LeadStatus; count: number; items: LeadRow[] };

export default function Pipeline() {
  const { user } = useAuth(); const qc = useQueryClient();
  const canWrite = !!user && hasPermission(user.role, "leads:write");
  const [over, setOver] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const board = useQuery({ queryKey: ["board"], queryFn: () => api<Wrapped<Col[]>>("/leads/board") });
  const move = useMutation({
    mutationFn: (v: { id: string; status: LeadStatus }) => api(`/leads/${v.id}`, { method: "PATCH", body: JSON.stringify({ status: v.status }) }),
    onSuccess: () => { setMsg(null); qc.invalidateQueries({ queryKey: ["board"] }); qc.invalidateQueries({ queryKey: ["leads"] }); },
    onError: (e: Error) => setMsg(`Could not move lead: ${e.message}`),
  });
  return (
    <div>
      <h1 className="text-3xl font-semibold">CRM pipeline</h1>
      <p className="mt-2 text-sm text-muted-foreground">{canWrite ? "Drag a card to another column, or use the “Move to” menu on a card." : "Read-only view."} Columns show the 50 most recently updated leads.</p>
      <div aria-live="polite" role="status" className="mt-2 min-h-5 text-sm text-destructive">{msg}</div>
      {board.isLoading && <div className="mt-4 h-40 animate-pulse rounded bg-muted" />}
      {board.isError && <p role="alert" className="text-destructive">Could not load the pipeline.</p>}
      <div className="mt-2 flex gap-4 overflow-x-auto pb-4">
        {board.data?.data.map((col) => (
          <section key={col.status} aria-label={statusLabel(col.status)}
            onDragOver={(e) => { if (canWrite) { e.preventDefault(); setOver(col.status); } }} onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData("text/plain"); if (id && canWrite) move.mutate({ id, status: col.status }); }}
            className={`w-64 shrink-0 rounded-lg border p-3 ${over === col.status ? "border-accent bg-accent/5" : "border-border bg-muted/30"}`}>
            <h2 className="mb-3 flex items-center justify-between text-sm font-semibold">{statusLabel(col.status)}<span className="rounded bg-muted px-2 py-0.5 text-xs">{col.count}</span></h2>
            <ul className="space-y-2">
              {col.items.length === 0 && <li className="py-4 text-center text-xs text-muted-foreground">No leads</li>}
              {col.items.map((l) => (
                <li key={l._id} draggable={canWrite} onDragStart={(e) => e.dataTransfer.setData("text/plain", l._id)} className="rounded-md border border-border bg-background p-3 text-sm shadow-sm">
                  <Link href={`/admin/leads/${l._id}`} className="font-medium text-accent hover:underline">{l.fullName}</Link>
                  <p className="text-xs text-muted-foreground">{l.company || pretty(l.service)}</p>
                  <div className="mt-2 flex items-center gap-2"><span className={badgeClass(l.priority)}>{pretty(l.priority)}</span>{l.score && <span className="text-xs text-muted-foreground">Score {l.score.total}/{l.score.max}</span>}</div>
                  {l.assignedTo && <p className="mt-1 text-xs text-muted-foreground">{l.assignedTo.name}</p>}
                  {canWrite && (
                    <select aria-label={`Move ${l.fullName} to`} className="mt-2 w-full rounded border border-border bg-background px-1 py-1 text-xs" value="" onChange={(e) => e.target.value && move.mutate({ id: l._id, status: e.target.value as LeadStatus })}>
                      <option value="">Move to…</option>{LEAD_STATUSES.filter((s) => s !== col.status).map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
                    </select>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
