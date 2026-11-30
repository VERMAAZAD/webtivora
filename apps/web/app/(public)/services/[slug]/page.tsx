import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, Section, Ticks, Faq, CtaBand } from "@/components/layout-bits";
import { JsonLd } from "@/components/json-ld";
import { LeadForm } from "@/features/lead-form";
import { services as defaults } from "@/content/services";
import { getServices } from "@/lib/cms";
import { processSteps, site } from "@/content/site";
import { pageMeta } from "@/lib/seo";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const revalidate = 60;
const load = async (slug: string) => (await getServices()).find((x) => x.slug === slug);
export const generateStaticParams = () => defaults.map((s) => ({ slug: s.slug }));
export async function generateMetadata({ params }: P) {
  const s = await load((await params).slug);
  return s ? pageMeta({ title: s.title, description: s.short + " " + s.intro.slice(0, 90), path: `/services/${s.slug}` }) : {};
}
export default async function ServicePage({ params }: P) {
  const s = await load((await params).slug);
  if (!s) notFound();
  const all = await getServices();
  const url = `${site.url}/services/${s.slug}`;
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "Service", name: s.title, description: s.intro, provider: { "@type": "Organization", name: site.name, url: site.url }, url },
        { "@type": "BreadcrumbList", itemListElement: [["Home", site.url], ["Services", `${site.url}/services`], [s.title, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) },
      ] }} />
      <PageHeader title={s.title} intro={s.intro} crumbs={[{ href: "/", label: "Home" }, { href: "/services", label: "Services" }, { label: s.title }]} />
      <Section tone="muted">
        <div className="grid gap-12 md:grid-cols-2">
          <div><h2 className="text-2xl font-semibold">Problems we solve</h2><div className="mt-4"><Ticks items={s.problems} /></div></div>
          <div><h2 className="text-2xl font-semibold">Benefits</h2><div className="mt-4"><Ticks items={s.benefits} /></div></div>
        </div>
      </Section>
      <Section title="Deliverables"><Ticks items={s.deliverables} /></Section>
      <Section tone="muted" title="How it works"><ol className="grid gap-6 md:grid-cols-4">{processSteps.map((p, i) => <li key={p.title}><span className="text-sm font-semibold text-accent">0{i + 1}</span><h3 className="font-semibold">{p.title}</h3><p className="mt-1 text-sm text-muted-foreground">{p.body}</p></li>)}</ol></Section>
      <Section title="Frequently asked questions"><Faq items={s.faqs} /></Section>
      <Section tone="muted" title="Related services"><ul className="flex flex-wrap gap-3">{s.related.map((r) => { const rs = all.find((x) => x.slug === r)!; return <li key={r}><Link className="rounded-md border border-border px-4 py-2 hover:text-accent" href={`/services/${r}`}>{rs.title}</Link></li>; })}</ul></Section>
      <Section title={`Enquire about ${s.title}`}><LeadForm source="service_page" defaultService={s.slug} /></Section>
      <CtaBand />
    </>
  );
}
