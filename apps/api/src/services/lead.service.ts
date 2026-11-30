import { randomBytes } from "node:crypto";
import type { LeadSubmission } from "@webtivora/shared";
import { normalizeUrl } from "@webtivora/shared";
import { Lead } from "../models/Lead";
import { LeadActivity } from "../models/LeadActivity";
import { User } from "../models/User";
import { getRules, scoreLead, priorityFor } from "./scoring";
import { brandedEmail, sendMail } from "../utils/mailer";
import { env } from "../config/env";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no look-alike characters
export const newReference = () => `WV-${new Date().getFullYear()}-${Array.from(randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join("")}`;

const SEARCH = ["google.", "bing.", "duckduckgo.", "yahoo.", "baidu.", "ecosia.", "yandex."];
const SOCIAL = ["facebook.", "instagram.", "linkedin.", "twitter.", "t.co", "x.com", "youtube.", "reddit.", "pinterest.", "tiktok."];
export function classifyChannel(t: { utmMedium?: string; utmSource?: string; referrer?: string }) {
  const med = (t.utmMedium ?? "").toLowerCase();
  if (/(cpc|ppc|paid|display|ads?)$/.test(med)) return "paid_campaign" as const;
  if (/social/.test(med) || SOCIAL.some((s) => (t.utmSource ?? "").toLowerCase().includes(s.replace(".", "")))) return "social_media" as const;
  if (med === "organic") return "organic_search" as const;
  let host = ""; try { host = t.referrer ? new URL(t.referrer).hostname : ""; } catch { /* ignore */ }
  if (!host) return t.utmSource ? ("other" as const) : ("direct" as const);
  if (SEARCH.some((s) => host.includes(s))) return "organic_search" as const;
  if (SOCIAL.some((s) => host.includes(s))) return "social_media" as const;
  return "referral" as const;
}

async function uniqueReference() {
  for (let i = 0; i < 5; i++) { const r = newReference(); if (!(await Lead.exists({ reference: r }))) return r; }
  throw new Error("Could not generate a unique lead reference");
}

type Created = { lead: InstanceType<typeof Lead>; resubmission: boolean };
export async function createLead(input: Partial<LeadSubmission> & { fullName: string; email: string; source: string }, opts: { actorId?: string } = {}): Promise<Created> {
  const website = input.website ? normalizeUrl(input.website) ?? undefined : undefined;
  const email = input.email.toLowerCase();

  // Duplicate handling (public submissions only): same email + service within 24h = a resubmission, not a new lead.
  if (!opts.actorId) {
    const recent = await Lead.findOne({ email, service: input.service, deletedAt: null, createdAt: { $gt: new Date(Date.now() - 24 * 3600_000) } });
    if (recent) {
      await LeadActivity.create({ lead: recent._id, type: "resubmitted", body: input.message || input.challenge || undefined, meta: { source: input.source } });
      recent.lastActivityAt = new Date(); await recent.save();
      return { lead: recent, resubmission: true };
    }
  }
  const earlier = await Lead.findOne({ email, deletedAt: null }).sort({ createdAt: 1 }).select("_id");
  const rules = await getRules();
  const score = scoreLead({ ...input, email, website }, rules);
  const t = input.tracking ?? {};
  const lead = await Lead.create({
    reference: await uniqueReference(), fullName: input.fullName, email, website, company: input.company || undefined,
    country: input.country, industry: input.industry || undefined, service: input.service,
    challenge: input.challenge || undefined, message: input.message || undefined, source: input.source,
    channel: classifyChannel(t), tracking: { ...t, submittedAt: t.submittedAt ? new Date(t.submittedAt) : undefined },
    score, priority: priorityFor(score.total, score.max), duplicateOf: earlier?._id, lastActivityAt: new Date(),
    consentAt: opts.actorId ? undefined : new Date(),
  });
  await LeadActivity.create({ lead: lead._id, type: "created", actor: opts.actorId, meta: { source: input.source, duplicateOf: earlier?.id } });
  return { lead, resubmission: false };
}

async function notifyRecipients(): Promise<string[]> {
  const configured = (process.env.LEAD_NOTIFY_EMAILS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (configured.length) return configured;
  return (await User.find({ role: { $in: ["super_admin", "admin"] }, status: "active" }).select("email")).map((u) => u.email);
}

// Sends acknowledgement + admin notification. Never throws; outcomes are written to the lead's email history.
export async function sendLeadEmails(lead: InstanceType<typeof Lead>) {
  const ack = sendMail(lead.email, `We received your request (${lead.reference})`, brandedEmail({
    title: "Thanks, we have your request",
    body: `Hi ${lead.fullName.split(" ")[0]}, your reference is ${lead.reference}. A Webtivora specialist will review your request and reply by email. This is an acknowledgement only; no automated audit has been run.`,
  }));
  const link = `${env.WEB_URL}/admin/leads/${lead.id}`;
  const recipients = await notifyRecipients();
  const notify = Promise.all(recipients.map((to) => sendMail(to, `New lead ${lead.reference}: ${lead.fullName}`, brandedEmail({
    title: "New lead received",
    body: `${lead.fullName} (${lead.email}) requested ${lead.service?.replace(/-/g, " ")} via ${lead.source.replace(/_/g, " ")}. Score ${lead.score?.total}/${lead.score?.max}.`,
    cta: { label: "Open lead", url: link },
  }), link)));
  const [ackSent, notified] = await Promise.all([ack, notify]);
  await LeadActivity.create([
    { lead: lead._id, type: "email", body: "Acknowledgement email to lead", meta: { kind: "acknowledgement", to: lead.email, sent: ackSent } },
    { lead: lead._id, type: "email", body: "Admin notification", meta: { kind: "admin_notification", recipients: recipients.length, sent: notified.filter(Boolean).length } },
  ]);
}
