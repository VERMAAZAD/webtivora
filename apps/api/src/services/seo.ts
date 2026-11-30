import { ISSUE_STATUSES, SEVERITIES } from "@webtivora/shared";

type I = { severity: string; status: string; createdAt?: Date };
/** Resolution rate = (Fixed + Verified) / (all findings minus Ignored). null when there is nothing to measure. No invented score. */
export function summarize(issues: I[]) {
  const bySeverity = Object.fromEntries(SEVERITIES.map((s) => [s, 0])) as Record<string, number>;
  const byStatus = Object.fromEntries(ISSUE_STATUSES.map((s) => [s, 0])) as Record<string, number>;
  for (const i of issues) { bySeverity[i.severity]++; byStatus[i.status]++; }
  const resolved = byStatus.fixed + byStatus.verified, denom = issues.length - byStatus.ignored;
  return { total: issues.length, bySeverity, byStatus, resolved, open: byStatus.open + byStatus.in_progress, resolutionRate: denom > 0 ? Math.round((resolved / denom) * 100) : null };
}
export const bySeverityThenDate = <T extends I>(a: T, b: T) => SEVERITIES.indexOf(a.severity as never) - SEVERITIES.indexOf(b.severity as never) || +(a.createdAt ?? 0) - +(b.createdAt ?? 0);
