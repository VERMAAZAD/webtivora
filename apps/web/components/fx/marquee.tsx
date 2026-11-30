"use client";
import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, reduced } from "./gsap";

/** Infinite marquee that speeds up (and reverses) with scroll velocity. Only does work while it is on screen. */
export function Marquee({ items }: { items: string[] }) {
  const wrap = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.current, box = wrap.current; if (!el || !box || reduced()) return;
    let rate = 1, dir = 1, anim: Animation | undefined, on = false;
    const st = ScrollTrigger.create({ onUpdate: (s) => { dir = s.direction; rate = dir * Math.min(8, 1 + Math.abs(s.getVelocity()) / 220); } });
    const tick = () => { anim ??= el.getAnimations()[0]; rate += (dir - rate) * 0.06; anim?.updatePlaybackRate(rate || 0.001); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { gsap.ticker.add(tick); on = true; } else if (!e.isIntersecting && on) { gsap.ticker.remove(tick); on = false; } });
    io.observe(box);
    return () => { io.disconnect(); if (on) gsap.ticker.remove(tick); st.kill(); };
  }, []);
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={hidden || undefined}>
      {items.map((t) => <li key={t} className="flex items-center gap-10 whitespace-nowrap font-display text-2xl text-muted-foreground md:text-4xl">{t}<span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent-2" /></li>)}
    </ul>
  );
  return <div ref={wrap} className="marquee overflow-hidden border-y border-border py-6 md:py-8"><div ref={track} className="marquee-track flex">{row(false)}{row(true)}</div></div>;
}
