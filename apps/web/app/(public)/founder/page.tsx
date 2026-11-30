import Link from "next/link";
import { BarChart3, Code2, FileText, Gauge, GraduationCap, Languages, Link2, MapPin, Search, Server, Users, Wrench, Award } from "lucide-react";
import { Container, CtaBand, LinkButton } from "@/components/layout-bits";
import { JsonLd } from "@/components/json-ld";
import { SplitReveal } from "@/components/fx/gsap-fx";
import { Reveal } from "@/components/fx/motion";
import { FounderBadge } from "@/components/fx/founder-badge";
import { SkillsLifecycle } from "@/components/fx/skills-lifecycle";
import { founderProfile as f } from "@/content/founder";
import { getPortfolio } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
import { site } from "@/content/site";

export const revalidate = 60;
export const metadata = pageMeta({
  title: "Azad Kumar, Founder | Frontend Developer & SEO Specialist",
  description: "Azad Kumar, founder of Webtivora: frontend developer and SEO specialist covering technical, on-page and off-page SEO, Core Web Vitals, schema markup, and website deployment.",
  path: "/founder",
});

const ICONS = { code: Code2, gauge: Gauge, wrench: Wrench, file: FileText, search: Search, link: Link2, server: Server, chart: BarChart3, users: Users } as const;
const heading = "text-4xl font-semibold leading-[1.02] tracking-tight md:text-6xl";
const d = (s: number) => ({ "--d": `${s}s` }) as React.CSSProperties;

export default async function Founder() {
  const projects = await getPortfolio();
  const allSkills = f.stages.flatMap((s) => s.skills);
  const x = f.experience;
  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Person", name: site.founder.name, jobTitle: `Founder, ${f.role}`, url: `${site.url}/founder`,
        worksFor: { "@type": "Organization", name: site.name, url: site.url },
        address: { "@type": "PostalAddress", addressLocality: "Sirsa", addressRegion: "Haryana", addressCountry: "IN" },
        alumniOf: { "@type": "CollegeOrUniversity", name: "Indira Gandhi National Open University" },
        knowsLanguage: f.languages, knowsAbout: Array.from(new Set(allSkills)),
      }} />

      {/* Hero */}
      <header className="relative isolate -mt-[4.25rem] overflow-hidden border-b border-border pt-[4.25rem]">
        <div aria-hidden className="aurora" />
        <div aria-hidden className="dotgrid absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(60%_70%_at_70%_40%,#000,transparent)]" />
        <Container className="relative grid max-w-7xl items-center gap-12 pb-20 pt-12 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[1.15fr_.85fr] lg:pb-16">
          <div>
            <nav aria-label="Breadcrumb" className="fade-up mb-6 text-sm text-muted-foreground" style={d(0)}><ol className="flex gap-2"><li><Link href="/" className="hover:text-foreground">Home</Link></li><li aria-hidden>/</li><li aria-current="page">Founder</li></ol></nav>
            <SplitReveal delay={0.1} text={site.founder.name} className="text-[clamp(3.4rem,10vw,7.5rem)] font-semibold leading-[.92] tracking-[-0.045em]" />
            <p className="fade-up mt-5 font-display text-2xl font-medium tracking-tight text-accent-2 md:text-3xl" style={d(0.55)}>{f.role}</p>
            <p className="fade-up mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground md:text-xl" style={d(0.7)}>
              {site.founder.name} founded Webtivora to help businesses improve visibility and performance through technical SEO and hands-on web development. {f.summary}
            </p>
            <div className="fade-up mt-9 flex flex-wrap items-center gap-3" style={d(0.9)}>
              <LinkButton href="/contact" variant="glow" size="lg">Work with Azad</LinkButton>
              <LinkButton href="/free-seo-audit" variant="outline" size="lg">Request a free audit</LinkButton>
            </div>
          </div>
          <div className="fade-in relative mx-auto w-full max-w-md" style={d(0.3)}>
            <FounderBadge name={site.founder.name} />
            <dl className="glass relative -mt-6 rounded-3xl p-5 text-sm shadow-[0_30px_80px_-30px_hsl(var(--glow-1)/.6)] sm:p-6">
              {[[MapPin, "Based in", f.location], [Code2, "Current role", `${x.title}, ${x.company}`], [Languages, "Languages", f.languages.join(", ")], [Award, "Experience", f.experienceLine]].map(([Icon, k, v], i) => {
                const I = Icon as typeof MapPin;
                return <div key={k as string} className={`flex gap-3 ${i ? "mt-4 border-t border-border/70 pt-4" : ""}`}><I aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-accent" /><div><dt className="text-xs text-muted-foreground">{k as string}</dt><dd className="mt-0.5 font-medium">{v as string}</dd></div></div>;
              })}
              {site.contactEmail && <div className="mt-4 border-t border-border/70 pt-4"><a href={`mailto:${site.contactEmail}`} className="font-medium text-accent underline-offset-4 hover:underline">{site.contactEmail}</a></div>}
            </dl>
          </div>
        </Container>
      </header>

      {/* The signature section: skills placed on the life of a website. */}
      <section className="py-24 md:py-32">
        <Container>
          <div className="mb-14 max-w-2xl">
            <SplitReveal as="h2" onScroll text={f.headline} className={heading} />
            <Reveal delay={0.15}><p className="mt-5 text-lg text-muted-foreground">Most people cover one part of a website&apos;s life. Azad works across all of it. Pick a stage to see the skills he uses there.</p></Reveal>
          </div>
          <Reveal><SkillsLifecycle stages={f.stages} /></Reveal>
        </Container>
      </section>

      {/* Experience */}
      <section className="border-y border-border bg-muted/30 py-24 md:py-32">
        <Container className="grid gap-12 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:gap-20">
          <div>
            <div className="lg:sticky lg:top-28">
              <SplitReveal as="h2" onScroll text="Experience" className={heading} />
              <Reveal delay={0.15}>
                <div className="panel mt-8 rounded-3xl p-7">
                  <p className="text-sm text-muted-foreground">{x.period}</p>
                  <p className="mt-2 font-display text-3xl font-semibold tracking-tight">{x.company}</p>
                  <p className="mt-1 text-muted-foreground">{x.title}</p>
                  <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><MapPin aria-hidden className="h-4 w-4" />{x.place}</p>
                </div>
              </Reveal>
            </div>
          </div>
          <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
            {x.items.map((it, i) => {
              const Icon = ICONS[it.icon as keyof typeof ICONS];
              return (
                <li key={it.lead}><Reveal delay={(i % 2) * 0.08}>
                  <span aria-hidden className="grid h-11 w-11 place-items-center rounded-xl border border-accent/30 bg-accent/10 text-accent"><Icon className="h-5 w-5" /></span>
                  <h3 className="mt-4 font-display text-xl font-semibold tracking-tight">{it.lead}</h3>
                  <p className="mt-1.5 text-muted-foreground">{it.body}</p>
                </Reveal></li>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* Projects: still managed in the CMS; outcomes appear only when verified. */}
      <section className="py-24 md:py-32">
        <Container>
          <div className="mb-12 max-w-2xl"><SplitReveal as="h2" onScroll text="Selected projects" className={heading} /><Reveal delay={0.15}><p className="mt-5 text-lg text-muted-foreground">Outcomes are shown only when they have been verified.</p></Reveal></div>
          <ul className="divide-y divide-border border-y border-border">
            {projects.map((p) => (
              <li key={p.name} className="group relative isolate">
                <span aria-hidden className="absolute inset-0 -z-10 origin-left scale-x-0 bg-gradient-to-r from-accent/10 to-transparent transition-transform duration-700 ease-out group-hover:scale-x-100" />
                <Reveal><div className="grid gap-3 py-8 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-10 md:py-10">
                  <h3 className="font-display text-3xl font-semibold tracking-tight transition-transform duration-500 ease-out md:text-5xl md:group-hover:translate-x-3">{p.name}</h3>
                  <div>
                    {p.role && <p className="text-sm font-medium text-accent-2">{p.role}</p>}
                    {p.description && <p className="mt-1 text-muted-foreground">{p.description}</p>}
                    {p.skills && p.skills.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{p.skills.map((k) => <li key={k} className="rounded-full border border-border px-3 py-1 text-xs">{k}</li>)}</ul>}
                    {p.outcome && <p className="mt-3 text-sm"><strong>Outcome:</strong> {p.outcome}</p>}
                    {p.url && <a href={p.url} className="mt-3 inline-block text-sm text-accent underline-offset-4 hover:underline" target="_blank" rel="noopener noreferrer">Visit site<span className="sr-only"> (opens in a new tab)</span></a>}
                  </div>
                </div></Reveal>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Background */}
      <section className="border-t border-border bg-muted/30 py-24 md:py-28">
        <Container>
          <SplitReveal as="h2" onScroll text="Background" className="mb-12 text-4xl font-semibold tracking-tight md:text-5xl" />
          <div className="grid gap-12 md:grid-cols-3">
            <Reveal><h3 className="flex items-center gap-2 font-display text-xl font-semibold"><GraduationCap aria-hidden className="h-5 w-5 text-accent" />Education</h3>
              <ul className="mt-5 divide-y divide-border border-y border-border">{f.education.map((e) => <li key={e.what} className="py-4"><p className="font-medium">{e.what}</p><p className="text-sm text-muted-foreground">{e.where}</p><p className="text-sm text-muted-foreground">{e.when}</p></li>)}</ul></Reveal>
            <Reveal delay={0.1}><h3 className="flex items-center gap-2 font-display text-xl font-semibold"><Award aria-hidden className="h-5 w-5 text-accent" />Certifications</h3>
              <ul className="mt-5 divide-y divide-border border-y border-border">{f.certifications.map((c) => <li key={c.what} className="py-4"><p className="font-medium">{c.what}</p><p className="text-sm text-muted-foreground">{c.where}</p></li>)}</ul></Reveal>
            <Reveal delay={0.2}><h3 className="flex items-center gap-2 font-display text-xl font-semibold"><Languages aria-hidden className="h-5 w-5 text-accent" />Languages</h3>
              <ul className="mt-5 divide-y divide-border border-y border-border">{f.languages.map((l) => <li key={l} className="py-4 font-medium">{l}</li>)}</ul></Reveal>
          </div>
        </Container>
      </section>

      <CtaBand title="Want this expertise on your website?" body="Send your site address and a specialist will review it and reply with findings." />
    </>
  );
}
