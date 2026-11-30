"use client";
import { useEffect, useRef } from "react";
import { gsap, reduced } from "./gsap";

/** Custom cursor (mouse devices only): dot + trailing ring that grows over links and buttons. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches || reduced()) return;
    const d = dot.current!, r = ring.current!;
    d.style.display = r.style.display = "block";
    const dx = gsap.quickTo(d, "x", { duration: 0.08 }), dy = gsap.quickTo(d, "y", { duration: 0.08 });
    const rx = gsap.quickTo(r, "x", { duration: 0.5, ease: "power3" }), ry = gsap.quickTo(r, "y", { duration: 0.5, ease: "power3" });
    const move = (e: PointerEvent) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); };
    const over = (e: PointerEvent) => { const on = (e.target as Element).closest?.("a,button,summary,[data-cursor]"); gsap.to(r, { scale: on ? 1.9 : 1, opacity: on ? 0.55 : 1, duration: 0.3 }); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerover", over);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerover", over); };
  }, []);
  return (<>
    <div ref={ring} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[90] -ml-[18px] -mt-[18px] hidden h-9 w-9 rounded-full border border-accent" />
    <div ref={dot} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[90] -ml-[3px] -mt-[3px] hidden h-1.5 w-1.5 rounded-full bg-accent-2" />
  </>);
}
