import { PageHeader, Section } from "@/components/layout-bits";
import { LeadForm } from "@/features/lead-form";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Free SEO Audit Request", description: "Request a free SEO audit of your website. A Webtivora specialist reviews your site and replies with findings.", path: "/free-seo-audit" });
export default function Audit() {
  return (
    <>
      <PageHeader title="Get a Free SEO Audit" intro="Tell us about your site. A specialist reviews it and replies by email. This form submits a request; no automated report is generated." crumbs={[{ href: "/", label: "Home" }, { label: "Free SEO audit" }]} />
      <Section><div className="max-w-3xl"><LeadForm source="free_seo_audit" submitLabel="Request my free audit" showChallenge /></div></Section>
    </>
  );
}
