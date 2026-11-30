import { LEAD_STATUS_LABELS, type LeadStatus } from "@webtivora/shared";

export type LeadRow = {
  _id: string; reference: string; fullName: string; email: string; company?: string; website?: string; country?: string; industry?: string;
  service?: string; source: string; channel?: string; status: LeadStatus; priority: "low" | "medium" | "high";
  score?: { total: number; max: number; breakdown: { key: string; label: string; points: number; met: boolean }[] };
  assignedTo?: { _id: string; name: string; email?: string } | null; followUpAt?: string; estimatedValue?: { amount: number; currency: string };
  createdAt: string; updatedAt: string; firstResponseAt?: string; duplicateOf?: string; client?: string;
  tracking?: { landingPage?: string; referrer?: string; utmSource?: string; utmMedium?: string; utmCampaign?: string };
  message?: string; challenge?: string;
};
export type Activity = { _id: string; type: string; body?: string; meta?: Record<string, any>; actor?: { name: string }; createdAt: string };
export type Paged<T> = { success: true; data: T[]; meta: { page: number; limit: number; total: number; pages: number } };
export type Wrapped<T> = { success: true; data: T };

export const statusLabel = (s: string) => LEAD_STATUS_LABELS[s as LeadStatus] ?? s;
export const pretty = (s?: string) => (s ? s.replace(/[-_]/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "");
export const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "-");
export const fmtDateTime = (d?: string) => (d ? new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "-");

const tone: Record<string, string> = {
  new: "bg-accent/15 text-accent", contacted: "bg-warning/20 text-warning", qualified: "bg-success/15 text-success",
  proposal_sent: "bg-accent/15 text-accent", negotiation: "bg-warning/20 text-warning", won: "bg-success/20 text-success",
  lost: "bg-destructive/15 text-destructive", nurture: "bg-muted text-muted-foreground",
  high: "bg-destructive/15 text-destructive", critical: "bg-destructive/25 text-destructive", informational: "bg-muted text-muted-foreground", medium: "bg-warning/20 text-warning", low: "bg-muted text-muted-foreground",
};
export const badgeClass = (k: string) => `inline-block rounded px-2 py-0.5 text-xs font-semibold ${tone[k] ?? "bg-muted"}`;

export function describeActivity(a: Activity): string {
  const m = a.meta ?? {};
  switch (a.type) {
    case "created": return `Lead created (${pretty(m.source)})`;
    case "resubmitted": return "Submitted the form again" + (a.body ? `: ${a.body}` : "");
    case "status_change": return `Status: ${statusLabel(m.from)} → ${statusLabel(m.to)}${m.bulk ? " (bulk)" : ""}`;
    case "assignment": return a.body ?? "Assignment changed";
    case "follow_up": return m.to ? `Follow-up set for ${fmtDate(m.to)}` : "Follow-up cleared";
    case "field_update": return `${pretty(m.field)} changed${m.from != null || m.to != null ? `: ${m.from ?? "empty"} → ${m.to ?? "empty"}` : ""}`;
    case "email": return `${a.body ?? "Email"} (${m.sent ? "sent" : "not sent"})`;
    default: return a.body ?? a.type;
  }
}
