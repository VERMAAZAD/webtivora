
import type { MetadataRoute } from "next";
import { services } from "@/content/services";
import { site } from "@/content/site";

const API =
  process.env.API_INTERNAL_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000/api/v1";

async function slugs(
  path: string
): Promise<{ slug: string; publishedAt?: string }[]> {
  try {
    const r = await fetch(`${API}/public${path}?limit=100`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(3000),
    });

    if (!r.ok) return [];

    const json = (await r.json()) as {
      data?: { slug: string; publishedAt?: string }[];
    };

    return Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, cases] = await Promise.all([
    slugs("/blog"),
    slugs("/case-studies"),
  ]);

  const fixed: MetadataRoute.Sitemap = [
    "",
    "/about",
    "/founder",
    "/services",
    "/pricing",
    "/case-studies",
    "/blog",
    "/faq",
    "/contact",
    "/free-seo-audit",
    ...services.map((s) => `/services/${s.slug}`),
  ].map((path) => ({
    url: `${site.url}${path}`,
  }));

  return [
    ...fixed,
    ...posts.map((post) => ({
      url: `${site.url}/blog/${post.slug}`,
      ...(post.publishedAt
        ? { lastModified: new Date(post.publishedAt) }
        : {}),
    })),
    ...cases.map((item) => ({
      url: `${site.url}/case-studies/${item.slug}`,
    })),
  ];
}
