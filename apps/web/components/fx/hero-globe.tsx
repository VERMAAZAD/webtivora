"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { Quality } from "./hero-scene";
const Scene = dynamic(() => import("./hero-scene"), { ssr: false });

/** Static wireframe globe. Server-rendered, so the hero looks finished before any script runs (and stays as the no-WebGL fallback). */
function GlobeFallback() {
  return (
    <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" fill="none" aria-hidden>
      <defs>
        <radialGradient id="gf-core" cx="42%" cy="38%" r="70%"><stop offset="0" stopColor="hsl(var(--glow-1))" stopOpacity=".35" /><stop offset=".6" stopColor="hsl(232 50% 6%)" stopOpacity=".92" /><stop offset="1" stopColor="hsl(232 50% 4%)" /></radialGradient>
        <radialGradient id="gf-halo" cx="50%" cy="50%" r="50%"><stop offset=".55" stopColor="hsl(var(--glow-1))" stopOpacity=".28" /><stop offset="1" stopColor="hsl(var(--glow-1))" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="200" cy="200" r="196" fill="url(#gf-halo)" />
      <circle cx="200" cy="200" r="126" fill="url(#gf-core)" stroke="hsl(var(--accent))" strokeOpacity=".5" />
      <g stroke="hsl(var(--accent))" strokeOpacity=".28">
        <ellipse cx="200" cy="200" rx="126" ry="44" /><ellipse cx="200" cy="200" rx="126" ry="88" />
        <ellipse cx="200" cy="200" rx="44" ry="126" /><ellipse cx="200" cy="200" rx="88" ry="126" /><path d="M74 200H326M200 74V326" />
      </g>
      <ellipse cx="200" cy="200" rx="172" ry="62" transform="rotate(-22 200 200)" stroke="hsl(var(--accent))" strokeOpacity=".4" />
      <circle cx="262" cy="150" r="3.2" fill="hsl(var(--accent-2))" /><circle cx="150" cy="246" r="2.4" fill="hsl(var(--accent))" /><circle cx="236" cy="262" r="2.4" fill="hsl(var(--accent-2))" />
    </svg>
  );
}

/** The globe. Loads after first paint (idle), adapts quality to the device, and stops rendering off-screen. */
export function HeroGlobe({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [visible, setVisible] = useState(true), [ready, setReady] = useState(false), [still, setStill] = useState(false);

  useEffect(() => {
    const el = ref.current!;
    setStill(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);

    // WebGL probe, released immediately so it does not count against the browser's context limit.
    const probe = document.createElement("canvas");
    const ctx = (probe.getContext("webgl2") || probe.getContext("webgl")) as WebGLRenderingContext | null;
    ctx?.getExtension("WEBGL_lose_context")?.loseContext();
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    if (!ctx || nav.connection?.saveData) return () => io.disconnect();

    const small = matchMedia("(max-width: 767px)").matches || matchMedia("(pointer: coarse)").matches;
    const weak = (nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2;
    const q: Quality = small || weak ? "low" : "high";
    // Wait until the browser is idle so the 3D chunk never competes with LCP.
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (n: number) => void };
    const id = w.requestIdleCallback ? w.requestIdleCallback(() => setQuality(q), { timeout: 1500 }) : window.setTimeout(() => setQuality(q), 400);
    return () => { io.disconnect(); w.cancelIdleCallback ? w.cancelIdleCallback(id) : clearTimeout(id); };
  }, []);

  return (
    <div ref={ref} aria-hidden className={`absolute inset-0 ${className}`}>
      <div className={`transition-opacity duration-1000 ${ready ? "opacity-0" : "opacity-100"}`}><GlobeFallback /></div>
      {quality && (
        <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}>
          <Scene quality={quality} frameloop={still ? "demand" : visible ? "always" : "never"} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}
