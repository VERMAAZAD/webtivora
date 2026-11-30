import PDFDocument from "pdfkit";
import { clean } from "./seoReport";
import { effectiveStatus } from "./finance";

export const money = (minor: number, currency: string) => new Intl.NumberFormat("en", { style: "currency", currency }).format(minor / 100);
const NAVY = "#1a2756";
type Line = { description: string; quantity: number; unitPriceMinor: number; amountMinor: number };
export type InvoicePdfInput = {
  invoice: { number?: string; state: string; currency: string; issueDate?: Date; dueDate: Date; lineItems: Line[]; subtotalMinor: number; discountMinor: number; discount?: { type?: string; value?: number } | null; taxMinor: number; taxRatePercent: number; totalMinor: number; paidMinor: number; notes?: string };
  clientName: string;
  business: { name: string; address?: string; taxId?: string; paymentInstructions?: string };
};
const STAMP: Record<string, [string, string]> = { paid: ["PAID", "#15803d"], draft: ["DRAFT", "#64748b"], cancelled: ["CANCELLED", "#b91c1c"], overdue: ["OVERDUE", "#b91c1c"], partially_paid: ["PARTIALLY PAID", "#a16207"], sent: ["", ""] };

export function buildInvoicePdf({ invoice: inv, clientName, business }: InvoicePdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50, bufferPages: true, info: { Title: `Invoice ${inv.number ?? "(draft)"}`, Author: clean(business.name) } });
    const chunks: Buffer[] = []; doc.on("data", (c) => chunks.push(c)); doc.on("end", () => resolve(Buffer.concat(chunks))); doc.on("error", reject);
    const W = doc.page.width - 100, R = 50 + W, cur = inv.currency, d = (x?: Date) => (x ? x.toISOString().slice(0, 10) : "-");
    const status = effectiveStatus({ state: inv.state, totalMinor: inv.totalMinor, paidMinor: inv.paidMinor, dueDate: inv.dueDate });

    doc.font("Helvetica-Bold").fontSize(20).fillColor(NAVY).text(clean(business.name), 50, 50);
    doc.font("Helvetica").fontSize(9).fillColor("#475569"); if (business.address) doc.text(clean(business.address), { width: 250 }); if (business.taxId) doc.text(`Tax ID: ${clean(business.taxId)}`);
    doc.font("Helvetica-Bold").fontSize(22).fillColor("#111827").text("INVOICE", 350, 50, { width: R - 350, align: "right" });
    doc.font("Helvetica").fontSize(10).fillColor("#334155").text(inv.number ?? "Draft (no number yet)", 350, 78, { width: R - 350, align: "right" });
    doc.font("Helvetica").fontSize(9).fillColor("#64748b").text(`Currency: ${cur}`, 350, 92, { width: R - 350, align: "right" });
    const [stamp, color] = STAMP[status]; if (stamp) doc.font("Helvetica-Bold").fontSize(12).fillColor(color).text(stamp, 350, 106, { width: R - 350, align: "right" });

    doc.y = Math.max(doc.y, 130); doc.x = 50;
    const y0 = 140; doc.font("Helvetica-Bold").fontSize(9).fillColor("#475569").text("BILL TO", 50, y0).text("ISSUE DATE", 350, y0, { width: 90 }).text("DUE DATE", 450, y0, { width: 95 });
    doc.font("Helvetica").fontSize(11).fillColor("#111827").text(clean(clientName), 50, y0 + 14, { width: 280 }).text(d(inv.issueDate), 350, y0 + 14, { width: 90 }).text(d(inv.dueDate), 450, y0 + 14, { width: 95 });

    const cols = { desc: 50, qty: 335, unit: 400, amt: 480 }; const header = (y: number) => {
      doc.rect(50, y, W, 20).fill("#f1f5f9"); doc.font("Helvetica-Bold").fontSize(9).fillColor("#334155");
      doc.text("DESCRIPTION", cols.desc + 6, y + 6, { width: 270 }).text("QTY", cols.qty, y + 6, { width: 50, align: "right" }).text("UNIT", cols.unit, y + 6, { width: 70, align: "right" }).text("AMOUNT", cols.amt - 10, y + 6, { width: R - cols.amt + 10 - 6, align: "right" });
    };
    let y = 200; header(y); y += 26;
    for (const l of inv.lineItems) {
      doc.font("Helvetica").fontSize(10); const h = Math.max(16, doc.heightOfString(clean(l.description), { width: 270 }) + 6);
      if (y + h > doc.page.height - 200) { doc.addPage(); y = 50; header(y); y += 26; }
      doc.fillColor("#111827").text(clean(l.description), cols.desc + 6, y, { width: 270 }).text(String(l.quantity), cols.qty, y, { width: 50, align: "right" }).text(money(l.unitPriceMinor, cur), cols.unit, y, { width: 70, align: "right" }).text(money(l.amountMinor, cur), cols.amt - 10, y, { width: R - cols.amt + 10 - 6, align: "right" });
      y += h; doc.moveTo(50, y - 2).lineTo(R, y - 2).strokeColor("#e2e8f0").stroke();
    }
    if (y > doc.page.height - 190) { doc.addPage(); y = 50; }
    y += 10; const row = (label: string, value: string, bold = false, col = "#111827") => { doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 12 : 10).fillColor(col).text(label, 330, y, { width: 130 }).text(value, 450, y, { width: R - 450 - 6, align: "right" }); y += bold ? 20 : 16; };
    row("Subtotal", money(inv.subtotalMinor, cur));
    if (inv.discountMinor > 0) row(inv.discount?.type === "percent" ? `Discount (${inv.discount.value}%)` : "Discount", `-${money(inv.discountMinor, cur)}`);
    if (inv.taxMinor > 0 || inv.taxRatePercent > 0) row(`Tax (${inv.taxRatePercent}%)`, money(inv.taxMinor, cur));
    doc.moveTo(330, y).lineTo(R, y).strokeColor("#94a3b8").stroke(); y += 6; row("Total", money(inv.totalMinor, cur), true, NAVY);
    if (inv.paidMinor > 0) row("Paid", `-${money(inv.paidMinor, cur)}`);
    row("Balance due", money(Math.max(0, inv.totalMinor - inv.paidMinor), cur), true, inv.totalMinor - inv.paidMinor > 0 ? "#b91c1c" : "#15803d");
    doc.x = 50; doc.y = y + 16;
    if (inv.notes) { doc.font("Helvetica-Bold").fontSize(9).fillColor("#475569").text("NOTES", 50, doc.y); doc.font("Helvetica").fontSize(10).fillColor("#111827").text(clean(inv.notes), 50, doc.y + 2, { width: W }); doc.moveDown(0.8); }
    if (business.paymentInstructions && inv.state === "issued") { doc.font("Helvetica-Bold").fontSize(9).fillColor("#475569").text("PAYMENT INSTRUCTIONS", 50, doc.y); doc.font("Helvetica").fontSize(10).fillColor("#111827").text(clean(business.paymentInstructions), 50, doc.y + 2, { width: W }); }

    const range = doc.bufferedPageRange();
    for (let p = 0; p < range.count; p++) { doc.switchToPage(p); const mb = doc.page.margins.bottom; doc.page.margins.bottom = 0; doc.font("Helvetica").fontSize(8).fillColor("#94a3b8").text(`${clean(business.name)} | Invoice ${inv.number ?? "(draft)"} | Page ${p + 1} of ${range.count}`, 50, doc.page.height - 36, { width: W, align: "center", lineBreak: false }); doc.page.margins.bottom = mb; }
    doc.end();
  });
}
