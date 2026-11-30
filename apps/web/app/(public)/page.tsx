import { Check, X } from "lucide-react";
import { Container, Section, LinkButton, Faq, CtaBand, Ticks } from "@/components/layout-bits";
import { Hero } from "@/components/fx/hero";
import { SplitReveal, ScrubText } from "@/components/fx/gsap-fx";
import { Reveal, Tilt } from "@/components/fx/motion";
import { Marquee } from "@/components/fx/marquee";
import { ServicesIndex } from "@/components/fx/services-index";
import { ProcessStory } from "@/components/fx/process-story";
import { AuditConsoleLazy } from "@/components/fx/audit-console-lazy";
import { FounderBadge } from "@/components/fx/founder-badge";
import { SectionDots } from "@/components/fx/section-dots";
import { industries, processSteps, site } from "@/content/site";
import { getFaqsOrDefault, getPlans, getPortfolio, getServices, getTestimonials } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: { absolute: "Webtivora | Technical SEO, AI Search Visibility & Website Growth" }, description: "Webtivora helps businesses improve technical performance, search visibility and website growth with data-driven SEO and modern digital solutions.", path: "/" });

export const revalidate = 60; // content is edited in the CMS and refreshed about once a minute

const DOTS: [string, string][] = [["hero", "Welcome"], ["console", "Audit demo"], ["services", "Services"], ["why", "Why us"], ["process", "Process"], ["work", "Work"], ["founder", "Founder"], ["pricing", "Pricing"], ["faq", "FAQ"]];
const heading = "text-4xl font-semibold leading-[1.02] tracking-tight md:text-6xl";

export default async function Home() {
  const [services, plans, faqs, portfolio, testimonials] = await Promise.all([getServices(), getPlans(), getFaqsOrDefault(), getPortfolio(), getTestimonials()]);
  return (
    <>
      <SectionDots items={DOTS} />
      <Hero />

      {/* Credibility: what we commit to, and where we work. No logos or numbers we cannot back up. */}
      <section id="trust" className="relative">
        <Container className="py-24 md:py-32">
          <ScrubText className="max-w-4xl font-display text-3xl font-semibold leading-[1.1] tracking-tight md:text-6xl" text="We do not promise rankings. We show the evidence, fix what matters, and report exactly what changed." />
          <Reveal delay={0.1}>
            <ul className="mt-14 grid gap-x-10 gap-y-6 border-t border-border pt-8 text-muted-foreground md:grid-cols-3">
              {["Every finding includes the affected URL and the evidence.", "No guaranteed-ranking claims and no risky shortcuts.", "Reports in plain language your whole team can act on."].map((t) => <li key={t} className="flex gap-3"><Check aria-hidden className="mt-1 h-4 w-4 shrink-0 text-accent-2" strokeWidth={3} />{t}</li>)}
            </ul>
          </Reveal>
        </Container>
        <Marquee items={[...site.markets, ...industries]} />
      </section>

      {/* The memorable moment: a working audit console on clearly labelled sample data. */}
      <section id="console" className="py-24 md:py-32">
        <Container>
          <div className="mb-12 max-w-2xl">
            <SplitReveal as="h2" onScroll text="See how an audit unfolds." className={heading} />
            <Reveal delay={0.15}><p className="mt-5 text-lg text-muted-foreground">Scan, measure, prioritise, explain. This is the shape of every audit we deliver, shown here on sample data.</p></Reveal>
          </div>
          <AuditConsoleLazy />
        </Container>
      </section>

      <section id="services" className="border-y border-border bg-muted/30 py-24 md:py-32">
        <Container>
          <div className="mb-12 max-w-2xl">
            <SplitReveal as="h2" onScroll text="Everything needed to be found." className={heading} />
            <Reveal delay={0.15}><p className="mt-5 text-lg text-muted-foreground">Eight specialist services, from crawlability to AI search. Pick one to see what it covers.</p></Reveal>
          </div>
          <ServicesIndex services={services.map((s) => ({ slug: s.slug, title: s.title, short: s.short, intro: s.intro, deliverables: s.deliverables }))} />
        </Container>
      </section>

      <section id="why" className="py-24 md:py-32">
        <Container>
          <div className="mb-12 max-w-2xl"><SplitReveal as="h2" onScroll text="Why choose Webtivora" className={heading} /></div>
          <div className="grid gap-4 md:grid-cols-6">
            <Reveal className="md:col-span-4"><div className="panel h-full rounded-[2rem] p-8 md:p-10">
              <h3 className="font-display text-3xl font-semibold tracking-tight">Evidence over opinion</h3>
              <p className="mt-3 max-w-md text-muted-foreground">Findings come with the affected URL, the evidence and a recommended fix.</p>
              <dl className="mt-8 divide-y divide-border rounded-2xl border border-border bg-background/50 font-mono text-[13px]">
                {[["URL", "/collections/shirts"], ["Evidence", "Same <title> on 14 pages"], ["Fix", "Write a unique title for each category"]].map(([k, v]) => <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-3 px-4 py-3"><dt className="text-muted-foreground">{k}</dt><dd className="break-words">{v}</dd></div>)}
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">Sample format, not client data.</p>
            </div></Reveal>
            <Reveal delay={0.1} className="md:col-span-2 md:row-span-2"><div className="relative flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-accent/25 p-8" style={{ background: "linear-gradient(160deg, hsl(var(--accent) / .16), hsl(var(--surface)) 60%)" }}>
              <h3 className="font-display text-3xl font-semibold tracking-tight">Honest by design</h3>
              <p className="mt-3 text-muted-foreground">No guaranteed rankings, no inflated claims, no shortcuts that put your site at risk.</p>
              <ul className="mt-8 space-y-3 text-sm">
                {["Guaranteed #1 rankings", "Overnight traffic spikes", "Bought links"].map((t) => <li key={t} className="flex items-center gap-3 text-muted-foreground"><X aria-hidden className="h-4 w-4 shrink-0 text-destructive" strokeWidth={3} /><span className="line-through decoration-destructive/60"><span className="sr-only">We do not offer: </span>{t}</span></li>)}
                {["Evidence you can check", "A record of what changed"].map((t) => <li key={t} className="flex items-center gap-3"><Check aria-hidden className="h-4 w-4 shrink-0 text-accent-2" strokeWidth={3} />{t}</li>)}
              </ul>
              <p className="mt-10 border-t border-border/70 pt-5 font-display text-xl leading-snug md:mt-auto">We do not publish numbers we cannot verify.</p>
            </div></Reveal>
            <Reveal delay={0.2} className="md:col-span-4"><div className="panel h-full rounded-[2rem] p-8 md:p-10">
              <h3 className="font-display text-3xl font-semibold tracking-tight">Technical depth</h3>
              <p className="mt-3 max-w-md text-muted-foreground">SEO and development expertise in one place, so fixes actually get shipped.</p>
              <div aria-hidden className="mt-8 flex items-center gap-3 text-sm">
                <span className="rounded-full border border-border px-4 py-2">Audit finding</span>
                <span className="relative h-px flex-1 bg-border"><span className="absolute -top-[3px] h-[7px] w-[7px] rounded-full bg-accent-2 shadow-[0_0_12px_hsl(var(--accent-2))] [animation:travel_3.6s_ease-in-out_infinite_alternate] motion-reduce:hidden" /></span>
                <span className="rounded-full border border-accent/40 bg-accent/10 px-4 py-2">Fix in production</span>
              </div>
            </div></Reveal>
          </div>
        </Container>
      </section>

      <section id="process" className="border-y border-border bg-muted/30 py-24 md:py-32">
        <Container>
          <div className="mb-8 max-w-2xl lg:mb-12"><SplitReveal as="h2" onScroll text="Our process" className={heading} /><Reveal delay={0.15}><p className="mt-5 text-lg text-muted-foreground">Four steps, each one documented.</p></Reveal></div>
          <ProcessStory steps={processSteps} />
        </Container>
      </section>

      <Section id="work" title="Selected work" intro="Projects from our founder's portfolio. Detailed case studies are published once results are verified.">
        <ul className="divide-y divide-border border-y border-border">
          {portfolio.map((p) => (
            <li key={p.name} className="group relative isolate">
              <span aria-hidden className="absolute inset-0 -z-10 origin-left scale-x-0 bg-gradient-to-r from-accent/10 to-transparent transition-transform duration-700 ease-out group-hover:scale-x-100" />
              <Reveal><div className="grid gap-3 py-8 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-10 md:py-10">
                <h3 className="font-display text-3xl font-semibold tracking-tight transition-transform duration-500 ease-out md:text-5xl md:group-hover:translate-x-3">{p.name}</h3>
                <div>
                  {p.role && <p className="text-sm font-medium text-accent-2">{p.role}</p>}
                  {p.description && <p className="mt-1 text-muted-foreground">{p.description}</p>}
                  {p.skills && p.skills.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{p.skills.slice(0, 4).map((k) => <li key={k} className="rounded-full border border-border px-3 py-1 text-xs">{k}</li>)}</ul>}
                </div>
              </div></Reveal>
            </li>
          ))}
        </ul>
        <div className="mt-12"><LinkButton href="/founder" variant="outline">View founder portfolio</LinkButton></div>
      </Section>

      {testimonials.length > 0 && (
        <Section title="What clients say" intro="Verified testimonials only.">
          <ul className="grid gap-8 md:grid-cols-2">{testimonials.map((t) => <li key={t.quote}><Reveal><blockquote className="border-l-2 border-accent pl-5 font-display text-2xl leading-snug">&ldquo;{t.quote}&rdquo;</blockquote><p className="mt-3 pl-5 text-sm text-muted-foreground">{t.authorName}{t.authorRole ? `, ${t.authorRole}` : ""}{t.company ? `, ${t.company}` : ""}</p></Reveal></li>)}</ul>
        </Section>
      )}

      <section id="founder" className="py-24 md:py-32">
        <Container className="grid items-center gap-12 md:grid-cols-[1.3fr_1fr]">
          <div>
            <SplitReveal as="h2" onScroll text={`Meet the founder, ${site.founder.name}`} className={heading} />
            <Reveal delay={0.15}><p className="mt-5 max-w-xl text-lg text-muted-foreground">Webtivora is led by {site.founder.name}, who combines technical SEO with hands-on frontend development and deployment experience.</p>
            <div className="mt-8"><LinkButton href="/founder" variant="outline">Read the founder profile</LinkButton></div></Reveal>
          </div>
          <FounderBadge name={site.founder.name} />
        </Container>
      </section>

      <Section id="pricing" tone="muted" title="Pricing overview" intro="Three packages. Final pricing is confirmed after reviewing your site.">
        <ul className="grid items-stretch gap-6 md:grid-cols-3">
          {plans.map((p, i) => (
            <li key={p._id ?? p.name}><Reveal delay={i * 0.1} y={48} className="h-full">
              <div className={`${p.featured ? "beam" : ""} h-full rounded-[1.75rem]`}>
                {p.featured && <span aria-hidden className="beam-ring" />}
                <Tilt className={`relative h-full rounded-[1.75rem] bg-surface p-8 ${p.featured ? "m-px" : "border border-border"}`}>
                  <div className="relative z-10 flex h-full flex-col">
                    {p.featured && <span className="mb-3 inline-block self-start rounded-full bg-accent/15 px-3 py-1 text-xs font-medium text-accent">Most popular</span>}
                    <h3 className="font-display text-2xl font-semibold">{p.name}</h3><p className="mt-2 text-muted-foreground">{p.summary}</p>
                    {p.features?.length > 0 && <div className="mt-6"><Ticks items={p.features.slice(0, 4)} /></div>}
                  </div>
                </Tilt>
              </div>
            </Reveal></li>
          ))}
        </ul>
        <div className="mt-10"><LinkButton href="/pricing" variant="glow" size="lg">Compare packages</LinkButton></div>
      </Section>

      <Section id="faq" title="Frequently asked questions"><Faq items={faqs} /></Section>
      <CtaBand />
    </>
  );
}
