"use client";
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { gsap, reduced } from "./gsap";
import { gsapEase } from "./presets";

type Step = { title: string; body: string };
const layer = "absolute inset-0 flex flex-col justify-center p-7 transition-[opacity,transform] duration-700 ease-out group-data-[on=false]:pointer-events-none group-data-[on=false]:translate-y-4 group-data-[on=false]:opacity-0 group-data-[on=true]:translate-y-0 group-data-[on=true]:opacity-100";
const item = "transition-[opacity,transform] duration-700 ease-out group-data-[on=false]:translate-y-2 group-data-[on=false]:opacity-0";
const sev = [["High", "w-[34%]", "bg-destructive"], ["Medium", "w-[58%]", "bg-warning"], ["Low", "w-[82%]", "bg-accent-3"]] as const;

function Visuals({ active }: { active: number }) {
  const on = (i: number) => (active === i ? "true" : "false");
  return (
    <div aria-hidden className="panel relative aspect-[5/4] overflow-hidden rounded-3xl">
      <div className="dotgrid absolute inset-0 opacity-50" />
      {/* 1 Discover: what we read before proposing anything */}
      <div data-on={on(0)} className={cn("group", layer)}>
        <svg viewBox="0 0 300 200" className="h-full w-full" fill="none">
          {[34, 66, 98].map((r, i) => <circle key={r} cx="150" cy="100" r={r} stroke="hsl(var(--accent))" strokeOpacity={0.35 - i * 0.08} strokeDasharray={i === 1 ? "3 5" : undefined} />)}
          {[[150, 34, "Goals"], [236, 100, "Market"], [150, 166, "Site"], [64, 100, "Search presence"]].map(([x, y, t], i) => (
            <g key={t as string} className={item} style={{ transitionDelay: `${i * 120}ms` }}><circle cx={x as number} cy={y as number} r="4.5" fill="hsl(var(--accent-2))" /><text x={x as number} y={(y as number) + (i === 2 ? 20 : -11)} textAnchor="middle" className="fill-foreground text-[11px]">{t}</text></g>
          ))}
          <circle cx="150" cy="100" r="8" fill="hsl(var(--accent))" />
        </svg>
      </div>
      {/* 2 Audit and plan: prioritised by severity */}
      <div data-on={on(1)} className={cn("group", layer, "gap-5")}>
        {sev.map(([l, w, c], i) => (
          <div key={l} className={item} style={{ transitionDelay: `${i * 140}ms` }}>
            <div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{l} severity</span><span className="text-muted-foreground">fix first →</span></div>
            <div className="h-2.5 rounded-full bg-border/70"><div className={cn("h-full origin-left rounded-full transition-transform duration-1000 ease-out group-data-[on=false]:scale-x-0", w, c)} style={{ transitionDelay: `${300 + i * 160}ms` }} /></div>
          </div>
        ))}
      </div>
      {/* 3 Implement: a precise change */}
      <div data-on={on(2)} className={cn("group", layer)}>
        <div className={cn("rounded-xl border border-border bg-background/70 font-mono text-[13px] leading-7", item)}>
          <p className="border-b border-border px-4 py-2 text-xs text-muted-foreground">robots.txt</p>
          <p className="bg-destructive/10 px-4 text-destructive">- Disallow: /products/</p>
          <p className="bg-accent-2/10 px-4 text-accent-2">+ Allow: /products/</p>
          <p className="px-4 pb-1 text-muted-foreground">  Disallow: /checkout/</p>
        </div>
        <p className={cn("mt-4 text-sm text-muted-foreground", item)} style={{ transitionDelay: "200ms" }}>Made by us, or handed to your developers as a ticket like this one.</p>
      </div>
      {/* 4 Verify and report */}
      <div data-on={on(3)} className={cn("group", layer, "gap-3.5")}>
        {["Fix deployed", "Page recrawled", "Result checked", "Plain-language report sent"].map((t, i) => (
          <div key={t} className={cn("flex items-center gap-3", item)} style={{ transitionDelay: `${i * 150}ms` }}>
            <span className="grid h-7 w-7 place-items-center rounded-full bg-accent-2/15 text-accent-2"><Check className="h-4 w-4" strokeWidth={3} /></span><span className="font-medium">{t}</span>
          </div>
        ))}
      </div>
      <p className="absolute bottom-3 right-4 text-[11px] text-muted-foreground/80">Illustration of the workflow, not client data</p>
    </div>
  );
}

/** Scroll-storytelling: the left panel is sticky and changes as each step reaches the middle of the screen. No pinning, so scroll stays native. */
export function ProcessStory({ steps }: { steps: Step[] }) {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null), fill = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ol = list.current; if (!ol) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); }), { rootMargin: "-42% 0px -42% 0px" });
    ol.querySelectorAll("li").forEach((li) => io.observe(li));
    let ctx: gsap.Context | undefined;
    if (reduced()) { if (fill.current) fill.current.style.transform = "none"; } else ctx = gsap.context(() => { gsap.fromTo(fill.current, { scaleY: 0 }, { scaleY: 1, ease: gsapEase.scrub, transformOrigin: "top", scrollTrigger: { trigger: ol, start: "top 60%", end: "bottom 60%", scrub: 0.4 } }); }, ol);
    return () => { io.disconnect(); ctx?.revert(); };
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:gap-20">
      <div className="hidden lg:block"><div className="sticky top-28"><Visuals active={active} /></div></div>
      <ol ref={list} className="relative pl-12 md:pl-14">
        <div aria-hidden className="absolute bottom-6 left-[15px] top-6 w-px bg-border md:left-[19px]" />
        <div ref={fill} aria-hidden className="absolute bottom-6 left-[15px] top-6 w-px origin-top scale-y-0 bg-gradient-to-b from-accent via-accent-2 to-accent-3 shadow-[0_0_12px_hsl(var(--accent))] md:left-[19px]" />
        {steps.map((s, i) => (
          <li key={s.title} data-i={i} aria-current={active === i ? "step" : undefined} className="relative py-10 lg:flex lg:min-h-[58vh] lg:flex-col lg:justify-center">
            <span aria-hidden className={cn("absolute -left-12 top-10 grid h-8 w-8 place-items-center rounded-full border text-xs font-semibold transition-all duration-500 md:-left-14 md:h-10 md:w-10 md:text-sm lg:top-1/2 lg:-translate-y-1/2",
              active === i ? "scale-110 border-accent bg-accent text-accent-foreground shadow-[0_0_24px_hsl(var(--accent)/.6)]" : "border-border bg-background text-muted-foreground")}>{i + 1}</span>
            <h3 className={cn("font-display text-3xl font-semibold tracking-tight transition-opacity duration-500 md:text-4xl", active === i ? "opacity-100" : "opacity-55")}>{s.title}</h3>
            <p className={cn("mt-3 max-w-lg text-lg text-muted-foreground transition-opacity duration-500", active === i ? "opacity-100" : "opacity-55")}>{s.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
