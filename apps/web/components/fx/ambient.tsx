"use client";
import { useEffect, useRef } from "react";
import { gsap, reduced } from "./gsap";

/** Fixed light pools that drift as you scroll the page, so each section sits in a changing atmosphere.
 *  Built from radial gradients (no blur filter) and moved with transforms only. Desktop only. */
export function Ambient() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced() || !ref.current) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      const st = { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 1.4 };
      gsap.to(".b1", { yPercent: 90, xPercent: -40, scrollTrigger: st });
      gsap.to(".b2", { yPercent: -70, xPercent: 50, scale: 1.3, scrollTrigger: st });
      gsap.to(".b3", { xPercent: -60, yPercent: -40, scrollTrigger: st });
    }, ref);
    return () => mm.revert();
  }, []);
  const pool = (c: string, o: number) => ({ background: `radial-gradient(closest-side, hsl(var(${c}) / ${o}), transparent)` });
  return (
    <div ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="b1 absolute -left-[20vmax] top-[5vh] h-[70vmax] w-[70vmax]" style={pool("--glow-1", 0.16)} />
      <div className="b2 absolute -right-[20vmax] top-[40vh] h-[64vmax] w-[64vmax]" style={pool("--glow-2", 0.1)} />
      <div className="b3 absolute bottom-0 left-[30vw] h-[52vmax] w-[52vmax]" style={pool("--accent-3", 0.1)} />
    </div>
  );
}
