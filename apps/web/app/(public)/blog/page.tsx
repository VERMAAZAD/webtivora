import Link from "next/link";
import { PageHeader, Section, CtaBand } from "@/components/layout-bits";
import { getCategories, getPosts } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Blog", description: "Guides and insights on technical SEO, AI search visibility and website performance from Webtivora.", path: "/blog" });
type SP = { searchParams: Promise<{ page?: string; category?: string; tag?: string }> };
const date = (d: string) => new Date(d).toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
export default async function Blog({ searchParams }: SP) {
  const sp = await searchParams; const page = Math.max(1, Number(sp.page) || 1);
  const [{ posts, pages }, cats] = await Promise.all([getPosts({ page, category: sp.category, tag: sp.tag }), getCategories()]);
  const q = (o: Record<string, string | undefined>) => { const p = new URLSearchParams(Object.entries({ category: sp.category, tag: sp.tag, ...o }).filter(([, v]) => v) as [string, string][]); const s = p.toString(); return `/blog${s ? `?${s}` : ""}`; };
  return (
    <>
      <PageHeader title="Blog" intro="Guides and insights on technical SEO, AI search visibility and website performance." crumbs={[{ href: "/", label: "Home" }, { label: "Blog" }]} />
      <Section>
        {cats.length > 0 && <nav aria-label="Categories" className="mb-8 flex flex-wrap gap-2"><Link href="/blog" className={`rounded-full border px-3 py-1 text-sm ${!sp.category ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>All</Link>{cats.map((c) => <Link key={c.slug} href={`/blog?category=${c.slug}`} className={`rounded-full border px-3 py-1 text-sm ${sp.category === c.slug ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{c.name} ({c.count})</Link>)}</nav>}
        {posts.length === 0 ? <p className="rounded-lg border border-dashed border-border p-8 text-muted-foreground">No articles published yet. Check back soon.</p> : (
          <ul className="grid gap-8 md:grid-cols-2">{posts.map((p) => (
            <li key={p.slug}><article>
              {p.featuredImage && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.featuredImage.url} alt={p.featuredImage.alt} loading="lazy" className="mb-3 aspect-video w-full rounded-lg border border-border object-cover" />}
              {p.category && <p className="text-xs uppercase tracking-widest text-accent">{p.category.name}</p>}
              <h2 className="mt-1 text-2xl font-semibold"><Link href={`/blog/${p.slug}`} className="hover:text-accent">{p.title}</Link></h2>
              {p.excerpt && <p className="mt-2 text-muted-foreground">{p.excerpt}</p>}
              <p className="mt-2 text-xs text-muted-foreground">{date(p.publishedAt)}{p.readingMinutes ? ` · ${p.readingMinutes} min read` : ""}{p.authorName ? ` · ${p.authorName}` : ""}</p>
            </article></li>))}</ul>)}
        {pages > 1 && <nav aria-label="Pagination" className="mt-10 flex justify-between text-sm">{page > 1 ? <Link className="text-accent underline" href={q({ page: String(page - 1) })}>← Newer</Link> : <span />}{page < pages && <Link className="text-accent underline" href={q({ page: String(page + 1) })}>Older →</Link>}</nav>}
      </Section>
      <CtaBand />
    </>
  );
}
