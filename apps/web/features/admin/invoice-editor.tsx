"use client";
import { useMemo, useState } from "react";
import { CURRENCIES, computeTotals } from "@webtivora/shared";
import { fromMinor, money, toMinor } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { inputCls } from "@/lib/ui";

export type EditorValues = { client?: string; currency: string; issueDate: string; dueDate: string; items: { description: string; quantity: string; unitPrice: string }[]; discountType: "none" | "percent" | "fixed"; discountValue: string; tax: string; notes: string };
export const blankInvoice = (): EditorValues => ({ client: "", currency: "USD", issueDate: new Date().toISOString().slice(0, 10), dueDate: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), items: [{ description: "", quantity: "1", unitPrice: "" }], discountType: "none", discountValue: "", tax: "0", notes: "" });

// Live preview uses the SAME function as the API (computeTotals). The server recomputes everything on save.
export function InvoiceEditor({ initial, clients, lockCurrency, onSubmit, onCancel, submitLabel }: { initial: EditorValues; clients?: { _id: string; name: string }[]; lockCurrency?: boolean; onSubmit: (payload: Record<string, unknown>) => Promise<boolean>; onCancel?: () => void; submitLabel: string }) {
  const [v, setV] = useState(initial); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const parsed = useMemo(() => v.items.map((i) => ({ description: i.description.trim(), quantity: Number(i.quantity), unitPriceMinor: toMinor(i.unitPrice) })), [v.items]);
  const discountOk = v.discountType === "none" || (v.discountType === "percent" ? Number.isFinite(Number(v.discountValue)) : Number.isFinite(toMinor(v.discountValue)));
  const discount = v.discountType === "none" || !discountOk ? null : v.discountType === "percent" ? ({ type: "percent", value: Number(v.discountValue) } as const) : ({ type: "fixed", valueMinor: toMinor(v.discountValue) } as const);
  const valid = parsed.every((p) => p.description && p.quantity > 0 && Number.isFinite(p.unitPriceMinor)) && discountOk;
  const t = valid ? computeTotals(parsed, discount, Number(v.tax) || 0) : null;
  const set = (patch: Partial<EditorValues>) => setV({ ...v, ...patch }); const setItem = (i: number, patch: Partial<EditorValues["items"][number]>) => set({ items: v.items.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
  return (
    <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (!valid) return setErr("Check the line items: every row needs a description, a quantity above 0 and a price with at most 2 decimals."); setErr(null); setBusy(true);
      const ok = await onSubmit({ ...(clients ? { client: v.client } : {}), currency: v.currency, issueDate: v.issueDate || undefined, dueDate: v.dueDate, lineItems: parsed, discount, taxRatePercent: Number(v.tax) || 0, notes: v.notes }); setBusy(false); void ok; }}>
      <div className="grid gap-3 sm:grid-cols-4">
        {clients && <label className="text-sm font-medium sm:col-span-2">Client<select required className={`${inputCls} mt-1`} value={v.client} onChange={(e) => set({ client: e.target.value })}><option value="">Select…</option>{clients.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>}
        <label className="text-sm font-medium">Currency<select disabled={lockCurrency} className={`${inputCls} mt-1`} value={v.currency} onChange={(e) => set({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="text-sm font-medium">Issue date<input type="date" className={`${inputCls} mt-1`} value={v.issueDate} onChange={(e) => set({ issueDate: e.target.value })} /></label>
        <label className="text-sm font-medium">Due date<input required type="date" className={`${inputCls} mt-1`} value={v.dueDate} onChange={(e) => set({ dueDate: e.target.value })} /></label>
      </div>
      <fieldset><legend className="text-sm font-medium">Line items</legend>
        <div className="mt-2 space-y-2">{v.items.map((it, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-12">
            <input aria-label={`Description ${i + 1}`} placeholder="Description" className={`${inputCls} sm:col-span-6`} value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} />
            <input aria-label={`Quantity ${i + 1}`} inputMode="decimal" className={`${inputCls} sm:col-span-2`} value={it.quantity} onChange={(e) => setItem(i, { quantity: e.target.value })} />
            <input aria-label={`Unit price ${i + 1}`} inputMode="decimal" placeholder="0.00" className={`${inputCls} sm:col-span-2`} value={it.unitPrice} onChange={(e) => setItem(i, { unitPrice: e.target.value })} />
            <div className="flex items-center justify-between text-sm sm:col-span-2"><span>{t ? money(t.lines[i] ?? 0, v.currency) : "-"}</span>{v.items.length > 1 && <button type="button" className="text-xs text-destructive underline" onClick={() => set({ items: v.items.filter((_, n) => n !== i) })}>Remove</button>}</div>
          </div>))}</div>
        <button type="button" className="mt-2 text-sm text-accent underline" onClick={() => set({ items: [...v.items, { description: "", quantity: "1", unitPrice: "" }] })}>Add line</button>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="text-sm font-medium">Discount<select className={`${inputCls} mt-1`} value={v.discountType} onChange={(e) => set({ discountType: e.target.value as never })}><option value="none">None</option><option value="percent">Percent</option><option value="fixed">Fixed amount</option></select></label>
        {v.discountType !== "none" && <label className="text-sm font-medium">{v.discountType === "percent" ? "Percent (%)" : `Amount (${v.currency})`}<input inputMode="decimal" className={`${inputCls} mt-1`} value={v.discountValue} onChange={(e) => set({ discountValue: e.target.value })} /></label>}
        <label className="text-sm font-medium">Tax rate (%)<input inputMode="decimal" className={`${inputCls} mt-1`} value={v.tax} onChange={(e) => set({ tax: e.target.value })} /></label>
      </div>
      <label className="block text-sm font-medium">Notes (shown on the invoice)<textarea rows={2} className={`${inputCls} mt-1`} value={v.notes} onChange={(e) => set({ notes: e.target.value })} /></label>
      <dl className="ml-auto max-w-xs space-y-1 text-sm" aria-label="Invoice totals preview"><div className="flex justify-between"><dt>Subtotal</dt><dd>{t ? money(t.subtotalMinor, v.currency) : "-"}</dd></div>{t && t.discountMinor > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>-{money(t.discountMinor, v.currency)}</dd></div>}<div className="flex justify-between"><dt>Tax</dt><dd>{t ? money(t.taxMinor, v.currency) : "-"}</dd></div><div className="flex justify-between border-t border-border pt-1 text-base font-semibold"><dt>Total</dt><dd>{t ? money(t.totalMinor, v.currency) : "-"}</dd></div></dl>
      <p className="text-xs text-muted-foreground">This preview is for convenience. The server recalculates the totals when you save.</p>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      <div className="flex gap-2"><Button type="submit" disabled={busy}>{busy ? "Saving…" : submitLabel}</Button>{onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}</div>
    </form>
  );
}
export const editorFromInvoice = (i: { currency: string; issueDate?: string; dueDate: string; lineItems: { description: string; quantity: number; unitPriceMinor: number }[]; discount?: { type?: string; value?: number; valueMinor?: number }; taxRatePercent: number; notes?: string }): EditorValues => ({
  currency: i.currency, issueDate: i.issueDate?.slice(0, 10) ?? "", dueDate: i.dueDate.slice(0, 10), items: i.lineItems.map((l) => ({ description: l.description, quantity: String(l.quantity), unitPrice: fromMinor(l.unitPriceMinor) })),
  discountType: i.discount?.type === "percent" ? "percent" : i.discount?.type === "fixed" ? "fixed" : "none", discountValue: i.discount?.type === "percent" ? String(i.discount.value ?? "") : i.discount?.type === "fixed" ? fromMinor(i.discount.valueMinor ?? 0) : "", tax: String(i.taxRatePercent ?? 0), notes: i.notes ?? "",
});
