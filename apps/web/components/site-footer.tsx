import Link from "next/link";
import { services } from "@/content/services";
import { site } from "@/content/site";
import { getSettings } from "@/lib/cms";
import { Container } from "@/components/layout-bits";

const company: [string, string][] = [["/about", "About"], ["/founder", "Founder"], ["/pricing", "Pricing"], ["/case-studies", "Case studies"], ["/blog", "Blog"], ["/faq", "FAQ"], ["/contact", "Contact"], ["/free-seo-audit", "Free SEO audit"]];
const link = "inline-block py-0.5 transition-colors duration-200 hover:text-foreground";

export async function SiteFooter() {
  const settings = await getSettings(); const email = settings.contactEmail || site.contactEmail;
  return (
    <footer className="relative isolate overflow-hidden border-t border-border pt-16 text-sm">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72" style={{ background: "radial-gradient(60% 100% at 50% 0%, hsl(var(--glow-1) / .14), transparent)" }} />
      <Container className="grid gap-12 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <p className="font-display text-2xl font-semibold tracking-tight">{site.name}</p>
          <p className="mt-3 max-w-sm text-muted-foreground">{site.support}</p>
          {email && <a href={`mailto:${email}`} className="mt-4 inline-block text-accent underline-offset-4 hover:underline">{email}</a>}
          {settings.socialLinks.length > 0 && <ul className="mt-4 flex flex-wrap gap-4">{settings.socialLinks.map((l) => <li key={l.url}><a href={l.url} className="text-accent underline-offset-4 hover:underline" target="_blank" rel="noopener noreferrer">{l.label}</a></li>)}</ul>}
        </div>
        <nav aria-label="Services">
          <p className="font-medium">Services</p>
          <ul className="mt-3 space-y-1 text-muted-foreground">{services.map((s) => <li key={s.slug}><Link href={`/services/${s.slug}`} className={link}>{s.title}</Link></li>)}</ul>
        </nav>
        <nav aria-label="Company">
          <p className="font-medium">Company</p>
          <ul className="mt-3 space-y-1 text-muted-foreground">{company.map(([h, l]) => <li key={h}><Link href={h} className={link}>{l}</Link></li>)}</ul>
        </nav>
      </Container>
      <Container className="mt-14 flex flex-wrap justify-between gap-2 text-muted-foreground">
        <p>© {new Date().getFullYear()} {site.name}. Serving the {site.markets.join(", ")}.</p>
      </Container>
      <p aria-hidden className="pointer-events-none -mb-[.2em] mt-6 select-none text-center font-display text-[clamp(4.5rem,21vw,19rem)] font-semibold leading-[.85] tracking-[-0.05em] text-transparent" style={{ backgroundImage: "linear-gradient(180deg, hsl(var(--foreground) / .16), transparent 80%)", WebkitBackgroundClip: "text", backgroundClip: "text" }}>{site.name}</p>
    </footer>
  );
}
