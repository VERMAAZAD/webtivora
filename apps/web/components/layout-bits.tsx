import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Reveal, Magnetic } from "@/components/fx/motion";
import { SplitReveal } from "@/components/fx/gsap-fx";
import { UrlAudit } from "@/components/fx/url-audit";

export const Container = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-6", className)} {...p} />
);
export function Section({ id, title, intro, children, tone }: { id?: string; title?: string; intro?: string; children: React.ReactNode; tone?: "muted" }) {
  return (
    <section id={id} className={cn("py-20 md:py-24", tone === "muted" && "border-y border-border bg-muted/40")}>
      <Container>
        {title && (
          <div className="mb-10 max-w-2xl md:mb-14">
            <SplitReveal as="h2" onScroll text={title} className="text-4xl font-semibold tracking-tight md:text-6xl" />
            {intro && <Reveal delay={0.15}><p className="mt-4 text-lg text-muted-foreground">{intro}</p></Reveal>}
          </div>
        )}
        {children}
      </Container>
    </section>
  );
}
export function PageHeader({ title, intro, crumbs }: { title: string; intro?: string; crumbs?: { href?: string; label: string }[] }) {
  return (
    <header className="relative isolate overflow-hidden border-b border-border">
      <div aria-hidden className="aurora opacity-50" />
      <div aria-hidden className="dotgrid absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(60%_80%_at_20%_30%,#000,transparent)]" />
      <Container className="relative py-16 md:py-24">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted-foreground">
            <ol className="flex flex-wrap gap-2">
              {crumbs.map((c, i) => (
                <li key={c.label} className="flex gap-2">
                  {c.href ? <Link href={c.href} className="transition-colors hover:text-foreground">{c.label}</Link> : <span aria-current="page">{c.label}</span>}
                  {i < crumbs.length - 1 && <span aria-hidden>/</span>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <SplitReveal text={title} className="max-w-3xl text-4xl font-semibold leading-[1.02] tracking-tight md:text-6xl" />
        {intro && <p className="fade-up mt-5 max-w-2xl text-lg text-muted-foreground" style={{ "--d": "0.45s" } as React.CSSProperties}>{intro}</p>}
      </Container>
    </header>
  );
}
export const LinkButton = ({ href, children, variant = "default", size }: { href: string; children: React.ReactNode; variant?: "default" | "outline" | "glow"; size?: "lg" | "default" }) => (
  <Magnetic><Link href={href}><Button variant={variant} size={size} tabIndex={-1} className="rounded-full">{children}</Button></Link></Magnetic>
);
export const Ticks = ({ items }: { items: string[] }) => (
  <ul className="space-y-2.5">
    {items.map((i) => (
      <li key={i} className="flex gap-3"><span aria-hidden className="mt-[.55rem] h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-br from-accent to-accent-2" />{i}</li>
    ))}
  </ul>
);
export { Faq } from "@/components/fx/faq";

/** Closing call to action. Same URL box as the hero, so the first and last thing a visitor can do is the same action. */
export function CtaBand({ title = "Find out what is holding your website back.", body = "Request a free SEO audit. A specialist reviews your site and replies with findings." }: { title?: string; body?: string }) {
  return (
    <section className="relative isolate overflow-hidden border-t border-border py-24 md:py-32">
      <div aria-hidden className="aurora opacity-80" />
      <div aria-hidden className="pointer-events-none absolute -right-24 top-1/2 hidden h-[34rem] w-[34rem] -translate-y-1/2 md:block">
        {[0, 1.6, 3.2].map((d) => <span key={d} className="absolute inset-0 rounded-full border border-accent/30 motion-reduce:hidden" style={{ animation: `ring-out 4.8s ${d}s ease-out infinite` }} />)}
        <span className="absolute inset-[47%] rounded-full bg-accent-2 shadow-[0_0_40px_hsl(var(--accent-2))]" />
      </div>
      <Container className="relative">
        <SplitReveal as="h2" onScroll text={title} className="max-w-3xl text-4xl font-semibold leading-[1.02] tracking-tight md:text-6xl" />
        <Reveal delay={0.2}><p className="mt-5 max-w-xl text-lg text-muted-foreground">{body}</p></Reveal>
        <Reveal delay={0.3}><UrlAudit id="cta-url" label="Start Free Website Audit" className="mt-10 max-w-2xl" /></Reveal>
        <Reveal delay={0.4}><p className="mt-4 text-sm text-muted-foreground">Prefer to talk first? <Link href="/contact" className="text-accent underline-offset-4 hover:underline">Contact us</Link>.</p></Reveal>
      </Container>
    </section>
  );
}
