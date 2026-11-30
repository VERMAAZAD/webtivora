import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, CtaBand } from "@/components/layout-bits";
import { JsonLd } from "@/components/json-ld";
import { Markdown } from "@/components/markdown";
import { getDetail, getSettings, type Post, type PostSummary } from "@/lib/cms";
import { extractToc } from "@/lib/markdown";
import { site } from "@/content/site";
export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };
const load = (slug: string) => getDetail<{ post: Post; related: PostSummary[] }>(`/blog/${slug}`);
const date = (d: string) => new Date(d).toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

export async function generateMetadata({ params }: P) {
  const d = await load((await params).slug); if (!d) return {}; const { post } = d; const s = await getSettings();
  const title = post.seoTitle || post.title, description = post.metaDescription || post.excerpt || s.seoDefaultDescription || `${post.title} - ${site.name}`; const url = post.canonicalUrl || `${site.url}/blog/${post.slug}`;
  return { title: { absolute: title }, description, alternates: { canonical: url }, openGraph: { title, description, url, siteName: site.name, type: "article", publishedTime: post.publishedAt, authors: post.authorName ? [post.authorName] : undefined, images: post.featuredImage ? [{ url: post.featuredImage.url, alt: post.featuredImage.alt }] : undefined }, twitter: { card: "summary_large_image", title, description } };
}
export default async function PostPage({ params }: P) {
  const d = await load((await params).slug); if (!d) notFound(); const { post, related } = d; const toc = extractToc(post.body); const url = post.canonicalUrl || `${site.url}/blog/${post.slug}`;
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "Article", headline: post.title, description: post.metaDescription || post.excerpt, image: post.featuredImage?.url, datePublished: post.publishedAt, dateModified: post.updatedAt ?? post.publishedAt, author: { "@type": "Person", name: post.authorName || site.founder.name }, publisher: { "@type": "Organization", name: site.name, url: site.url }, mainEntityOfPage: url },
        { "@type": "BreadcrumbList", itemListElement: [["Home", site.url], ["Blog", `${site.url}/blog`], [post.title, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) },
      ] }} />
      <article>
        <header className="border-b border-border"><Container className="max-w-3xl py-14">
          <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground"><Link href="/" className="hover:text-foreground">Home</Link> / <Link href="/blog" className="hover:text-foreground">Blog</Link> / <span aria-current="page">{post.title}</span></nav>
          {post.category && <Link href={`/blog?category=${post.category.slug}`} className="text-xs uppercase tracking-widest text-accent">{post.category.name}</Link>}
          <h1 className="mt-2 text-4xl font-semibold tracking-tight md:text-5xl">{post.title}</h1>
          <p className="mt-3 text-sm text-muted-foreground">{date(post.publishedAt)}{post.readingMinutes ? ` · ${post.readingMinutes} min read` : ""}{post.authorName ? ` · ${post.authorName}` : ""}</p>
        </Container></header>
        <Container className="max-w-3xl py-10">
          {post.featuredImage && /* eslint-disable-next-line @next/next/no-img-element */ <img src={post.featuredImage.url} alt={post.featuredImage.alt} className="mb-8 w-full rounded-lg border border-border" />}
          {toc.length >= 3 && <nav aria-label="Table of contents" className="mb-8 rounded-lg border border-border bg-muted/40 p-5"><p className="font-semibold">In this article</p><ul className="mt-2 space-y-1 text-sm">{toc.map((t) => <li key={t.id + t.text} className={t.level === 3 ? "ml-4" : ""}><a className="text-accent hover:underline" href={`#${t.id}`}>{t.text}</a></li>)}</ul></nav>}
          <Markdown>{post.body}</Markdown>
          {post.tags && post.tags.length > 0 && <ul className="mt-8 flex flex-wrap gap-2">{post.tags.map((t) => <li key={t}><Link href={`/blog?tag=${encodeURIComponent(t)}`} className="rounded-full border border-border px-3 py-1 text-xs">{t}</Link></li>)}</ul>}
        </Container>
      </article>
      {related.length > 0 && <section className="border-t border-border py-14"><Container className="max-w-3xl"><h2 className="text-2xl font-semibold">Related articles</h2><ul className="mt-4 space-y-3">{related.map((r) => <li key={r.slug}><Link href={`/blog/${r.slug}`} className="text-accent hover:underline">{r.title}</Link>{r.excerpt && <p className="text-sm text-muted-foreground">{r.excerpt}</p>}</li>)}</ul></Container></section>}
      <CtaBand />
    </>
  );
}
