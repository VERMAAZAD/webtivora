import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { JsonLd } from "@/components/json-ld";
import { Cursor } from "@/components/fx/cursor";
import { Ambient } from "@/components/fx/ambient";
import { SmoothScroll } from "@/components/fx/smooth-scroll";
import { site } from "@/content/site";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grain">
      <Cursor /><Ambient />
      <SmoothScroll />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-accent">Skip to content</a>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "Organization", name: site.name, url: site.url, founder: { "@type": "Person", name: site.founder.name } },
        { "@type": "WebSite", name: site.name, url: site.url },
      ] }} />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
    </div>
  );
}
