"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { badgeClass, fmtDate, pretty } from "@/lib/leads";
import { InvoiceRow, invoiceTone, money } from "@/lib/money";
import { Empty, Skeleton } from "@/lib/ui";

export default function Invoices() {
  const q = useQuery({ queryKey: ["portal-invoices"], queryFn: () => api<{ data: { invoices: InvoiceRow[]; outstanding: { currency: string; amountMinor: number }[]; overdueCount: number } }>("/portal/invoices") }); const d = q.data?.data;
  return (
    <div className="space-y-6"><h1 className="text-3xl font-semibold">Invoices</h1>
      {q.isLoading ? <Skeleton /> : q.isError ? <p role="alert" className="text-destructive">Could not load invoices.</p> : d && (<>
        <div className="rounded-lg border border-border p-4"><p className="text-sm text-muted-foreground">Outstanding</p>{d.outstanding.length === 0 ? <p className="mt-1 text-lg font-semibold">Nothing due. You are all paid up.</p> : <ul className="mt-1 flex flex-wrap gap-x-6 text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>{d.outstanding.map((o) => <li key={o.currency}>{money(o.amountMinor, o.currency)}</li>)}</ul>}{d.overdueCount > 0 && <p role="status" className="mt-2 text-sm text-destructive">{d.overdueCount} invoice{d.overdueCount === 1 ? " is" : "s are"} overdue.</p>}</div>
        {d.invoices.length === 0 ? <Empty>No invoices yet.</Empty> : <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full text-left text-sm"><thead className="bg-muted/50 text-muted-foreground"><tr><th className="p-3">Invoice</th><th className="p-3">Issued</th><th className="p-3">Due</th><th className="p-3">Status</th><th className="p-3 text-right">Total</th><th className="p-3 text-right">Balance</th></tr></thead>
          <tbody>{d.invoices.map((i) => <tr key={i._id} className="border-t border-border"><td className="p-3"><Link className="font-medium text-accent hover:underline" href={`/dashboard/invoices/${i._id}`}>{i.number}</Link></td><td className="p-3">{fmtDate(i.issueDate)}</td><td className="p-3">{fmtDate(i.dueDate)}</td><td className="p-3"><span className={badgeClass(invoiceTone(i.status))}>{pretty(i.status)}</span></td><td className="p-3 text-right">{money(i.totalMinor, i.currency)}</td><td className="p-3 text-right">{money(i.balanceMinor, i.currency)}</td></tr>)}</tbody></table></div>}
      </>)}
    </div>
  );
}
