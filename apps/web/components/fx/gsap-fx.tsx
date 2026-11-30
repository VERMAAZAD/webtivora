"use client";
import { createElement, useEffect, useRef, type CSSProperties, type ElementType } from "react";
import { gsap, reduced } from "./gsap";
import { gsapEase, stagger } from "./presets";

/**
 * Word-by-word masked headline reveal. Wrap words in [[ ]] for the gradient accent. Text stays in the DOM for SEO and screen readers.
 * - Default (above the fold): pure CSS keyframes. Runs on first paint with no JavaScript, so the LCP headline never flashes.
 * - onScroll: GSAP ScrollTrigger plays it once when the heading enters the viewport.
 */
export function SplitReveal({ text, as = "h1", className, delay = 0, onScroll = false }: { text: string; as?: ElementType; className?: string; delay?: number; onScroll?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  let accent = false;
  const words = text.split(" ").map((raw) => {
    if (raw.startsWith("[[")) accent = true;
    const w = raw.replace("[[", "").replace("]]", "");
    const cls = accent ? "text-gradient" : "";
    if (raw.endsWith("]]")) accent = false;
    return { w, cls };
  });
  useEffect(() => {
    const el = ref.current; if (!el || !onScroll || reduced()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(el.querySelectorAll(".w-in"), { yPercent: 112 }, {
        yPercent: 0, duration: 1.1, ease: gsapEase.out, stagger: stagger.words, delay,
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
    }, el);
    return () => ctx.revert();
  }, [delay, onScroll]);
  return createElement(as, { ref, "data-split": true, "aria-label": text.replace(/\[\[|\]\]/g, ""), className },
    words.map(({ w, cls }, i) => (
      <span key={i} aria-hidden className="inline-block overflow-hidden pb-[.14em] -mb-[.14em] align-bottom">
        <span className={`w-in inline-block ${onScroll ? "" : "w-rise"} ${cls}`} style={onScroll ? undefined : ({ "--i": i, "--d": `${delay}s` } as CSSProperties)}>{w}{i < words.length - 1 ? "\u00A0" : ""}</span>
      </span>
    )));
}

/** Statement whose words light up as you scroll through it. */
export function ScrubText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || reduced()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(el.querySelectorAll(".sw"), { opacity: 0.16 }, { opacity: 1, stagger: 0.12, ease: gsapEase.scrub,
        scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 55%", scrub: true } });
    }, el);
    return () => ctx.revert();
  }, []);
  return <p ref={ref} className={className}>{text.split(" ").map((w, i) => <span key={i} className="sw">{w} </span>)}</p>;
}

/** Element drifts vertically as it crosses the viewport (scroll parallax). Disabled on touch-sized screens. */
export function Parallax({ children, speed = 50, className }: { children: React.ReactNode; speed?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || reduced()) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      gsap.fromTo(el, { y: -speed }, { y: speed, ease: gsapEase.scrub, scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    });
    return () => mm.revert();
  }, [speed]);
  return <div ref={ref} className={className}>{children}</div>;
}
