import { PageHeader, Section } from "@/components/layout-bits";
import { LeadForm } from "@/features/lead-form";
import { site } from "@/content/site";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Contact", description: "Contact Webtivora about SEO, website development, hosting or a custom project.", path: "/contact" });
export default function Contact() {
  return (
    <>
      <PageHeader title="Contact" intro="Service or project enquiry? Send us a message and we will reply by email." crumbs={[{ href: "/", label: "Home" }, { label: "Contact" }]} />
      <Section>
        <div className="max-w-3xl"><LeadForm source="contact" /></div>
        {site.contactEmail && <p className="mt-8 text-muted-foreground">Or email <a className="text-accent underline" href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.</p>}
      </Section>
    </>
  );
}
