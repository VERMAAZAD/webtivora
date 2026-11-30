import { notFound } from "next/navigation";
import { PageHeader, Section, CtaBand } from "@/components/layout-bits";
import { getDetail, type CaseStudy } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
import { pretty } from "@/lib/format";
export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { const c = await getDetail<CaseStudy>(`/case-studies/${(await params).slug}`); return c ? pageMeta({ title: c.title, description: (c.overview ?? `Case study: ${c.title}`).slice(0, 160), path: `/case-studies/${c.slug}` }) : {}; }
export default async function CaseStudyPage({ params }: P) {
  const c = await getDetail<CaseStudy>(`/case-studies/${(await params).slug}`); if (!c) notFound();
  const blocks: [string, string | undefined][] = [["Project overview", c.overview], ["The challenge", c.challenge], ["Our strategy", c.strategy], ["Work completed", c.workCompleted], ["Results", c.results]];
  return (
    <>
      <PageHeader title={c.title} intro={c.industry} crumbs={[{ href: "/", label: "Home" }, { href: "/case-studies", label: "Case studies" }, { label: c.title }]} />
      <Section><div className="max-w-3xl space-y-8">{blocks.filter(([, t]) => t).map(([h, t]) => <section key={h}><h2 className="text-2xl font-semibold">{h}</h2><p className="mt-2 whitespace-pre-wrap text-muted-foreground">{t}</p></section>)}
        {c.images && c.images.length > 0 && <div className="grid gap-4 sm:grid-cols-2">{c.images.map((i) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={i.url} src={i.url} alt={i.alt} loading="lazy" className="rounded-lg border border-border" />)}</div>}
        {c.services && c.services.length > 0 && <p className="text-sm text-muted-foreground">Services: {c.services.map(pretty).join(", ")}</p>}</div></Section>
      <CtaBand />
    </>
  );
}
