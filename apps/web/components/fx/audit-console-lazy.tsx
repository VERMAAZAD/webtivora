"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const Console = dynamic(() => import("./audit-console").then((m) => m.AuditConsole), { ssr: false, loading: () => <Placeholder /> });

/** Same footprint as the real console, so nothing jumps when it arrives. */
function Placeholder() {
  return <div aria-hidden className="glass min-h-[52rem] rounded-3xl lg:min-h-[41rem]"><div className="h-14 border-b border-border" /></div>;
}

/** The console's code is only fetched when the section is about to scroll into view (keeps the initial bundle small). */
export function AuditConsoleLazy() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "900px 0px" });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <div ref={ref}>{near ? <Console /> : <Placeholder />}</div>;
}
