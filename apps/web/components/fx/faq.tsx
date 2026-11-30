"use client";
import { useState } from "react";

/** Animated accordion. Answers stay in the DOM (good for SEO and screen readers); only visibility is toggled. */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-border border-y border-border">
      {items.map((f, i) => {
        const o = open === i;
        return (
          <div key={f.q}>
            <h3 style={{ fontFamily: "inherit" }}>
              <button type="button" aria-expanded={o} aria-controls={`faq-${i}`} onClick={() => setOpen(o ? null : i)} className="group flex w-full items-center justify-between gap-4 rounded-lg py-5 text-left text-lg font-medium md:text-xl">
                <span className="transition-colors group-hover:text-accent">{f.q}</span>
                <span aria-hidden className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border text-xl text-accent transition-all duration-500 ease-out group-hover:border-accent/60 ${o ? "rotate-45 border-accent bg-accent/10" : ""}`}>+</span>
              </button>
            </h3>
            <div id={`faq-${i}`} role="region" className={`grid transition-[grid-template-rows] duration-500 ease-out ${o ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <div className={`overflow-hidden transition-[visibility] duration-500 ${o ? "" : "invisible"}`}><p className="max-w-prose pb-5 text-muted-foreground">{f.a}</p></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
