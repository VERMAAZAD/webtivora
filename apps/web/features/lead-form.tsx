"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { COUNTRIES, SERVICE_SLUGS, leadSubmissionSchema, type LeadSubmission, type LeadSubmissionInput } from "@webtivora/shared";
import { services } from "@/content/services";
import { api, ApiRequestError } from "@/lib/api";
import { Button } from "@/components/ui/button";

type Props = { source: LeadSubmission["source"]; defaultService?: (typeof SERVICE_SLUGS)[number]; submitLabel?: string; showChallenge?: boolean };
const field = "mt-1.5 w-full rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-sm transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-muted-foreground/60 hover:border-accent/40 focus:border-accent focus:bg-background focus:outline-none focus:ring-4 focus:ring-accent/15";

export function LeadForm({ source, defaultService, submitLabel = "Send request", showChallenge }: Props) {
  const [state, setState] = useState<{ kind: "idle" | "done" | "error"; msg?: string; ref?: string }>({ kind: "idle" });
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<LeadSubmissionInput, unknown, LeadSubmission>({
    resolver: zodResolver(leadSubmissionSchema),
    defaultValues: { source, service: defaultService, tracking: {} },
  });

  // Capture attribution client-side; the server re-validates and stores it (Phase 4).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setValue("tracking", {
      landingPage: window.location.pathname, referrer: document.referrer || undefined,
      utmSource: q.get("utm_source") ?? undefined, utmMedium: q.get("utm_medium") ?? undefined,
      utmCampaign: q.get("utm_campaign") ?? undefined,
    });
    // The hero URL box hands over the address as ?url=. Only plain http(s) URLs are accepted; the form still validates on submit.
    const prefill = q.get("url");
    if (prefill && /^https?:\/\/[^\s]+$/i.test(prefill)) setValue("website", prefill.slice(0, 300));
  }, [setValue]);

  async function onSubmit(values: LeadSubmission) {
    setState({ kind: "idle" });
    try {
      const res = await api<{ success: true; data: { reference: string } }>("/leads/public", {
        method: "POST", body: JSON.stringify({ ...values, tracking: { ...values.tracking, submittedAt: new Date().toISOString() } }),
      });
      setState({ kind: "done", ref: res.data.reference });
    } catch (e) {
      const unavailable = e instanceof ApiRequestError && e.status === 404;
      setState({ kind: "error", msg: unavailable ? "Submissions are not enabled yet. Please try again soon." : e instanceof Error ? e.message : "Something went wrong. Please try again." });
    }
  }

  if (state.kind === "done") {
    return (
      <div role="status" className="rounded-lg border border-border bg-muted/40 p-6">
        <h3 className="text-xl font-semibold">Thank you, we have your request.</h3>
        <p className="mt-2 text-muted-foreground">Your reference is <strong>{state.ref}</strong>. A specialist will review it and reply by email.</p>
      </div>
    );
  }
  const err = (m?: string) => m && <p role="alert" className="mt-1 text-sm text-destructive">{m}</p>;
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium">Full name<input className={field} autoComplete="name" {...register("fullName")} />{err(errors.fullName?.message)}</label>
      <label className="text-sm font-medium">Business email<input type="email" className={field} autoComplete="email" {...register("email")} />{err(errors.email?.message)}</label>
      <label className="text-sm font-medium">Website URL<input className={field} placeholder="https://" {...register("website")} />{err(errors.website?.message)}</label>
      <label className="text-sm font-medium">Company name<input className={field} autoComplete="organization" {...register("company")} /></label>
      <label className="text-sm font-medium">Country
        <select className={field} defaultValue="" {...register("country")}><option value="" disabled>Select…</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select>{err(errors.country?.message)}</label>
      <label className="text-sm font-medium">Industry<input className={field} {...register("industry")} /></label>
      <label className="text-sm font-medium sm:col-span-2">Main service required
        <select className={field} defaultValue={defaultService ?? ""} {...register("service")}><option value="" disabled>Select…</option>{services.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select>{err(errors.service?.message)}</label>
      {showChallenge && <label className="text-sm font-medium sm:col-span-2">Main website challenge<textarea rows={3} className={field} {...register("challenge")} /></label>}
      <label className="text-sm font-medium sm:col-span-2">Message (optional)<textarea rows={4} className={field} {...register("message")} /></label>
      <div aria-hidden className="absolute -left-[9999px]"><input tabIndex={-1} autoComplete="off" {...register("hp")} /></div>
      <div className="sm:col-span-2">
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" {...register("consent")} />I agree to Webtivora contacting me about this request.</label>
        {err(errors.consent?.message)}
      </div>
      {state.kind === "error" && <p role="alert" className="text-sm text-destructive sm:col-span-2">{state.msg}</p>}
      <div className="sm:col-span-2"><Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? "Sending…" : submitLabel}</Button></div>
    </form>
  );
}
