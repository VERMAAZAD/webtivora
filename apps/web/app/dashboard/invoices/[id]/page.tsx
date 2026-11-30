"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, downloadFile } from "@/lib/api";
import { badgeClass, fmtDate, pretty } from "@/lib/leads";
import { InvoiceRow, PaymentRow, invoiceTone, money } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Card, Empty, Note, Skeleton, useAction } from "@/lib/ui";

export default function InvoiceView() {
  const { id } = useParams<{ id: string }>(); const act = useAction(); const q = useQuery({ queryKey: ["portal-invoice", id], queryFn: () => api<{ data: { invoice: InvoiceRow; payments: PaymentRow[] } }>(`/portal/invoices/${id}`) });
  if (q.isLoading) return <Skeleton />; if (q.isError || !q.data) return <p role="alert" className="text-destructive">Invoice not found. <Link className="underline" href="/dashboard/invoices">Back to invoices</Link></p>;
  const { invoice: i, payments } = q.data.data; const cur = i.currency;
  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/dashboard/invoices" className="hover:text-foreground">Invoices</Link> / {i.number}</nav>
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><h1 className="text-3xl font-semibold">{i.number}</h1><span className={badgeClass(invoiceTone(i.status))}>{pretty(i.status)}</span></div><Button onClick={() => act.run(() => downloadFile(`/portal/invoices/${id}/pdf`, "invoice.pdf"))} disabled={act.busy}>Download PDF</Button></div><Note msg={act.msg} />
      <Card title="Details" id="d"><p className="text-sm text-muted-foreground">Issued {fmtDate(i.issueDate)} · due {fmtDate(i.dueDate)} · {cur}</p>
        <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-muted-foreground"><tr><th className="py-2">Description</th><th className="text-right">Qty</th><th className="text-right">Unit</th><th className="text-right">Amount</th></tr></thead><tbody>{i.lineItems.map((l, n) => <tr key={n} className="border-t border-border"><td className="py-2">{l.description}</td><td className="text-right">{l.quantity}</td><td className="text-right">{money(l.unitPriceMinor, cur)}</td><td className="text-right">{money(l.amountMinor, cur)}</td></tr>)}</tbody></table></div>
        <dl className="ml-auto mt-4 max-w-xs space-y-1 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{money(i.subtotalMinor, cur)}</dd></div>{i.discountMinor > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>-{money(i.discountMinor, cur)}</dd></div>}<div className="flex justify-between"><dt>Tax ({i.taxRatePercent}%)</dt><dd>{money(i.taxMinor, cur)}</dd></div><div className="flex justify-between border-t border-border pt-1 text-base font-semibold"><dt>Total</dt><dd>{money(i.totalMinor, cur)}</dd></div><div className="flex justify-between"><dt>Paid</dt><dd>{money(i.paidMinor, cur)}</dd></div><div className="flex justify-between font-semibold"><dt>Balance due</dt><dd>{money(i.balanceMinor, cur)}</dd></div></dl>{i.notes && <p className="mt-4 whitespace-pre-wrap text-sm">{i.notes}</p>}</Card>
      <Card title="Payment history" id="p">{payments.length === 0 ? <Empty>No payments recorded yet.</Empty> : <table className="w-full text-left text-sm"><thead className="text-muted-foreground"><tr><th className="py-2">Date</th><th>Method</th><th>Status</th><th className="text-right">Amount</th></tr></thead><tbody>{payments.map((p) => <tr key={p._id} className="border-t border-border"><td className="py-2">{fmtDate(p.paymentDate)}</td><td>{pretty(p.method)}</td><td>{pretty(p.status)}</td><td className="text-right">{money(p.amountMinor, p.currency)}</td></tr>)}</tbody></table>}</Card>
    </div>
  );
}
