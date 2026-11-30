import { defaultFaqs, defaultPlans, defaultServices, SERVICE_SLUGS, type Service } from "@webtivora/shared";
import { site } from "@/content/site";
import { portfolioProjects } from "@/content/portfolio";

// Server-side API base (set API_INTERNAL_URL in production if the server reaches the API on a different address).
const API = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
const opts = () => ({ next: { revalidate: 60 }, signal: AbortSignal.timeout(3000) }); // ISR: edits appear on the public site within about a minute

async function get<T>(path: string, fallback: T): Promise<T> {
  try { const r = await fetch(`${API}/public${path}`, opts()); if (!r.ok) return fallback; return ((await r.json()) as { data: T }).data; } catch { return fallback; }
}
/** Detail fetch: null when the item does not exist (404). Any other failure throws so a transient API error never turns into a cached 404. */
export async function getDetail<T>(path: string): Promise<T | null> {
  const r = await fetch(`${API}/public${path}`, opts()); if (r.status === 404) return null; if (!r.ok) throw new Error(`API ${r.status}`); return ((await r.json()) as { data: T }).data;
}

export type PublicPlan = { _id?: string; key?: string; name: string; summary?: string; prices?: Partial<Record<"USD" | "GBP" | "CAD" | "AUD", number>>; period: "month" | "year" | "one_off"; features: string[]; featured?: boolean; ctaLabel?: string; ctaHref?: string };
export type PostSummary = { title: string; slug: string; excerpt?: string; featuredImage?: { url: string; alt: string }; tags?: string[]; authorName?: string; publishedAt: string; readingMinutes?: number; category?: { name: string; slug: string } | null };
export type Post = PostSummary & { body: string; seoTitle?: string; metaDescription?: string; canonicalUrl?: string; updatedAt?: string };
export type CaseStudy = { title: string; slug: string; industry?: string; overview?: string; challenge?: string; strategy?: string; workCompleted?: string; results?: string; images?: { url: string; alt: string }[]; services?: string[]; publishedAt?: string };
export type Project = { name: string; slug?: string; description?: string; role?: string; url?: string; skills?: string[]; outcome?: string };
export type Settings = { businessName: string; contactEmail: string; phone?: string; socialLinks: { label: string; url: string }[]; defaultCurrency: "USD" | "GBP" | "CAD" | "AUD"; seoTitleSuffix?: string; seoDefaultDescription?: string };

export async function getServices(): Promise<Service[]> {
  const live = await get<Service[]>("/services", []);
  return SERVICE_SLUGS.map((slug) => live.find((s) => s.slug === slug) ?? defaultServices.find((s) => s.slug === slug)!); // any missing service falls back to the built-in copy
}
export const getPlans = () => get<PublicPlan[]>("/pricing", defaultPlans.map((p) => ({ ...p, ctaLabel: "Request a quote", ctaHref: "/contact" })));
export const getFaqs = async () => (await get<{ question: string; answer: string }[]>("/faqs", [])).map((f) => ({ q: f.question, a: f.answer }));
export const getFaqsOrDefault = async () => { const f = await getFaqs(); return f.length ? f : defaultFaqs; };
export const getPortfolio = async () => { const p = await get<Project[]>("/portfolio", []); return p.length ? p : (portfolioProjects as Project[]); };
export const getCaseStudies = () => get<CaseStudy[]>("/case-studies", []);
export const getTestimonials = () => get<{ quote: string; authorName: string; authorRole?: string; company?: string }[]>("/testimonials", []);
export const getSettings = () => get<Settings>("/settings", { businessName: site.name, contactEmail: site.contactEmail ?? "", socialLinks: [], defaultCurrency: "USD" });
export async function getPosts(q: { page?: number; category?: string; tag?: string } = {}) {
  const p = new URLSearchParams({ limit: "12", page: String(q.page ?? 1), ...(q.category ? { category: q.category } : {}), ...(q.tag ? { tag: q.tag } : {}) });
  try { const r = await fetch(`${API}/public/blog?${p}`, opts()); if (!r.ok) return { posts: [] as PostSummary[], pages: 0 }; const j = (await r.json()) as { data: PostSummary[]; meta: { pages: number } }; return { posts: j.data, pages: j.meta.pages }; } catch { return { posts: [] as PostSummary[], pages: 0 }; }
}
export const getCategories = () => get<{ name: string; slug: string; count: number }[]>("/blog-categories", []);
