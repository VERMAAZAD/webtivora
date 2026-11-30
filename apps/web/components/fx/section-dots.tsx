"use client";
import { useEffect, useState } from "react";

/** Right-edge section indicator: shows where you are on the page and jumps on click. */
export function SectionDots({ items }: { items: [string, string][] }) {
  const [active, setActive] = useState(items[0][0]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-45% 0px -45% 0px" });
    items.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [items]);
  return (
    <nav aria-label="Page sections" className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3.5 2xl:flex">
      {items.map(([id, label]) => (
        <a key={id} href={`#${id}`} aria-label={label} aria-current={active === id ? "true" : undefined} className="group flex items-center gap-3 rounded-full py-0.5">
          <span className="rounded-full bg-surface/90 px-2.5 py-0.5 text-xs opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{label}</span>
          <span className={`block rounded-full transition-all duration-300 ${active === id ? "h-6 w-1.5 bg-accent shadow-[0_0_12px_hsl(var(--accent))]" : "h-1.5 w-1.5 bg-muted-foreground/50 group-hover:bg-muted-foreground"}`} />
        </a>
      ))}
    </nav>
  );
}
