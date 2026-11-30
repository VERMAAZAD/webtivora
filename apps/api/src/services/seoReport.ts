import PDFDocument from "pdfkit";
import { SEO_CATEGORY_LABELS, SEVERITIES } from "@webtivora/shared";
import { bySeverityThenDate, summarize } from "./seo";

// PDFKit's built-in fonts only cover Latin-1. Map common typography, replace everything else with "?" (per code point) so output never breaks.
const MAP: Record<string, string> = { "\u2018": "'", "\u2019": "'", "\u201C": '"', "\u201D": '"', "\u2013": "-", "\u2014": "-", "\u2026": "...", "\u2022": "*" };
export const clean = (s?: string | null) => Array.from(s ?? "").map((ch) => MAP[ch] ?? (/[\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/.test(ch) ? ch : "?")).join("");
export const slug = (s: string) => clean(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "report";
const catLabel = (c: string) => (SEO_CATEGORY_LABELS as Record<string, string>)[c] ?? c.replace(/_/g, " ");
const pretty = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
const SEV_COLOR: Record<string, string> = { critical: "#b91c1c", high: "#c2410c", medium: "#a16207", low: "#1d4ed8", informational: "#475569" };
const NAVY = "#1a2756";

type Issue = { title: string; description?: string; category: string; severity: string; status: string; priority?: string; affectedUrl?: string; evidence?: string; recommendation?: string; clientVisible?: boolean; assignedTo?: { name: string } | null; createdAt?: Date };
export type ReportInput = { audit: { title: string; summary?: string; auditDate?: Date; status: string }; clientName: string; issues: Issue[]; audience: "client" | "staff" };

export function buildAuditPdf(input: ReportInput): Promise<Buffer> {
  const { audit, clientName, audience } = input;
  const issues = [...input.issues].sort(bySeverityThenDate);
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50, bufferPages: true, info: { Title: clean(audit.title), Author: "Webtivora", Subject: "SEO audit report" } });
    const chunks: Buffer[] = []; doc.on("data", (c) => chunks.push(c)); doc.on("end", () => resolve(Buffer.concat(chunks))); doc.on("error", reject);
    const W = doc.page.width - 100;
    const need = (h: number) => { if (doc.y + h > doc.page.height - 70) doc.addPage(); };
    const blockHeight = (i: Issue) => {
      doc.font("Helvetica").fontSize(10);
      const parts = [i.affectedUrl, i.description, i.evidence, i.recommendation, audience === "staff" ? "x" : ""].filter(Boolean) as string[];
      return 52 + parts.reduce((h, t) => h + 12 + doc.heightOfString(clean(t), { width: W }) + 4, 0) + doc.heightOfString(clean(i.title), { width: W });
    };
    const label = (k: string, v?: string | null) => { if (!v) return; need(30); doc.font("Helvetica-Bold").fontSize(9).fillColor("#475569").text(k.toUpperCase(), { width: W }); doc.font("Helvetica").fontSize(10).fillColor("#111827").text(clean(v), { width: W }); doc.moveDown(0.4); };

    doc.font("Helvetica-Bold").fontSize(20).fillColor(NAVY).text("Webtivora");
    doc.font("Helvetica").fontSize(9).fillColor("#64748b").text("Technical SEO, AI search visibility and website growth"); doc.moveDown(1.2);
    doc.font("Helvetica-Bold").fontSize(18).fillColor("#111827").text(clean(audit.title), { width: W }); doc.moveDown(0.3);
    doc.font("Helvetica").fontSize(10).fillColor("#334155").text(`Client: ${clean(clientName)}`).text(`Audit date: ${(audit.auditDate ?? new Date()).toISOString().slice(0, 10)}`).text(`Report generated: ${new Date().toISOString().slice(0, 10)}`);
    if (audit.status === "draft") doc.moveDown(0.4).font("Helvetica-Bold").fillColor("#b91c1c").text("DRAFT - not yet shared with the client");
    if (audience === "staff") doc.font("Helvetica").fillColor("#64748b").text("Internal version: includes findings hidden from the client.");
    doc.moveDown(1);
    if (audit.summary) { doc.font("Helvetica-Bold").fontSize(13).fillColor(NAVY).text("Summary"); doc.moveDown(0.3); doc.font("Helvetica").fontSize(10).fillColor("#111827").text(clean(audit.summary), { width: W }); doc.moveDown(1); }

    const s = summarize(issues);
    doc.font("Helvetica-Bold").fontSize(13).fillColor(NAVY).text("Findings overview"); doc.moveDown(0.4);
    doc.font("Helvetica").fontSize(10).fillColor("#111827").text(`${s.total} finding${s.total === 1 ? "" : "s"}. ${s.open} open or in progress, ${s.resolved} fixed or verified, ${s.byStatus.ignored} ignored.` + (s.resolutionRate === null ? "" : ` Resolution rate: ${s.resolutionRate}%.`), { width: W }); doc.moveDown(0.5);
    for (const sev of SEVERITIES) { need(16); const y = doc.y; doc.font("Helvetica-Bold").fontSize(10).fillColor(SEV_COLOR[sev]).text(pretty(sev), 50, y, { width: 110, lineBreak: false }); doc.font("Helvetica").fillColor("#111827").text(String(s.bySeverity[sev]), 160, y, { width: 40, lineBreak: false }); doc.x = 50; doc.y = y + 15; }
    doc.moveDown(1);

    if (issues.length === 0) doc.font("Helvetica").fontSize(11).fillColor("#111827").text("No findings are recorded for this audit.");
    let n = 0;
    for (const i of issues) {
      need(blockHeight(i)); n++;
      doc.moveTo(50, doc.y).lineTo(50 + W, doc.y).strokeColor("#e2e8f0").stroke(); doc.moveDown(0.5);
      doc.font("Helvetica-Bold").fontSize(11).fillColor("#111827").text(`${n}. ${clean(i.title)}`, { width: W });
      doc.font("Helvetica-Bold").fontSize(9).fillColor(SEV_COLOR[i.severity]).text(pretty(i.severity), { continued: true }).font("Helvetica").fillColor("#475569").text(`  |  ${catLabel(i.category)}  |  Status: ${pretty(i.status)}${i.priority ? `  |  Priority: ${pretty(i.priority)}` : ""}`); doc.moveDown(0.3);
      label("Affected URL", i.affectedUrl); label("Description", i.description); label("Evidence", i.evidence); label("Recommended solution", i.recommendation);
      if (audience === "staff") label("Internal", `${i.clientVisible ? "Visible to client" : "Hidden from client"}${i.assignedTo ? `; assigned to ${i.assignedTo.name}` : ""}`);
      doc.moveDown(0.6);
    }

    const range = doc.bufferedPageRange();
    for (let p = 0; p < range.count; p++) {
      doc.switchToPage(p); const mb = doc.page.margins.bottom; doc.page.margins.bottom = 0; // allow writing in the footer zone without auto page breaks
      doc.font("Helvetica").fontSize(8).fillColor("#94a3b8").text(`Webtivora | ${clean(audit.title)} | Page ${p + 1} of ${range.count}`, 50, doc.page.height - 36, { width: W, align: "center", lineBreak: false }); doc.page.margins.bottom = mb;
    }
    doc.end();
  });
}
