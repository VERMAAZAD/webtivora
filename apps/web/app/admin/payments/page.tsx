"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PAYMENT_STATUSES } from "@webtivora/shared";
import { api } from "@/lib/api";
import { fmtDateTime, pretty, type Paged } from "@/lib/leads";
import { PaymentRow, money } from "@/lib/money";
import { Empty, Skeleton, inputCls } from "@/lib/ui";

export default function Payments() {
  const [status, setStatus] = useState(""); const q = useQuery({ queryKey: ["payments", status], queryFn: () => api<Paged<PaymentRow>>(`/payments?limit=100${status ? `&status=${status}` : ""}`) });
  return (
    <div className="space-y-6"><h1 className="text-3xl font-semibold">Payments</h1>
      <select aria-label="Filter by status" className={`${inputCls} max-w-xs`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select>
      {q.isLoading ? <Skeleton /> : q.isError ? <p role="alert" className="text-destructive">Could not load payments.</p> : q.data!.data.length === 0 ? <Empty>No payments recorded yet. Record a payment from an issued invoice.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full text-left text-sm"><thead className="bg-muted/50 text-muted-foreground"><tr><th className="p-3">Payment</th><th className="p-3">Client</th><th className="p-3">Invoice</th><th className="p-3">Method</th><th className="p-3 text-right">Amount</th><th className="p-3">Status</th><th className="p-3">Date</th></tr></thead>
          <tbody>{q.data!.data.map((p) => <tr key={p._id} className="border-t border-border"><td className="p-3">{p.reference}</td><td className="p-3">{p.client?.name}</td><td className="p-3">{p.invoice && <Link className="text-accent hover:underline" href={`/admin/invoices/${p.invoice._id}`}>{p.invoice.number}</Link>}</td><td className="p-3">{pretty(p.method)}</td><td className="p-3 text-right">{money(p.amountMinor, p.currency)}</td><td className="p-3">{pretty(p.status)}</td><td className="p-3">{fmtDateTime(p.paymentDate)}</td></tr>)}</tbody></table></div>
      )}
    </div>
  );
}
