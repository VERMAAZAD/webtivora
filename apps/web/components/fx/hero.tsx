import { Container, LinkButton } from "@/components/layout-bits";
import { SplitReveal } from "./gsap-fx";
import { HeroStage } from "./hero-panels";
import { UrlAudit } from "./url-audit";

const d = (s: number) => ({ "--d": `${s}s` }) as React.CSSProperties;

/** Everything above the fold is CSS-animated and server-rendered: the page is complete at first paint, and motion only adds to it. */
export function Hero() {
  return (
    <section id="hero" className="relative isolate -mt-[4.25rem] overflow-hidden pt-[4.25rem]">
      <div aria-hidden className="aurora" />
      <div aria-hidden className="dotgrid absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(70%_60%_at_65%_40%,#000,transparent)]" />
      <Container className="relative grid max-w-7xl items-center gap-6 pb-20 pt-10 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[minmax(0,1.04fr)_minmax(0,.96fr)] lg:gap-4 lg:pb-16 lg:pt-6">
        <div className="relative z-10">
          <SplitReveal delay={0.15} text="Your Website Deserves to Be Found." className="max-w-[12ch] text-[clamp(2.7rem,8.4vw,5.7rem)] font-semibold leading-[.98] tracking-[-0.04em] lg:max-w-none" />
          <p className="fade-up mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground md:text-xl" style={d(0.75)}>
            Technical SEO, AI search visibility, and intelligent website optimization — built for businesses ready to grow.
          </p>
          <UrlAudit id="hero-url" className="fade-up mt-9 max-w-2xl" />
          <div className="fade-up mt-2 flex flex-wrap items-center gap-x-6 gap-y-3" style={d(1.05)}>
            <LinkButton href="/services" variant="outline" size="lg">Explore Our Tools</LinkButton>
            <p className="text-sm text-muted-foreground">Free request. A specialist reviews your site and replies by email.</p>
          </div>
        </div>
        <HeroStage className="mx-auto aspect-square w-full max-w-[min(100%,34rem)] lg:max-w-none" />
      </Container>
    </section>
  );
}
