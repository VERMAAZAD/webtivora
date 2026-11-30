import Link from "next/link";
import { PageHeader, Section, CtaBand } from "@/components/layout-bits";
import { getServices } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
export const revalidate = 60;
export const metadata = pageMeta({ title: "SEO and Website Services", description: "Technical SEO, on-page, off-page and local SEO, AI search visibility, website development, VPS hosting and website management.", path: "/services" });
export default async function Services() {
  const services = await getServices();
  return (
    <>
      <PageHeader title="Services" intro="Practical SEO and website services, from technical fixes to ongoing management." crumbs={[{ href: "/", label: "Home" }, { label: "Services" }]} />
      <Section>
        <ul className="grid gap-x-10 md:grid-cols-2">{services.map((s) => <li key={s.slug} className="border-t border-border py-6"><Link href={`/services/${s.slug}`} className="group block"><h2 className="text-2xl font-semibold group-hover:text-accent">{s.title} →</h2><p className="mt-2 text-muted-foreground">{s.short}</p></Link></li>)}</ul>
      </Section>
      <CtaBand />
    </>
  );
}
