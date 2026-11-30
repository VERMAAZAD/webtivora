"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Bot, BarChart3, Code2, FileText, Gauge, Link2, Search, Store } from "lucide-react";
import { cn } from "@/lib/utils";
import { spring } from "./presets";

const ICONS = [Search, FileText, Link2, Store, Bot, Code2, Gauge, BarChart3];
export type ServiceRow = { slug: string; title: string; short: string; intro: string; deliverables: string[] };

function Detail({ s, className }: { s: ServiceRow; className?: string }) {
  return (
    <div className={className}>
      <p className="text-muted-foreground">{s.intro}</p>
      <ul className="mt-5 flex flex-wrap gap-2">{s.deliverables.slice(0, 4).map((x) => <li key={x} className="rounded-full border border-border bg-background/50 px-3 py-1 text-xs">{x}</li>)}</ul>
      <Link href={`/services/${s.slug}`} className="group mt-6 inline-flex items-center gap-2 font-medium text-accent">Explore {s.title}<ArrowRight aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" /></Link>
    </div>
  );
}

/**
 * Master-detail index. Desktop: hover or focus a service and its detail appears on the right (a sliding highlight follows).
 * Mobile: a simple accordion. Same buttons, same data, no pinned scrolling and no horizontal swipe to discover content.
 */
export function ServicesIndex({ services }: { services: ServiceRow[] }) {
  const [i, setI] = useState(0);
  const cur = services[i] ?? services[0];
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)] lg:gap-16">
      <ul role="list" className="space-y-1">
        {services.map((s, idx) => {
          const Icon = ICONS[idx % ICONS.length], on = idx === i;
          return (
            <li key={s.slug} className="relative">
              {on && <motion.span layoutId="svc-hl" transition={spring.snappy} aria-hidden className="absolute inset-0 rounded-2xl border border-accent/30 bg-accent/[.07]" />}
              <button type="button" aria-expanded={on} aria-controls={`svc-m-${s.slug}`} onClick={() => setI(idx)} onFocus={() => setI(idx)}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setI(idx); }}
                className="relative flex w-full items-center gap-4 rounded-2xl px-4 py-4 text-left">
                <span aria-hidden className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl border transition-colors duration-300", on ? "border-accent/40 bg-accent/15 text-accent" : "border-border text-muted-foreground")}><Icon className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><span className={cn("block font-display text-xl font-medium tracking-tight transition-colors md:text-2xl", on ? "text-foreground" : "text-muted-foreground")}>{s.title}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{s.short}</span></span>
              </button>
              <div id={`svc-m-${s.slug}`} className={cn("relative grid transition-[grid-template-rows] duration-500 ease-out lg:hidden", on ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <div className="overflow-hidden"><Detail s={s} className="px-4 pb-5 pl-[4.75rem]" /></div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="hidden lg:block">
        <div className="panel sticky top-28 overflow-hidden rounded-3xl p-9">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full" style={{ background: "radial-gradient(closest-side, hsl(var(--glow-1) / .28), transparent)" }} />
          <div key={cur.slug} className="fade-up relative" style={{ "--d": "0s", animationDuration: ".5s" } as React.CSSProperties}>
            <h3 className="font-display text-4xl font-semibold leading-tight tracking-tight">{cur.title}</h3>
            <Detail s={cur} className="mt-5" />
          </div>
        </div>
      </div>
    </div>
  );
}
