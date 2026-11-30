import nodemailer from "nodemailer";
import { env } from "../config/env";

const transport = env.SMTP_HOST
  ? nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_SECURE, auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 })
  : null;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function brandedEmail(o: { title: string; body: string; cta?: { label: string; url: string } }) {
  const btn = o.cta ? `<p style="margin:28px 0"><a href="${esc(o.cta.url)}" style="background:#1a2756;color:#fff;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:600">${esc(o.cta.label)}</a></p><p style="font-size:12px;color:#667">If the button doesn't work, copy this link:<br>${esc(o.cta.url)}</p>` : "";
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#1b2236"><p style="font-size:20px;font-weight:700;color:#1a2756">Webtivora</p><h1 style="font-size:20px">${esc(o.title)}</h1><p style="line-height:1.6">${esc(o.body)}</p>${btn}</div>`;
}

// Never throws: a mail failure must not break sign-up or password reset. Returns whether it was sent.
/** Test-only record of outgoing mail (links such as invitations and resets), so end-to-end tests can follow them. Never populated outside NODE_ENV=test. */
export const testOutbox: { to: string; subject: string; link?: string }[] = [];
const oneLine = (s: string) => s.replace(/[\r\n\u2028\u2029]+/g, " ").slice(0, 200); // header-injection guard: subjects can contain user-supplied names

export async function sendMail(to: string, subject: string, html: string, devLink?: string, attachments?: { filename: string; content: Buffer; contentType?: string }[]): Promise<boolean> {
  subject = oneLine(subject);
  if (env.NODE_ENV === "test") testOutbox.push({ to, subject, link: devLink });
  if (!transport) {
    if (!env.isProd && env.NODE_ENV !== "test") console.log(`[mail:dev] to=${to} subject="${subject}"${devLink ? `\n  link: ${devLink}` : ""}`);
    else if (env.isProd) console.warn(`[mail] SMTP not configured; email "${subject}" was not sent`);
    return false;
  }
  try { await transport.sendMail({ from: env.MAIL_FROM, to, subject, html, attachments }); return true; }
  catch (e) { console.error("[mail] send failed:", (e as Error).message); return false; }
}
