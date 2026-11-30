export type Kpis = {
  total: number; new: number; qualified: number; won: number; lost: number;
  conversionRate: number | null; avgResponseHours: number | null; respondedCount: number;
  valueByCurrency: { currency: string; openPipeline: number; won: number; wonCount: number; avgWon: number | null }[];
};
export type Count = { key: string; count: number };
export type Dashboard = {
  range: { key: string; from: string; to: string; prevFrom: string | null; prevTo: string | null; granularity: "day" | "week" | "month"; timezone: string };
  kpis: { current: Kpis; previous: Kpis | null };
  trend: { date: string; count: number }[];
  funnel: { stages: { stage: string; count: number }[]; lost: number; nurture: number };
  channels: Count[]; countries: Count[]; services: Count[]; enquiries: Count[]; statuses: Count[];
};
export const RANGES = [["today", "Today"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["90d", "Last 90 days"], ["year", "This year"], ["custom", "Custom"]] as const;
export const CHANNEL_LABELS: Record<string, string> = { organic_search: "Organic search", direct: "Direct", referral: "Referral", social_media: "Social media", paid_campaign: "Paid campaign", other: "Other" };
export const money = (n: number, currency: string) => new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
/** Percent change vs previous period. null when there is no baseline (previous = 0) so we never show a made-up percentage. */
export const pctChange = (cur: number, prev: number | null | undefined) => (prev == null || prev === 0 ? null : ((cur - prev) / prev) * 100);
export const fmtBucket = (iso: string, g: "day" | "week" | "month") => {
  const d = new Date(`${iso}T00:00:00Z`);
  return g === "month" ? d.toLocaleDateString(undefined, { month: "short", year: "2-digit", timeZone: "UTC" }) : d.toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" });
};
