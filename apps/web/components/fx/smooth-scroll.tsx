"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "./gsap";

let instance: Lenis | null = null;
/** Lets overlays (mobile menu) pause page scroll without knowing about Lenis. */
export const scrollLock = { stop: () => instance?.stop(), start: () => instance?.start() };

/** Lenis smooth scroll driven by GSAP's ticker so ScrollTrigger stays in sync. Off for reduced-motion users. */
export function SmoothScroll() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.1, anchors: true });
    instance = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); lenis.destroy(); instance = null; };
  }, []);
  return null;
}
