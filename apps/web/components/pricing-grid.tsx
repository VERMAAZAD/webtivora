"use client";
import Link from "next/link";
import { useState } from "react";
import { CURRENCIES } from "@webtivora/shared";
import type { PublicPlan } from "@/lib/cms";
import { Ticks } from "@/components/layout-bits";

const PERIOD = { month: "/month", year: "/year", one_off: " one-off" } as const;
const fmt = (minor: number, cur: string) => new Intl.NumberFormat("en", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(minor / 100);

// Prices are entered per currency in the CMS. They are never converted: a plan with no price in the chosen currency shows "Custom quote".
export function PricingGrid({ plans, defaultCurrency }: { plans: PublicPlan[]; defaultCurrency: string }) {
  const offered = CURRENCIES.filter((c) => plans.some((p) => p.prices?.[c] != null));
  const [cur, setCur] = useState<string>(offered.includes(defaultCurrency as never) ? defaultCurrency : offered[0] ?? defaultCurrency);
  return (
    <div>
      {offered.length > 1 && <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label="Currency">{offered.map((c) => <button key={c} aria-pressed={c === cur} onClick={() => setCur(c)} className={`rounded-md border px-3 py-1.5 text-sm ${c === cur ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`}>{c}</button>)}<span className="text-xs text-muted-foreground">Prices are set per currency and are not converted.</span></div>}
      <ul className="grid gap-6 md:grid-cols-3">
        {plans.map((p) => { const price = p.prices?.[cur as keyof typeof p.prices]; return (
          <li key={p._id ?? p.name} className={`panel flex flex-col rounded-3xl p-7 transition-transform duration-500 ease-out hover:-translate-y-1 ${p.featured ? "!border-accent/60 shadow-[0_24px_70px_-30px_hsl(var(--glow-1)/.7)]" : ""}`}>
            {p.featured && <span className="mb-3 self-start rounded-full bg-accent/15 px-3 py-1 text-xs font-medium text-accent">Most popular</span>}
            <h2 className="font-display text-2xl font-semibold">{p.name}</h2>{p.summary && <p className="mt-1 text-muted-foreground">{p.summary}</p>}
            <p className="mt-4 text-2xl font-semibold">{price != null ? <>{fmt(price, cur)}<span className="text-base font-normal text-muted-foreground">{PERIOD[p.period]}</span></> : "Custom quote"}</p>
            <div className="my-6 flex-1"><Ticks items={p.features} /></div>
            <Link href={p.ctaHref ?? "/contact"} className={`inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition-all active:scale-[.97] ${p.featured ? "btn-glow" : "border border-border hover:border-accent/60 hover:bg-muted"}`}>{p.ctaLabel ?? "Request a quote"}</Link>
          </li>); })}
      </ul>
    </div>
  );
}
