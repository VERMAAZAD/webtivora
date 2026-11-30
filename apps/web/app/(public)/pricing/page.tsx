import { PageHeader, Section, Faq, CtaBand } from "@/components/layout-bits";
import { PricingGrid } from "@/components/pricing-grid";
import { getPlans, getSettings } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
export const revalidate = 60;
export const metadata = pageMeta({ title: "Pricing", description: "Compare Webtivora's SEO growth packages. Pricing is confirmed after reviewing your website.", path: "/pricing" });
export default async function Pricing() {
  const [plans, settings] = await Promise.all([getPlans(), getSettings()]);
  return (
    <>
      <PageHeader title="Pricing" intro="Packages scaled to your site and goals. We never promise guaranteed rankings or traffic." crumbs={[{ href: "/", label: "Home" }, { label: "Pricing" }]} />
      <Section><PricingGrid plans={plans} defaultCurrency={settings.defaultCurrency} /></Section>
      <Section tone="muted" title="Pricing questions"><Faq items={[{ q: "Why might a package show a custom quote?", a: "Scope depends on your site size and goals, so some packages are quoted after reviewing your website." }, { q: "Which currencies do you quote in?", a: "USD, GBP, CAD and AUD. Prices are set for each currency, not converted." }]} /></Section>
      <CtaBand />
    </>
  );
}
