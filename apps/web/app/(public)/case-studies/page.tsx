import Link from "next/link";
import { PageHeader, Section, CtaBand } from "@/components/layout-bits";
import { getCaseStudies } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
import { pretty } from "@/lib/format";
export const revalidate = 60;
export const metadata = pageMeta({ title: "Case Studies", description: "Webtivora case studies. Results are published only when verified.", path: "/case-studies" });
export default async function CaseStudies() {
  const list = await getCaseStudies();
  return (
    <>
      <PageHeader title="Case Studies" intro="We publish results only when they are verified." crumbs={[{ href: "/", label: "Home" }, { label: "Case studies" }]} />
      <Section>
        {list.length === 0 ? (
          <div className="max-w-xl rounded-lg border border-dashed border-border p-8"><h2 className="text-xl font-semibold">Case studies are being prepared</h2><p className="mt-2 text-muted-foreground">Each will cover the challenge, strategy and work completed, with results included only once verified. Meanwhile, see the founder&apos;s selected projects.</p><a href="/founder" className="mt-4 inline-block text-accent underline">View founder portfolio</a></div>
        ) : <ul className="grid gap-6 md:grid-cols-2">{list.map((c) => <li key={c.slug}><Link href={`/case-studies/${c.slug}`} className="block rounded-lg border border-border p-5 hover:border-accent">{c.industry && <p className="text-xs uppercase tracking-widest text-accent">{c.industry}</p>}<h2 className="mt-1 text-xl font-semibold">{c.title}</h2>{c.overview && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{c.overview}</p>}{c.services && <p className="mt-3 text-xs text-muted-foreground">{c.services.map(pretty).join(" · ")}</p>}</Link></li>)}</ul>}
      </Section>
      <CtaBand />
    </>
  );
}
