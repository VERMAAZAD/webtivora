"use client";
import { useRef, useState } from "react";
import { BarChart3, Code2, FileText, Link2, Server, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Stage } from "@/content/founder";

const ICONS: Record<string, typeof Code2> = { build: Code2, deploy: Server, technical: Wrench, onpage: FileText, offpage: Link2, measure: BarChart3 };

/**
 * Skills placed on the lifecycle of a website instead of a flat tag list.
 * A lit path runs from the first stage to the selected one. Tabs support arrow keys, Home and End.
 */
export function SkillsLifecycle({ stages }: { stages: Stage[] }) {
  const [i, setI] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const cur = stages[i];
  const onKey = (e: React.KeyboardEvent, idx: number) => {
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? (idx + 1) % stages.length : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (idx - 1 + stages.length) % stages.length : e.key === "Home" ? 0 : e.key === "End" ? stages.length - 1 : null;
    if (next === null) return; e.preventDefault(); setI(next); refs.current[next]?.focus();
  };
  const pct = (i / (stages.length - 1)) * 100;
  return (
    <div>
      <div className="relative">
        {/* The path: grey rail, with a lit segment up to the selected stage (desktop; on mobile the nodes wrap in a grid). */}
        <div aria-hidden className="absolute left-[8.33%] right-[8.33%] top-7 hidden h-px bg-border md:block">
          <div className="h-full origin-left bg-gradient-to-r from-accent via-accent-2 to-accent-3 shadow-[0_0_12px_hsl(var(--accent))] transition-transform duration-700 ease-out" style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <div role="tablist" aria-label="Stages of a website's life" className="relative grid grid-cols-3 gap-y-6 md:grid-cols-6">
          {stages.map((s, idx) => {
            const Icon = ICONS[s.key] ?? Code2, on = idx === i, passed = idx < i;
            return (
              <button key={s.key} ref={(el) => { refs.current[idx] = el; }} role="tab" type="button" id={`stage-${s.key}`} aria-selected={on} aria-controls="stage-panel" tabIndex={on ? 0 : -1}
                onClick={() => setI(idx)} onKeyDown={(e) => onKey(e, idx)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setI(idx); }}
                className="group flex flex-col items-center gap-3 rounded-2xl px-1 py-1 text-center">
                <span className={cn("grid h-14 w-14 place-items-center rounded-full border bg-background transition-all duration-500 ease-out",
                  on ? "scale-110 border-accent bg-accent text-accent-foreground shadow-[0_0_30px_hsl(var(--accent)/.55)]" : passed ? "border-accent/50 text-accent" : "border-border text-muted-foreground group-hover:border-accent/40")}><Icon aria-hidden className="h-5 w-5" /></span>
                <span className={cn("text-sm font-medium transition-colors", on ? "text-foreground" : "text-muted-foreground")}>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div id="stage-panel" role="tabpanel" aria-labelledby={`stage-${cur.key}`} className="panel mt-10 rounded-3xl p-7 md:p-10">
        <div key={cur.key} className="fade-up grid gap-8 md:grid-cols-[1fr_1.1fr] md:gap-12" style={{ animationDuration: ".5s" } as React.CSSProperties}>
          <div><h3 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">{cur.label}</h3><p className="mt-3 text-lg text-muted-foreground">{cur.blurb}</p></div>
          <ul className="flex flex-wrap content-start gap-2">{cur.skills.map((k) => <li key={k} className="rounded-full border border-border bg-background/50 px-3.5 py-1.5 text-sm">{k}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}
