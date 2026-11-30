"use client";
import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";
import { ease, reveal, spring } from "./presets";

/** Below-the-fold reveal. (Above-the-fold content uses the CSS .fade-up so it never waits for JavaScript.) */
export function Reveal({ children, delay = 0, y = reveal.y, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  const rm = useReducedMotion();
  return (
    <motion.div className={className} initial={rm ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: reveal.margin }} transition={{ duration: reveal.duration, ease: ease.out, delay }}>
      {children}
    </motion.div>
  );
}

/** 3D tilt on hover with a cursor-following spotlight (see .spotlight in globals.css). Mouse only: touch never tilts. */
export function Tilt({ children, className, max = 5 }: { children: ReactNode; className?: string; max?: number }) {
  const rm = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [max, -max]), spring.soft);
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-max, max]), spring.soft);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    e.currentTarget.style.setProperty("--mx", `${px * 100}%`); e.currentTarget.style.setProperty("--my", `${py * 100}%`);
    if (!rm) { x.set(px - 0.5); y.set(py - 0.5); }
  };
  return (
    <motion.div onPointerMove={onMove} onPointerLeave={() => { x.set(0); y.set(0); }} style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      whileHover={rm ? undefined : { y: -3 }} className={cn("spotlight", className)}>
      {children}
    </motion.div>
  );
}

/** Element gently pulls toward the cursor (mouse only). */
export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const rm = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(0, spring.magnetic), y = useSpring(0, spring.magnetic);
  return (
    <motion.div ref={ref} style={{ x, y }} className={cn("inline-block", className)}
      onPointerMove={(e) => { if (rm || e.pointerType !== "mouse") return; const r = ref.current!.getBoundingClientRect(); x.set((e.clientX - (r.left + r.width / 2)) * 0.25); y.set((e.clientY - (r.top + r.height / 2)) * 0.35); }}
      onPointerLeave={() => { x.set(0); y.set(0); }}>
      {children}
    </motion.div>
  );
}
