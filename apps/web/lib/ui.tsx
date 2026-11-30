"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fmtDateTime } from "@/lib/leads";

export const inputCls = "w-full rounded-md border border-border bg-background px-2 py-2 text-sm";
export const toDateInput = (d?: string | null) => (d ? new Date(d).toISOString().slice(0, 10) : "");
export type Msg = { ok: boolean; text: string } | null;

export function useAction(onDone?: () => void) {
  const [msg, setMsg] = useState<Msg>(null); const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>, success?: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); if (success) setMsg({ ok: true, text: success }); onDone?.(); return true; }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }); return false; }
    finally { setBusy(false); }
  };
  return { run, msg, busy, setMsg };
}
export const Note = ({ msg }: { msg: Msg }) => <p aria-live="polite" role={msg && !msg.ok ? "alert" : "status"} className={`min-h-5 text-sm ${msg?.ok ? "text-success" : "text-destructive"}`}>{msg?.text}</p>;
export const Progress = ({ value }: { value: number }) => (
  <div className="flex items-center gap-2" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label="Completion">
    <div className="h-2 w-full max-w-[160px] overflow-hidden rounded bg-muted"><div className="h-full bg-accent" style={{ width: `${value}%` }} /></div><span className="text-xs text-muted-foreground">{value}%</span>
  </div>
);
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{children}</p>;
export const Card = ({ title, children, id }: { title?: string; children: React.ReactNode; id?: string }) => <section aria-labelledby={id} className="rounded-lg border border-border p-5">{title && <h2 id={id} className="mb-3 text-lg font-semibold">{title}</h2>}{children}</section>;
export const Skeleton = () => <div className="h-32 animate-pulse rounded bg-muted" />;

export type ThreadItem = { id: string; who: string; body: string; at: string; mine?: boolean; internal?: boolean };
export function Thread({ items, onSend, allowInternal, disabled }: { items: ThreadItem[]; onSend: (body: string, internal: boolean) => Promise<boolean>; allowInternal?: boolean; disabled?: string }) {
  const [text, setText] = useState(""); const [internal, setInternal] = useState(false); const [busy, setBusy] = useState(false);
  return (
    <div>
      <ol className="space-y-3">
        {items.map((i) => (
          <li key={i.id} className={`max-w-[85%] rounded-lg p-3 text-sm ${i.mine ? "ml-auto bg-primary/10" : "bg-muted/60"} ${i.internal ? "border border-dashed border-warning" : ""}`}>
            <p className="whitespace-pre-wrap">{i.body}</p>
            <p className="mt-1 text-xs text-muted-foreground">{i.who} · {fmtDateTime(i.at)}{i.internal && " · internal note"}</p>
          </li>
        ))}
      </ol>
      {disabled ? <p className="mt-4 text-sm text-muted-foreground">{disabled}</p> : (
        <form className="mt-4" onSubmit={async (e) => { e.preventDefault(); if (!text.trim()) return; setBusy(true); const ok = await onSend(text, internal); setBusy(false); if (ok) setText(""); }}>
          <label className="text-sm font-medium">Reply<textarea rows={3} className={`${inputCls} mt-1`} value={text} onChange={(e) => setText(e.target.value)} /></label>
          <div className="mt-2 flex items-center gap-4">
            <Button type="submit" disabled={busy || !text.trim()}>{busy ? "Sending…" : "Send"}</Button>
            {allowInternal && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />Internal note (hidden from client)</label>}
          </div>
        </form>
      )}
    </div>
  );
}
