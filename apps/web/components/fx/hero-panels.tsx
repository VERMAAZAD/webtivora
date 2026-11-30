"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { motion, useSpring, useTransform, type MotionValue } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { spring } from "./presets";
import { HeroGlobe } from "./hero-globe";

/** Normalised pointer position (-1..1) as springs: weighty, never twitchy. Mouse only. */
function usePointerSprings(active: React.RefObject<HTMLElement | null>) {
  const px = useSpring(0, spring.float), py = useSpring(0, spring.float);
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let on = true;
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; }); if (active.current) io.observe(active.current);
    const move = (e: PointerEvent) => { if (!on) return; px.set((e.clientX / innerWidth - 0.5) * 2); py.set((e.clientY / innerHeight - 0.5) * 2); };
    addEventListener("pointermove", move, { passive: true });
    return () => { removeEventListener("pointermove", move); io.disconnect(); };
  }, [active, px, py]);
  return { px, py };
}

/** A panel that sits at its own depth: deeper = moves further with the pointer. Floats gently on its own too. */
function Float({ px, py, depth, className, delay = 0, children }: { px: MotionValue<number>; py: MotionValue<number>; depth: number; className: string; delay?: number; children: ReactNode }) {
  const x = useTransform(px, (v) => v * depth), y = useTransform(py, (v) => v * depth * 0.7);
  return (
    <motion.div style={{ x, y }} className={cn("absolute", className)}>
      <div className="fade-up" style={{ "--d": `${delay}s` } as React.CSSProperties}>
        <div className="animate-[float_7s_ease-in-out_infinite_alternate] motion-reduce:animate-none" style={{ animationDelay: `${-delay * 2}s` }}>{children}</div>
      </div>
    </motion.div>
  );
}

const panel = "glass rounded-2xl p-3.5 shadow-[0_24px_60px_-20px_hsl(var(--glow-1)/.45)]";

function CrawlPanel() {
  const rows = ["robots.txt reachable", "Sitemap found", "Canonicals consistent", "Structured data valid"];
  return (
    <div className={cn(panel, "w-[13.5rem] text-xs")}>
      <div className="mb-2.5 flex items-center gap-2 font-medium"><span className="relative grid h-2 w-2 place-items-center"><span className="absolute h-2 w-2 animate-ping rounded-full bg-accent-2/60 motion-reduce:hidden" /><span className="h-1.5 w-1.5 rounded-full bg-accent-2" /></span>Crawl check</div>
      <ul className="space-y-1.5">
        {rows.map((r, i) => (
          <li key={r} className="fade-in flex items-center gap-2 text-muted-foreground" style={{ "--d": `${1.5 + i * 0.35}s` } as React.CSSProperties}>
            <span className="grid h-4 w-4 place-items-center rounded-full bg-accent-2/15 text-accent-2"><Check aria-hidden className="h-2.5 w-2.5" strokeWidth={3} /></span>{r}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AnswerPanel() {
  return (
    <div className={cn(panel, "w-[14.5rem]")}>
      <p className="mb-2 text-xs font-medium">AI search answer</p>
      <div className="space-y-1.5" aria-hidden><div className="h-1.5 w-full rounded-full bg-foreground/10" /><div className="h-1.5 w-11/12 rounded-full bg-foreground/10" /><div className="h-1.5 w-2/3 rounded-full bg-foreground/10" /></div>
      <div className="fade-in mt-3 inline-flex items-center gap-1.5 rounded-full border border-accent-2/50 bg-accent-2/10 px-2.5 py-1 text-[11px] font-medium text-accent-2 shadow-[0_0_24px_hsl(var(--accent-2)/.25)]" style={{ "--d": "2.2s" } as React.CSSProperties}>
        <Check aria-hidden className="h-3 w-3" strokeWidth={3} />yourwebsite.com · cited
      </div>
    </div>
  );
}

function VisibilityPanel() {
  return (
    <div className={cn(panel, "w-[12.5rem]")}>
      <p className="text-xs font-medium">Search visibility</p>
      <svg viewBox="0 0 160 56" className="mt-2 h-14 w-full overflow-visible" fill="none">
        <defs><linearGradient id="vis" x1="0" x2="1"><stop offset="0" stopColor="hsl(var(--accent))" /><stop offset="1" stopColor="hsl(var(--accent-2))" /></linearGradient></defs>
        <path d="M2 50H158" stroke="hsl(var(--border))" />
        <path pathLength={1} d="M2 46 C28 44 36 36 56 38 S92 22 112 18 S140 8 158 6" stroke="url(#vis)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1" strokeDashoffset="1" style={{ animation: "draw 2.2s var(--ease-out) 1.6s forwards" }} />
        <circle cx="158" cy="6" r="3.5" fill="hsl(var(--accent-2))" className="fade-in" style={{ "--d": "3.6s" } as React.CSSProperties} />
      </svg>
    </div>
  );
}

/** Globe + three floating panels. Everything here is decorative and flagged as an illustration. */
export function HeroStage({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { px, py } = usePointerSprings(ref);
  return (
    <div ref={ref} aria-hidden className={cn("relative", className)}>
      <div className="fade-in absolute inset-0" style={{ "--d": "0.1s" } as React.CSSProperties}><HeroGlobe /></div>
      <Float px={px} py={py} depth={16} delay={0.9} className="-left-1 top-[14%] origin-top-left scale-[.82] sm:left-[-4%] sm:scale-100"><CrawlPanel /></Float>
      <Float px={px} py={py} depth={-22} delay={1.1} className="-right-2 top-[38%] hidden sm:block lg:-right-6"><AnswerPanel /></Float>
      <Float px={px} py={py} depth={10} delay={1.3} className="bottom-[7%] left-[6%] hidden sm:block"><VisibilityPanel /></Float>
      <p className="absolute bottom-0 right-1 text-[11px] text-muted-foreground/80">Illustration, not live data</p>
    </div>
  );
}
