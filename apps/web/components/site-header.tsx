"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { nav, site } from "@/content/site";
import { ThemeToggle } from "@/components/fx/theme";
import { Magnetic } from "@/components/fx/motion";
import { scrollLock } from "@/components/fx/smooth-scroll";
import { ease, spring } from "@/components/fx/presets";
import { cn } from "@/lib/utils";

const isActive = (path: string, href: string) => path === href || path.startsWith(href + "/");

function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5 rounded-full py-1 font-display text-xl font-semibold tracking-tight" aria-label={`${site.name} home`}>
      <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 transition-transform duration-700 ease-out group-hover:rotate-[120deg]">
        <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="hsl(var(--accent))" /><stop offset="1" stopColor="hsl(var(--accent-2))" /></linearGradient></defs>
        <circle cx="12" cy="12" r="9.5" fill="none" stroke="url(#lg)" strokeWidth="1.6" strokeDasharray="44 16" strokeLinecap="round" />
        <circle cx="12" cy="12" r="3.2" fill="url(#lg)" /><circle cx="19.3" cy="7.4" r="1.7" fill="hsl(var(--accent-2))" />
      </svg>
      {site.name}
    </Link>
  );
}

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false), [hidden, setHidden] = useState(false), [scrolled, setScrolled] = useState(false), [hover, setHover] = useState<string | null>(null);
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, spring.magnetic);
  const dialog = useRef<HTMLDivElement>(null), closeBtn = useRef<HTMLButtonElement>(null);
  useMotionValueEvent(scrollY, "change", (y) => { setHidden(y > (scrollY.getPrevious() ?? 0) && y > 160 && !open); setScrolled(y > 12); });
  useEffect(() => { setOpen(false); }, [path]);

  // Mobile menu behaves like a modal dialog: locks page scroll, traps focus, closes on Escape, returns focus.
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    scrollLock.stop(); document.documentElement.style.overflow = "hidden"; closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); return; }
      if (e.key !== "Tab" || !dialog.current) return;
      const f = dialog.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled])"); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.style.overflow = ""; scrollLock.start(); prev?.focus?.(); };
  }, [open]);

  const links = [...nav, { href: "/login", label: "Log in" }];
  return (
    <>
      <motion.header animate={{ y: hidden ? "-110%" : 0 }} transition={{ duration: 0.4, ease: ease.soft }} className="pointer-events-none sticky top-0 z-40 px-3 pt-3 sm:px-5">
        <div className={cn("glass pointer-events-auto relative mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full pl-5 pr-2 transition-[box-shadow,background-color] duration-500", scrolled ? "bg-surface/80 shadow-[0_16px_50px_-20px_hsl(var(--glow-1)/.5)]" : "bg-surface/40")}>
          <Logo />
          <nav aria-label="Primary" onPointerLeave={() => setHover(null)} className="hidden items-center gap-0.5 text-sm xl:flex">
            {links.map((n) => {
              const on = hover ? hover === n.href : isActive(path, n.href);
              return (
                <Link key={n.href} href={n.href} aria-current={isActive(path, n.href) ? "page" : undefined} onPointerEnter={() => setHover(n.href)} onFocus={() => setHover(n.href)} onBlur={() => setHover(null)}
                  className={cn("relative rounded-full px-3.5 py-2 transition-colors", on ? "text-foreground" : "text-muted-foreground")}>
                  {on && <motion.span layoutId="nav-ind" transition={spring.snappy} aria-hidden className="absolute inset-0 rounded-full bg-foreground/[.08]" />}
                  <span className="relative">{n.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Magnetic className="hidden xl:inline-block"><Link href="/free-seo-audit" className="btn-glow inline-flex h-10 items-center rounded-full px-5 text-sm font-semibold">Free Website Audit</Link></Magnetic>
            <button type="button" className="grid h-10 w-10 place-items-center rounded-full border border-border bg-surface/60 xl:hidden" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(true)}><Menu aria-hidden className="h-5 w-5" /></button>
          </div>
          <motion.span aria-hidden style={{ scaleX: progress }} className="absolute inset-x-8 bottom-0 h-px origin-left bg-gradient-to-r from-accent via-accent-2 to-accent-3" />
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div ref={dialog} id="mobile-nav" role="dialog" aria-modal="true" aria-label="Menu" key="menu"
            initial={{ clipPath: "circle(0px at calc(100% - 2.25rem) 2.25rem)" }} animate={{ clipPath: "circle(150vmax at calc(100% - 2.25rem) 2.25rem)" }} exit={{ clipPath: "circle(0px at calc(100% - 2.25rem) 2.25rem)" }}
            transition={{ duration: 0.65, ease: ease.inOut }} className="fixed inset-0 z-50 overflow-y-auto bg-background">
            <div aria-hidden className="aurora opacity-70" />
            <div className="relative mx-auto flex min-h-full max-w-xl flex-col px-6 pb-10 pt-4">
              <div className="flex items-center justify-between"><Logo />
                <button ref={closeBtn} type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-full border border-border bg-surface/60"><X aria-hidden className="h-5 w-5" /></button></div>
              <nav aria-label="Mobile" className="mt-10 flex flex-1 flex-col">
                {links.map((n, i) => (
                  <motion.div key={n.href} initial={{ y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.05, duration: 0.6, ease: ease.out }} className="border-b border-border/70">
                    <Link href={n.href} onClick={() => setOpen(false)} aria-current={isActive(path, n.href) ? "page" : undefined} className={cn("flex items-center justify-between py-4 font-display text-3xl font-medium tracking-tight", isActive(path, n.href) ? "text-accent" : "text-foreground")}>{n.label}</Link>
                  </motion.div>
                ))}
              </nav>
              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.65, duration: 0.6, ease: ease.out }} className="mt-8">
                <Link href="/free-seo-audit" onClick={() => setOpen(false)} className="btn-glow flex h-14 items-center justify-center rounded-2xl text-base font-semibold">Start Free Website Audit</Link>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
