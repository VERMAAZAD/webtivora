import { COUNTRIES, SERVICE_SLUGS } from "@webtivora/shared";
import { Setting } from "../models/Setting";

export type Rule = { key: string; label: string; points: number; enabled: boolean };
// Only signals we actually collect. Budget and site quality are NOT collected, so they are not scored.
export const DEFAULT_RULES: Rule[] = [
  { key: "businessEmail", label: "Business email (not a free provider)", points: 20, enabled: true },
  { key: "website", label: "Website URL provided", points: 15, enabled: true },
  { key: "relevantService", label: "Selected one of our services", points: 10, enabled: true },
  { key: "targetCountry", label: "Located in a target market (US, UK, CA, AU)", points: 20, enabled: true },
  { key: "company", label: "Company name provided", points: 10, enabled: true },
  { key: "detailedMessage", label: "Detailed message or challenge (50+ characters)", points: 15, enabled: true },
  { key: "industry", label: "Industry provided", points: 10, enabled: true },
];
const FREE = new Set(["gmail.com", "googlemail.com", "yahoo.com", "outlook.com", "hotmail.com", "live.com", "msn.com", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "gmx.com", "yandex.com", "mail.com", "zoho.com"]);
const TARGET = new Set(COUNTRIES.filter((c) => c !== "Other"));

type Input = { email?: string; website?: string; service?: string; country?: string; company?: string; message?: string; challenge?: string; industry?: string };
const signals: Record<string, (l: Input) => boolean> = {
  businessEmail: (l) => !!l.email && !FREE.has(l.email.split("@")[1] ?? ""),
  website: (l) => !!l.website,
  relevantService: (l) => !!l.service && (SERVICE_SLUGS as readonly string[]).includes(l.service),
  targetCountry: (l) => !!l.country && TARGET.has(l.country as never),
  company: (l) => !!l.company,
  detailedMessage: (l) => ((l.message ?? "").length + (l.challenge ?? "").length) >= 50,
  industry: (l) => !!l.industry,
};

export async function getRules(): Promise<Rule[]> {
  const s = await Setting.findOne({ key: "lead_scoring" }).lean();
  const saved = (s?.value as { key: string; points: number; enabled: boolean }[] | undefined) ?? [];
  return DEFAULT_RULES.map((r) => { const o = saved.find((x) => x.key === r.key); return o ? { ...r, points: o.points, enabled: o.enabled } : r; });
}
export function scoreLead(l: Input, rules: Rule[]) {
  const active = rules.filter((r) => r.enabled);
  const breakdown = active.map((r) => ({ key: r.key, label: r.label, points: r.points, met: !!signals[r.key]?.(l) }));
  return { total: breakdown.filter((b) => b.met).reduce((n, b) => n + b.points, 0), max: active.reduce((n, r) => n + r.points, 0), breakdown };
}
// Priority is a suggestion derived from the score share; staff can override it.
export const priorityFor = (total: number, max: number) => { const p = max ? total / max : 0; return p >= 0.7 ? "high" : p >= 0.4 ? "medium" : "low"; };
