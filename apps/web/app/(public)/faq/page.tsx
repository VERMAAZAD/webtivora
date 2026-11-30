import { PageHeader, Section, Faq, CtaBand } from "@/components/layout-bits";
import { getFaqsOrDefault } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
export const revalidate = 60;
export const metadata = pageMeta({ title: "Frequently Asked Questions", description: "Answers to common questions about Webtivora's SEO, AI search visibility and website services.", path: "/faq" });
export default async function FaqPage() {
  return (<><PageHeader title="Frequently asked questions" crumbs={[{ href: "/", label: "Home" }, { label: "FAQ" }]} /><Section><Faq items={await getFaqsOrDefault()} /></Section><CtaBand /></>);
}
