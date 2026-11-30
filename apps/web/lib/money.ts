export const money = (minor: number, currency: string) => new Intl.NumberFormat("en", { style: "currency", currency }).format(minor / 100);
/** Parses "12", "12.5", "12.50" into whole minor units without floating-point drift. NaN if invalid or more than 2 decimals. */
export function toMinor(input: string): number {
  const s = input.trim(); if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  const [i, f = ""] = s.split("."); return parseInt(i, 10) * 100 + parseInt((f + "00").slice(0, 2), 10);
}
export const fromMinor = (n: number) => (n / 100).toFixed(2);
export type InvoiceRow = {
  _id: string; number?: string; state: string; status: string; currency: string; issueDate?: string; dueDate: string; totalMinor: number; paidMinor: number; balanceMinor: number; subtotalMinor: number; discountMinor: number; taxMinor: number; taxRatePercent: number;
  discount?: { type?: "percent" | "fixed"; value?: number; valueMinor?: number }; notes?: string; project?: string; client?: { _id: string; name: string };
  lineItems: { description: string; quantity: number; unitPriceMinor: number; amountMinor: number }[];
};
export type PaymentRow = { _id: string; reference: string; amountMinor: number; currency: string; method: string; status: string; paymentDate: string; transactionReference?: string; invoice?: { _id: string; number?: string }; client?: { name: string } };
export const invoiceTone = (s: string) => ({ paid: "won", overdue: "lost", partially_paid: "contacted", sent: "new", draft: "nurture", cancelled: "nurture" } as Record<string, string>)[s] ?? "new";
