"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PAYMENT_METHODS, hasPermission } from "@webtivora/shared";
import { api, downloadFile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { badgeClass, fmtDate, fmtDateTime, pretty, type Wrapped } from "@/lib/leads";
import { InvoiceRow, PaymentRow, fromMinor, invoiceTone, money, toMinor } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { InvoiceEditor, editorFromInvoice } from "@/features/admin/invoice-editor";
import { Card, Empty, Note, Skeleton, inputCls, toDateInput, useAction } from "@/lib/ui";

export default function InvoiceDetail() {
  const { id } = useParams<{ id: string }>(); const router = useRouter(); const { user } = useAuth(); const qc = useQueryClient();
  const canWrite = !!user && hasPermission(user.role, "invoices:write"), canPay = !!user && hasPermission(user.role, "payments:write");
  const q = useQuery({ queryKey: ["invoice", id], queryFn: () => api<Wrapped<{ invoice: InvoiceRow; payments: PaymentRow[] }>>(`/invoices/${id}`) });
  const act = useAction(() => { qc.invalidateQueries({ queryKey: ["invoice", id] }); qc.invalidateQueries({ queryKey: ["invoices"] }); });
  const [editing, setEditing] = useState(false); const [pf, setPf] = useState({ amount: "", method: "bank_transfer", ref: "", date: toDateInput(new Date().toISOString()), status: "completed" });
  if (q.isLoading) return <Skeleton />; if (q.isError || !q.data) return <p role="alert" className="text-destructive">Invoice not found. <Link className="underline" href="/admin/invoices">Back</Link></p>;
  const { invoice: i, payments } = q.data.data; const cur = i.currency; const call = (path: string, method: string, body?: object, ok?: string) => act.run(() => api(path, { method, body: body ? JSON.stringify(body) : undefined }), ok);
  const amountMinor = toMinor(pf.amount);
  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/admin/invoices" className="hover:text-foreground">Invoices</Link> / {i.number ?? "Draft"}</nav>
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-semibold">{i.number ?? "Draft invoice"}</h1><span className={badgeClass(invoiceTone(i.status))}>{pretty(i.status)}</span>{i.client && <Link className="text-accent underline" href={`/admin/clients/${i.client._id}`}>{i.client.name}</Link>}</div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => act.run(() => downloadFile(`/invoices/${id}/pdf`, "invoice.pdf"))}>Download PDF</Button>
        {canWrite && i.state === "draft" && <><Button variant="outline" onClick={() => setEditing(!editing)}>{editing ? "Stop editing" : "Edit draft"}</Button><Button disabled={act.busy} onClick={() => window.confirm("Issue this invoice? It gets a number, the client is notified, and amounts become locked.") && call(`/invoices/${id}/issue`, "POST", undefined, "Invoice issued.")}>Issue invoice</Button><Button variant="outline" onClick={() => window.confirm("Delete this draft?") && act.run(() => api(`/invoices/${id}`, { method: "DELETE" })).then((ok) => ok && router.push("/admin/invoices"))}>Delete draft</Button></>}
        {canWrite && i.state === "issued" && <><Button variant="outline" disabled={act.busy} onClick={() => act.run(async () => { const r = await api<Wrapped<{ recipients: number; delivered: number }>>(`/invoices/${id}/email`, { method: "POST", body: JSON.stringify({}) }); act.setMsg({ ok: r.data.delivered > 0, text: r.data.delivered > 0 ? `Emailed to ${r.data.delivered} of ${r.data.recipients} user(s).` : `Email is not configured or failed (${r.data.recipients} recipient(s)). Configure SMTP to send.` }); })}>Email to client</Button><Button variant="outline" disabled={act.busy} onClick={() => window.confirm("Cancel this invoice? This cannot be undone.") && call(`/invoices/${id}/cancel`, "POST", undefined, "Invoice cancelled.")}>Cancel invoice</Button></>}
      </div>
      <Note msg={act.msg} />
      {editing && i.state === "draft" ? <Card title="Edit draft" id="ed"><InvoiceEditor initial={editorFromInvoice(i)} submitLabel="Save draft" onCancel={() => setEditing(false)} onSubmit={async (p) => { const { client: _c, ...rest } = p; const ok = await call(`/invoices/${id}`, "PATCH", rest, "Draft saved."); if (ok) setEditing(false); return ok; }} /></Card> : (
        <Card title="Invoice" id="inv">
          <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm"><dt className="text-muted-foreground">Issue date</dt><dd>{fmtDate(i.issueDate)}</dd><dt className="text-muted-foreground">Due date</dt><dd>{fmtDate(i.dueDate)}</dd><dt className="text-muted-foreground">Currency</dt><dd>{cur}</dd></dl>
          <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-muted-foreground"><tr><th className="py-2">Description</th><th className="text-right">Qty</th><th className="text-right">Unit</th><th className="text-right">Amount</th></tr></thead><tbody>{i.lineItems.map((l, n) => <tr key={n} className="border-t border-border"><td className="py-2">{l.description}</td><td className="text-right">{l.quantity}</td><td className="text-right">{money(l.unitPriceMinor, cur)}</td><td className="text-right">{money(l.amountMinor, cur)}</td></tr>)}</tbody></table></div>
          <dl className="ml-auto mt-4 max-w-xs space-y-1 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{money(i.subtotalMinor, cur)}</dd></div>{i.discountMinor > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>-{money(i.discountMinor, cur)}</dd></div>}<div className="flex justify-between"><dt>Tax ({i.taxRatePercent}%)</dt><dd>{money(i.taxMinor, cur)}</dd></div><div className="flex justify-between border-t border-border pt-1 text-base font-semibold"><dt>Total</dt><dd>{money(i.totalMinor, cur)}</dd></div><div className="flex justify-between"><dt>Paid</dt><dd>{money(i.paidMinor, cur)}</dd></div><div className="flex justify-between font-semibold"><dt>Balance due</dt><dd>{money(i.balanceMinor, cur)}</dd></div></dl>
          {i.notes && <p className="mt-4 whitespace-pre-wrap text-sm"><strong>Notes:</strong> {i.notes}</p>}
          {canWrite && i.state === "issued" && <form className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); call(`/invoices/${id}`, "PATCH", { dueDate: f.get("due"), notes: f.get("notes") }, "Saved."); }}><label className="text-sm font-medium">Due date<input name="due" type="date" required className={`${inputCls} mt-1`} defaultValue={toDateInput(i.dueDate)} /></label><label className="flex-1 text-sm font-medium">Notes<input name="notes" className={`${inputCls} mt-1`} defaultValue={i.notes ?? ""} /></label><Button type="submit" variant="outline">Save</Button></form>}
        </Card>
      )}
      <Card title="Payments" id="pay">
        {payments.length === 0 ? <Empty>No payments recorded.</Empty> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-muted-foreground"><tr><th className="py-2">Reference</th><th>Date</th><th>Method</th><th className="text-right">Amount</th><th>Status</th><th /></tr></thead><tbody>{payments.map((p) => <tr key={p._id} className="border-t border-border"><td className="py-2">{p.reference}{p.transactionReference && <span className="text-xs text-muted-foreground"> · {p.transactionReference}</span>}</td><td>{fmtDateTime(p.paymentDate)}</td><td>{pretty(p.method)}</td><td className="text-right">{money(p.amountMinor, p.currency)}</td><td>{pretty(p.status)}</td>
          <td className="text-right">{canPay && p.status === "pending" && <><button className="text-xs text-accent underline" onClick={() => call(`/payments/${p._id}`, "PATCH", { status: "completed" }, "Payment completed.")}>Mark completed</button> <button className="ml-2 text-xs text-destructive underline" onClick={() => call(`/payments/${p._id}`, "PATCH", { status: "failed" })}>Failed</button></>}{canPay && p.status === "completed" && <button className="text-xs text-destructive underline" onClick={() => window.confirm("Mark this payment as refunded?") && call(`/payments/${p._id}`, "PATCH", { status: "refunded" }, "Payment refunded.")}>Refund</button>}</td></tr>)}</tbody></table></div>}
        {canPay && i.state === "issued" && i.balanceMinor > 0 && <form className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-5" onSubmit={async (e) => { e.preventDefault(); if (!Number.isFinite(amountMinor) || amountMinor <= 0) return act.setMsg({ ok: false, text: "Enter an amount like 250.00 (at most 2 decimals)." }); if (await call(`/invoices/${id}/payments`, "POST", { amountMinor, method: pf.method, status: pf.status, transactionReference: pf.ref || undefined, paymentDate: pf.date || undefined }, "Payment recorded.")) setPf({ ...pf, amount: "", ref: "" }); }}>
          <label className="text-sm font-medium">Amount ({cur})<input inputMode="decimal" required placeholder={fromMinor(i.balanceMinor)} className={`${inputCls} mt-1`} value={pf.amount} onChange={(e) => setPf({ ...pf, amount: e.target.value })} /></label>
          <label className="text-sm font-medium">Method<select className={`${inputCls} mt-1`} value={pf.method} onChange={(e) => setPf({ ...pf, method: e.target.value })}>{PAYMENT_METHODS.map((m) => <option key={m} value={m}>{pretty(m)}</option>)}</select></label>
          <label className="text-sm font-medium">Transaction reference<input className={`${inputCls} mt-1`} value={pf.ref} onChange={(e) => setPf({ ...pf, ref: e.target.value })} /></label>
          <label className="text-sm font-medium">Date<input type="date" className={`${inputCls} mt-1`} value={pf.date} onChange={(e) => setPf({ ...pf, date: e.target.value })} /></label>
          <div className="flex items-end gap-2"><label className="text-sm font-medium">Status<select className={`${inputCls} mt-1`} value={pf.status} onChange={(e) => setPf({ ...pf, status: e.target.value })}><option value="completed">Completed</option><option value="pending">Pending</option></select></label><Button type="submit" disabled={act.busy}>Record</Button></div></form>}
      </Card>
    </div>
  );
}
