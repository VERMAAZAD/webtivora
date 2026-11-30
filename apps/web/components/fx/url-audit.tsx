"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { ArrowRight, Check, Globe } from "lucide-react";
import { cn } from "@/lib/utils";

/** Turns what people actually type ("mysite.com", "www.mysite.com/shop") into a clean https URL, or null. */
export function normalizeUrl(raw: string): string | null {
  const v = raw.trim();
  if (!v || /\s/.test(v)) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (!/^https?:$/.test(u.protocol) || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)) return null;
    return u.href.replace(/\/$/, "");
  } catch { return null; }
}

/**
 * The hero's audit entry. Progressive enhancement: with no JavaScript it is a plain GET form to /free-seo-audit?url=...
 * With JavaScript it validates inline, plays a short scan sweep, and hands the URL to the real request form.
 * It does not crawl anything itself: audits are reviewed by a specialist (see /free-seo-audit).
 */
export function UrlAudit({ className, label = "Start Free Website Audit", id: idProp }: { className?: string; label?: string; id?: string }) {
  const router = useRouter();
  const auto = useId(), id = idProp ?? auto, errId = `${id}-err`;
  const [value, setValue] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const valid = normalizeUrl(value) !== null;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const url = normalizeUrl(value);
    if (!url) { setError(value.trim() ? "That does not look like a website address. Try yourwebsite.com." : "Enter your website address, for example yourwebsite.com."); return; }
    setError(""); setBusy(true);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => router.push(`/free-seo-audit?url=${encodeURIComponent(url)}`), reduce ? 0 : 520);
  }

  return (
    <form action="/free-seo-audit" method="get" onSubmit={onSubmit} noValidate className={className}>
      <div className={cn("edge rounded-2xl", error && "[&::before]:!opacity-0")}>
        <div className={cn("glass relative flex flex-col gap-2 overflow-hidden rounded-2xl p-1.5 transition-shadow duration-500 sm:flex-row sm:items-center", "focus-within:shadow-[0_0_0_4px_hsl(var(--accent)/.14),0_18px_50px_-18px_hsl(var(--glow-1)/.6)]", error && "border-destructive/60")}>
          {busy && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-full bg-gradient-to-r from-transparent via-accent/25 to-transparent [animation:scan-x_.52s_var(--ease-out)_forwards]" />}
          <div className="flex min-w-0 flex-1 items-center gap-3 pl-3.5">
            <span aria-hidden className="relative grid h-5 w-5 shrink-0 place-items-center text-muted-foreground">
              <Globe className={cn("absolute h-5 w-5 transition-all duration-300", valid ? "scale-50 opacity-0" : "scale-100 opacity-100")} />
              <Check className={cn("absolute h-5 w-5 text-accent-2 transition-all duration-300", valid ? "scale-100 opacity-100" : "scale-50 opacity-0")} strokeWidth={2.6} />
            </span>
            <label htmlFor={id} className="sr-only">Your website address</label>
            <input id={id} name="url" type="text" inputMode="url" autoComplete="url" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              placeholder="yourwebsite.com" value={value} onChange={(e) => { setValue(e.target.value); if (error) setError(""); }}
              aria-invalid={!!error || undefined} aria-describedby={error ? errId : undefined}
              className="h-12 min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground/60 focus:outline-none" />
          </div>
          <button type="submit" disabled={busy} className="btn-glow group inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-semibold disabled:opacity-80">
            {busy ? "Preparing your request" : label}
            <ArrowRight aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </div>
      </div>
      <p id={errId} role="alert" className={cn("mt-2 min-h-5 pl-1 text-sm text-destructive", !error && "sr-only")}>{error}</p>
    </form>
  );
}
