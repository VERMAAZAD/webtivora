import { PageHeader, Section, CtaBand, Ticks, LinkButton } from "@/components/layout-bits";
import { pageMeta } from "@/lib/seo";
import { processSteps, site } from "@/content/site";
export const metadata = pageMeta({ title: "About Webtivora", description: "Webtivora is a digital growth partner for technical SEO, AI search visibility and website performance.", path: "/about" });
export default function About() {
  return (
    <>
      <PageHeader title="About Webtivora" intro="A digital growth partner for technical SEO, AI search visibility and website performance." crumbs={[{ href: "/", label: "Home" }, { label: "About" }]} />
      <Section title="Who we are"><p className="max-w-2xl text-lg text-muted-foreground">Webtivora helps businesses improve their online visibility, website performance, search rankings and digital growth through technical SEO, strategic optimisation, AI search visibility and website development.</p></Section>
      <Section tone="muted" title="Mission and vision">
        <div className="grid gap-10 md:grid-cols-2">
          <div><h3 className="text-xl font-semibold">Mission</h3><p className="mt-2 text-muted-foreground">Help businesses build websites that are fast, findable and trustworthy, using clear evidence and honest reporting.</p></div>
          <div><h3 className="text-xl font-semibold">Vision</h3><p className="mt-2 text-muted-foreground">To be the technical partner growing businesses rely on for sustainable search visibility.</p></div>
        </div>
      </Section>
      <Section title="Values"><Ticks items={["Honesty: no guaranteed rankings or inflated claims", "Evidence: every finding is documented and checkable", "Clarity: plain-language reporting", "Quality: long-term improvements over shortcuts"]} /></Section>
      <Section tone="muted" title="What makes us different"><p className="max-w-2xl text-muted-foreground">We combine technical SEO with development and hosting experience, so recommendations are practical and can actually be shipped.</p></Section>
      <Section title="Our methodology"><ol className="grid gap-6 md:grid-cols-4">{processSteps.map((p) => <li key={p.title}><h3 className="font-semibold">{p.title}</h3><p className="mt-1 text-sm text-muted-foreground">{p.body}</p></li>)}</ol></Section>
      <Section tone="muted" title="The founder"><p className="max-w-2xl text-muted-foreground">{site.name} is founded by {site.founder.name}.</p><div className="mt-4"><LinkButton href="/founder" variant="outline">Founder profile</LinkButton></div></Section>
      <CtaBand />
    </>
  );
}
