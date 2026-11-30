"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, ChevronRight, Loader2, Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tip } from "@/components/ui/tip";
import { spring } from "./presets";
import { DEMO_DOMAIN, ISSUES, SCAN_LOG, SCORES, SEV_CLASS, SEV_DOT, SEV_LABEL, VITALS, type Severity } from "./audit-demo-data";

type Phase = "idle" | "scanning" | "done";
const DURATION = 5200;
const prefersReduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const d = (s: number) => ({ "--d": `${s}s` }) as React.CSSProperties;

function useCountUp(to: number, on: boolean, ms = 1100) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!on) { setV(0); return; }
    if (prefersReduced()) { setV(to); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / ms); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, on, ms]);
  return v;
}

const band = (v: number) => (v >= 75 ? { t: "Good", c: "text-accent-2", s: "hsl(var(--accent-2))" } : v >= 50 ? { t: "Needs work", c: "text-warning", s: "hsl(var(--warning))" } : { t: "Poor", c: "text-destructive", s: "hsl(var(--destructive))" });

function Ring({ label, value, on, delay }: { label: string; value: number; on: boolean; delay: number }) {
  const shown = useCountUp(value, on), b = band(value), C = 2 * Math.PI * 34;
  return (
    <div role="img" aria-label={on ? `${label}: ${value} out of 100, ${b.t}. Demo data.` : `${label}: not measured yet`} className="flex items-center gap-3">
      <svg viewBox="0 0 80 80" className="h-[4.5rem] w-[4.5rem] shrink-0 -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r="34" fill="none" stroke="hsl(var(--border))" strokeWidth="6" />
        <circle cx="40" cy="40" r="34" fill="none" stroke={b.s} strokeWidth="6" strokeLinecap="round" strokeDasharray={C}
          style={{ strokeDashoffset: on ? C * (1 - value / 100) : C, transition: `stroke-dashoffset 1.3s var(--ease-out) ${delay}s` }} />
        <text x="40" y="40" transform="rotate(90 40 40)" textAnchor="middle" dominantBaseline="central" className="fill-foreground text-[22px] font-semibold" style={{ fontFamily: "var(--font-display)" }}>{on ? shown : "–"}</text>
      </svg>
      <div className="min-w-0"><p className="text-sm font-medium leading-tight">{label}</p><p className={cn("mt-0.5 text-xs", on ? b.c : "text-muted-foreground")}>{on ? b.t : "Waiting"}</p></div>
    </div>
  );
}

function Vital({ v, on, delay }: { v: (typeof VITALS)[number]; on: boolean; delay: number }) {
  const pct = (n: number) => `${Math.min(100, (n / v.max) * 100)}%`;
  const status = v.value <= v.good ? { t: "Good", c: "text-accent-2" } : v.value <= v.poor ? { t: "Needs improvement", c: "text-warning" } : { t: "Poor", c: "text-destructive" };
  return (
    <li className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1.5">
      <Tip label={`${v.name}. ${v.hint}`} className="text-sm font-medium">{v.key}</Tip>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-mono">{on ? `${v.value}${v.unit ? " " + v.unit : ""}` : "–"}</span>
        <span className={cn("text-xs", on ? status.c : "text-muted-foreground")}>{on ? status.t : "Waiting"}</span>
      </div>
      <span />
      <div className="relative h-1.5 rounded-full" aria-hidden style={{ background: `linear-gradient(90deg, hsl(var(--accent-2)/.55) ${pct(v.good)}, hsl(var(--warning)/.55) ${pct(v.good)} ${pct(v.poor)}, hsl(var(--destructive)/.55) ${pct(v.poor)})` }}>
        <span className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow transition-[left,opacity] duration-1000 ease-out"
          style={{ left: on ? pct(v.value) : "0%", opacity: on ? 1 : 0, transitionDelay: `${delay}s` }} />
      </div>
    </li>
  );
}

/** A tiny site map. A scan line sweeps down it; nodes light up as it passes, and once finished the problem pages are marked. */
const NODES: { x: number; y: number; p: number; sev?: Severity }[] = [
  { x: 120, y: 14, p: -1 }, { x: 40, y: 52, p: 0 }, { x: 120, y: 52, p: 0 }, { x: 200, y: 52, p: 0 },
  { x: 16, y: 98, p: 1 }, { x: 64, y: 98, p: 1, sev: "high" }, { x: 104, y: 98, p: 2 }, { x: 140, y: 98, p: 2, sev: "medium" }, { x: 184, y: 98, p: 3 }, { x: 224, y: 98, p: 3, sev: "low" },
  { x: 40, y: 140, p: 5, sev: "medium" }, { x: 96, y: 140, p: 6 }, { x: 152, y: 140, p: 8 }, { x: 208, y: 140, p: 9, sev: "high" },
];
function ScanMap({ phase, p }: { phase: Phase; p: number }) {
  const y = (p / 100) * 150;
  return (
    <svg viewBox="0 0 240 154" className="h-auto w-full" role="img" aria-label={phase === "done" ? "Site map with problem pages marked by severity. Demo data." : "Site map being scanned. Demo data."}>
      {NODES.filter((n) => n.p >= 0).map((n, i) => <line key={i} x1={NODES[n.p].x} y1={NODES[n.p].y} x2={n.x} y2={n.y} stroke="hsl(var(--border))" strokeWidth="1.2" />)}
      {NODES.map((n, i) => {
        const lit = phase === "done" || (phase === "scanning" && n.y <= y);
        const fill = phase === "done" && n.sev ? `hsl(var(--${n.sev === "high" ? "destructive" : n.sev === "medium" ? "warning" : "accent-3"}))` : lit ? "hsl(var(--accent-2))" : "hsl(var(--muted-foreground) / .35)";
        return <circle key={i} cx={n.x} cy={n.y} r={phase === "done" && n.sev ? 5.5 : lit ? 4.5 : 3.5} style={{ fill, transition: "fill .35s, r .35s" }} />;
      })}
      {phase === "scanning" && <g><rect x="0" y={y - 8} width="240" height="16" fill="url(#scanfade)" /><line x1="0" x2="240" y1={y} y2={y} stroke="hsl(var(--accent-2))" strokeWidth="1.2" strokeOpacity=".9" /></g>}
      <defs><linearGradient id="scanfade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="hsl(var(--accent-2))" stopOpacity="0" /><stop offset="1" stopColor="hsl(var(--accent-2))" stopOpacity=".28" /></linearGradient></defs>
    </svg>
  );
}

export function AuditConsole() {
  const root = useRef<HTMLDivElement>(null), started = useRef(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [p, setP] = useState(0);
  const [tab, setTab] = useState<"all" | Severity>("all");
  const [sel, setSel] = useState(ISSUES[0].id);
  const [announce, setAnnounce] = useState("");

  const run = useCallback(() => {
    started.current = true; setTab("all"); setSel(ISSUES[0].id);
    if (prefersReduced()) { setP(100); setPhase("done"); setAnnounce(`Demo audit complete: ${ISSUES.length} sample findings.`); return; }
    setP(0); setPhase("scanning"); setAnnounce("Demo audit started.");
  }, []);

  useEffect(() => {
    if (phase !== "scanning") return;
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / DURATION); setP(Math.round(k * 100));
      if (k < 1) raf = requestAnimationFrame(tick); else { setPhase("done"); setAnnounce(`Demo audit complete: ${ISSUES.length} sample findings.`); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  // Plays once, the first time the console is mostly on screen. Replay is always one click away.
  useEffect(() => {
    const el = root.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started.current) { run(); io.disconnect(); } }, { rootMargin: "-30% 0px -30% 0px" });
    io.observe(el); return () => io.disconnect();
  }, [run]);

  const at = (n: number) => phase === "done" || (phase === "scanning" && p >= n);
  const showScores = at(38), showVitals = at(62), showIssues = at(84);
  const log = phase === "done" ? `Audit complete: ${ISSUES.length} findings` : phase === "scanning" ? SCAN_LOG[Math.min(SCAN_LOG.length - 1, Math.floor((p / 100) * SCAN_LOG.length))] : "Ready to scan the sample site";

  const counts = useMemo(() => ({ all: ISSUES.length, high: ISSUES.filter((i) => i.sev === "high").length, medium: ISSUES.filter((i) => i.sev === "medium").length, low: ISSUES.filter((i) => i.sev === "low").length }), []);
  const list = tab === "all" ? ISSUES : ISSUES.filter((i) => i.sev === tab);
  const issue = list.find((i) => i.id === sel) ?? list[0];
  const tabs: ("all" | Severity)[] = ["all", "high", "medium", "low"];
  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!k) return;
    e.preventDefault(); const next = tabs[(i + k + tabs.length) % tabs.length]; setTab(next);
    document.getElementById(`sev-tab-${next}`)?.focus();
  };

  return (
    <div ref={root} className="glass overflow-hidden rounded-3xl shadow-[0_40px_120px_-40px_hsl(var(--glow-1)/.55)]" aria-busy={phase === "scanning"}>
      <p role="status" className="sr-only">{announce}</p>

      {/* Title bar */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border px-4 py-3 sm:px-6">
        <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto sm:flex-1">
          <span className="min-w-0 truncate rounded-full border border-border bg-background/60 px-3.5 py-1.5 font-mono text-[13px] text-muted-foreground" title="A reserved example domain that cannot resolve">{DEMO_DOMAIN}</span>
          <span className="shrink-0 rounded-full bg-warning/15 px-2.5 py-1 text-xs font-medium text-warning">Demo data</span>
        </div>
        <button type="button" onClick={run} disabled={phase === "scanning"} className="btn-glow inline-flex h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold disabled:opacity-70 sm:h-10 sm:w-auto">
          {phase === "scanning" ? <><Loader2 aria-hidden className="h-4 w-4 animate-spin motion-reduce:animate-none" />Scanning</> : phase === "done" ? <><RotateCcw aria-hidden className="h-4 w-4" />Replay demo</> : <><Play aria-hidden className="h-4 w-4" />Run demo audit</>}
        </button>
      </div>
      <div className="h-[3px] bg-border/60" aria-hidden><div className="h-full origin-left bg-gradient-to-r from-accent via-accent-2 to-accent-3 transition-transform duration-150 ease-linear" style={{ transform: `scaleX(${phase === "idle" ? 0 : p / 100})` }} /></div>

      <div className="grid lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]">
        {/* Left: scan + measurements */}
        <div className="space-y-7 border-b border-border p-5 sm:p-7 lg:border-b-0 lg:border-r">
          <div>
            <ScanMap phase={phase} p={p} />
            <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground" aria-hidden>
              {phase === "scanning" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-2 motion-reduce:animate-none" />}{log}
            </p>
          </div>
          <div>
            <h3 className="mb-4 text-base font-semibold">Scores</h3>
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">{SCORES.map((s, i) => <Ring key={s.key} label={s.label} value={s.value} on={showScores} delay={i * 0.12} />)}</div>
          </div>
          <div>
            <h3 className="mb-4 text-base font-semibold">Core Web Vitals <span className="text-xs font-normal text-muted-foreground">(mobile, sample)</span></h3>
            <ul className="space-y-5">{VITALS.map((v, i) => <Vital key={v.key} v={v} on={showVitals} delay={i * 0.15} />)}</ul>
          </div>
        </div>

        {/* Right: findings */}
        <div className="flex min-h-[34rem] flex-col p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold">Findings</h3>
            <div role="tablist" aria-label="Filter findings by severity" className="relative flex rounded-full border border-border bg-background/50 p-1 text-sm">
              {tabs.map((t, i) => (
                <button key={t} id={`sev-tab-${t}`} role="tab" type="button" aria-selected={tab === t} tabIndex={tab === t ? 0 : -1} disabled={!showIssues}
                  onClick={() => setTab(t)} onKeyDown={(e) => onTabKey(e, i)}
                  className={cn("relative rounded-full px-3 py-1 font-medium transition-colors disabled:opacity-50", tab === t ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {tab === t && <motion.span layoutId="sev-pill" transition={spring.snappy} className="absolute inset-0 rounded-full bg-foreground/10" />}
                  <span className="relative">{t === "all" ? "All" : SEV_LABEL[t]}{showIssues && <span className="ml-1 text-xs text-muted-foreground">{counts[t]}</span>}</span>
                </button>
              ))}
            </div>
          </div>

          {!showIssues ? (
            <div className="mt-5 space-y-3" aria-hidden>
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="shimmer h-[3.25rem] rounded-xl bg-muted/70" style={{ opacity: 1 - i * 0.14 }} />)}
              <p className="pt-2 text-center text-sm text-muted-foreground">{phase === "idle" ? "Run the demo to see how findings are grouped and explained." : "Findings appear as the scan completes…"}</p>
            </div>
          ) : (
            <div className="mt-5 grid flex-1 gap-4 xl:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)]">
              <ul role="list" aria-label="Findings" className="space-y-1.5 self-start">
                {list.map((it, i) => (
                  <li key={it.id} className="fade-up" style={d(i * 0.05)}>
                    <button type="button" aria-current={issue?.id === it.id ? "true" : undefined} onClick={() => setSel(it.id)}
                      className={cn("group flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors", issue?.id === it.id ? "border-accent/50 bg-accent/10" : "border-transparent hover:border-border hover:bg-muted/60")}>
                      <span aria-hidden className={cn("h-2 w-2 shrink-0 rounded-full", SEV_DOT[it.sev])} />
                      <span className="min-w-0 flex-1"><span className="line-clamp-2 block text-sm font-medium leading-snug">{it.title}</span><span className="block text-xs text-muted-foreground"><span className="sr-only">{SEV_LABEL[it.sev]} severity. </span>{it.category}</span></span>
                      <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </li>
                ))}
              </ul>

              {issue && (
                <section key={issue.id} aria-label="Recommendation" className="fade-up rounded-2xl border border-border bg-background/50 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2"><span className={cn("rounded px-2 py-0.5 text-xs font-semibold", SEV_CLASS[issue.sev])}>{SEV_LABEL[issue.sev]}</span><span className="text-xs text-muted-foreground">{issue.category}</span></div>
                  <h4 className="mt-2 text-lg font-semibold leading-snug">{issue.title}</h4>
                  <p className="mt-2 text-sm text-muted-foreground">{issue.why}</p>
                  <p className="mt-4 text-xs font-medium text-muted-foreground">Evidence</p>
                  <pre className="mt-1 overflow-x-auto whitespace-pre-wrap rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs leading-relaxed">{issue.evidence}</pre>
                  <p className="mt-4 text-xs font-medium text-muted-foreground">Affected URLs</p>
                  <ul className="mt-1 space-y-0.5 font-mono text-xs">{issue.urls.map((u) => <li key={u} className="break-all">{u}</li>)}</ul>
                  <p className="mt-4 text-xs font-medium text-muted-foreground">Recommended fix</p>
                  <p className="mt-1 text-sm">{issue.fix}</p>
                  <div className="mt-4 flex gap-2 text-xs"><span className="rounded-full border border-border px-2.5 py-1">Effort: {issue.effort}</span><span className="rounded-full border border-border px-2.5 py-1">Impact: {issue.impact}</span></div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background/40 px-5 py-4 text-sm sm:px-7">
        <p className="max-w-xl text-muted-foreground">This console shows sample data for a made-up site. Nothing is being crawled. Real audits are reviewed by a specialist.</p>
        <Link href="/free-seo-audit" className="group inline-flex items-center gap-2 font-medium text-accent">Request an audit of your site <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
      </div>
    </div>
  );
}
