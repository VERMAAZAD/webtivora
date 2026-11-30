"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { INVOICE_STATUSES, hasPermission } from "@webtivora/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { badgeClass, fmtDate, pretty, type Paged } from "@/lib/leads";
import { InvoiceRow, invoiceTone, money } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Empty, Skeleton, inputCls } from "@/lib/ui";
import { useRouter } from "next/navigation";
import { blankInvoice, InvoiceEditor } from "@/features/admin/invoice-editor";
import { Card } from "@/lib/ui";

export default function Invoices() {
  const { user } = useAuth(); const router = useRouter(); const canWrite = !!user && hasPermission(user.role, "invoices:write"); const [status, setStatus] = useState(""); const [q, setQ] = useState(""); const [creating, setCreating] = useState(false);
  const list = useQuery({ queryKey: ["invoices", status, q], queryFn: () => api<Paged<InvoiceRow>>(`/invoices?limit=50${status ? `&status=${status}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`) });
  const clients = useQuery({ queryKey: ["clients-all"], queryFn: () => api<Paged<{ _id: string; name: string }>>("/clients?limit=100&status=active"), enabled: canWrite && creating });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-semibold">Invoices</h1>{canWrite && <Button onClick={() => setCreating(!creating)}>{creating ? "Close" : "New invoice"}</Button>}</div>
      {creating && <Card title="New draft invoice" id="ni"><InvoiceEditor initial={blankInvoice()} clients={clients.data?.data ?? []} submitLabel="Create draft" onSubmit={async (payload) => { try { const r = await api<{ data: { _id: string } }>("/invoices", { method: "POST", body: JSON.stringify(payload) }); router.push(`/admin/invoices/${r.data._id}`); return true; } catch (e) { window.alert((e as Error).message); return false; } }} /></Card>}
      <div className="flex flex-wrap gap-2"><input aria-label="Search by invoice number" placeholder="Search number…" className={`${inputCls} max-w-xs`} value={q} onChange={(e) => setQ(e.target.value)} /><select aria-label="Filter by status" className={`${inputCls} max-w-xs`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{INVOICE_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select></div>
      {list.isLoading ? <Skeleton /> : list.isError ? <p role="alert" className="text-destructive">Could not load invoices.</p> : list.data!.data.length === 0 ? <Empty>No invoices found.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full text-left text-sm"><thead className="bg-muted/50 text-muted-foreground"><tr><th className="p-3">Invoice</th><th className="p-3">Client</th><th className="p-3">Status</th><th className="p-3 text-right">Total</th><th className="p-3 text-right">Paid</th><th className="p-3 text-right">Balance</th><th className="p-3">Due</th></tr></thead>
          <tbody>{list.data!.data.map((i) => <tr key={i._id} className="border-t border-border"><td className="p-3"><Link className="font-medium text-accent hover:underline" href={`/admin/invoices/${i._id}`}>{i.number ?? "Draft"}</Link></td><td className="p-3">{i.client?.name}</td><td className="p-3"><span className={badgeClass(invoiceTone(i.status))}>{pretty(i.status)}</span></td><td className="p-3 text-right">{money(i.totalMinor, i.currency)}</td><td className="p-3 text-right">{money(i.paidMinor, i.currency)}</td><td className="p-3 text-right">{money(i.balanceMinor, i.currency)}</td><td className="p-3">{fmtDate(i.dueDate)}</td></tr>)}</tbody></table></div>
      )}
      <p className="text-xs text-muted-foreground">Each invoice is in a single currency. Amounts in different currencies are never added together.</p>
    </div>
  );
}
