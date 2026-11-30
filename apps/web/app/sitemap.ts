import type { MetadataRoute } from "next";
import { services } from "@/content/services";
import { site } from "@/content/site";
const API = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
async function slugs(path: string): Promise<{ slug: string; publishedAt?: string }[]> { try { const r = await fetch(`${API}/public${path}?limit=100`, { next: { revalidate: 300 } }); return r.ok ? (await r.json()).data : []; } catch { return []; } }
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, cases] = await Promise.all([slugs("/blog"), slugs("/case-studies")]);
  const fixed = ["", "/about", "/founder", "/services", "/pricing", "/case-studies", "/blog", "/faq", "/contact", "/free-seo-audit", ...services.map((s) => `/services/${s.slug}`)].map((p) => ({ url: `${site.url}${p}` }));
  return [...fixed, ...posts.map((p) => ({ url: `${site.url}/blog/${p.slug}`, lastModified: p.publishedAt })), ...cases.map((c) => ({ url: `${site.url}/case-studies/${c.slug}` }))];
}
