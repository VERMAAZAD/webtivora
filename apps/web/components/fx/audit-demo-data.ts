/**
 * DEMO DATA. Everything in this file is invented sample content used by the interactive audit console on the home page.
 * It does not describe a real website or a real client. "sample-store.example" uses a reserved TLD (RFC 2606) that can never resolve.
 * The UI labels it as demo data wherever it appears.
 */
export type Severity = "high" | "medium" | "low";
export type Issue = {
  id: string; sev: Severity; title: string; category: string; urls: string[];
  why: string; evidence: string; fix: string; effort: "Low" | "Medium" | "High"; impact: "High" | "Medium" | "Low";
};

export const DEMO_DOMAIN = "sample-store.example";

export const SCAN_LOG = ["Fetching robots.txt", "Reading sitemap.xml", "Crawling internal links", "Checking indexability and canonicals", "Measuring Core Web Vitals", "Reviewing structured data and AI readiness", "Grouping findings by severity"];

export const SCORES = [
  { key: "technical", label: "Technical health", value: 72 },
  { key: "performance", label: "Performance", value: 64 },
  { key: "content", label: "On-page content", value: 81 },
  { key: "ai", label: "AI search readiness", value: 58 },
] as const;

export const VITALS = [
  { key: "LCP", name: "Largest Contentful Paint", hint: "How long the main content takes to appear.", value: 3.4, unit: "s", good: 2.5, poor: 4, max: 6 },
  { key: "INP", name: "Interaction to Next Paint", hint: "How quickly the page responds when someone taps or clicks.", value: 240, unit: "ms", good: 200, poor: 500, max: 700 },
  { key: "CLS", name: "Cumulative Layout Shift", hint: "How much the layout jumps around while loading.", value: 0.06, unit: "", good: 0.1, poor: 0.25, max: 0.4 },
] as const;

export const ISSUES: Issue[] = [
  { id: "robots-products", sev: "high", title: "Product pages are blocked by robots.txt", category: "Indexability", urls: ["/products/", "/products/linen-shirt"],
    why: "Search engines cannot crawl these pages, so they cannot appear in results at all.",
    evidence: "robots.txt, line 14\nDisallow: /products/", fix: "Remove the Disallow rule for /products/ and resubmit the sitemap. Keep the rules for /cart/ and /checkout/.", effort: "Low", impact: "High" },
  { id: "render-blocking", sev: "high", title: "Render-blocking scripts delay the main content", category: "Performance", urls: ["/", "/collections/summer"],
    why: "Visitors wait for scripts they do not need yet, which slows the largest element and hurts Core Web Vitals.",
    evidence: "3 synchronous <script> tags in <head>\nEstimated delay before first paint: 1.1 s", fix: "Defer non-critical scripts, inline the critical CSS and preload the hero image.", effort: "Medium", impact: "High" },
  { id: "duplicate-titles", sev: "medium", title: "Duplicate title tags across category pages", category: "On-page SEO", urls: ["/collections/shirts", "/collections/trousers"],
    why: "Identical titles make it harder for search engines and people to tell the pages apart.",
    evidence: "<title>Shop | Sample Store</title>\nFound on 14 URLs", fix: "Give each category a unique title, for example “Linen shirts for summer | Sample Store”.", effort: "Low", impact: "Medium" },
  { id: "faceted-canonicals", sev: "medium", title: "Filtered URLs have no canonical tag", category: "Indexability", urls: ["/collections/shirts?color=blue&size=m"],
    why: "Every filter combination can be crawled as a separate page, which wastes crawl budget and splits ranking signals.",
    evidence: "GET /collections/shirts?color=blue&size=m\n200 OK · no rel=canonical", fix: "Point filtered URLs to the base collection with a canonical tag, and keep filters out of the sitemap.", effort: "Medium", impact: "Medium" },
  { id: "faq-markup", sev: "medium", title: "FAQ answers are not marked up for AI search", category: "AI search", urls: ["/shipping", "/returns"],
    why: "Answer engines favour pages where the question and a direct answer are clearly structured.",
    evidence: "12 pages contain Q&A sections\n0 pages include FAQPage structured data", fix: "Add FAQPage structured data and lead each answer with a one-sentence direct reply.", effort: "Low", impact: "Medium" },
  { id: "alt-text", sev: "low", title: "Images missing descriptive alt text", category: "Accessibility", urls: ["/collections/shirts"],
    why: "Alt text helps screen-reader users and gives search engines context for product images.",
    evidence: "37 images with empty alt on listing pages", fix: "Describe what each image shows, in a short natural sentence.", effort: "Low", impact: "Low" },
  { id: "heading-order", sev: "low", title: "Heading levels skip from h1 to h4", category: "On-page SEO", urls: ["/about"],
    why: "A clear heading outline makes pages easier to scan and to parse.",
    evidence: "<h1> followed by <h4> on 9 pages", fix: "Use headings in order and style them with CSS instead of changing the level.", effort: "Low", impact: "Low" },
  { id: "redirect-chain", sev: "low", title: "Old URLs redirect through three hops", category: "Technical SEO", urls: ["/shop"],
    why: "Each extra hop adds delay and can dilute the value passed to the final page.",
    evidence: "/shop → /store → /collections → /collections/all", fix: "Redirect the old URL straight to its final destination in one step.", effort: "Low", impact: "Low" },
  { id: "org-schema", sev: "low", title: "No Organization structured data", category: "AI search", urls: ["/"],
    why: "Clear entity information helps search and AI systems understand who is behind the site.",
    evidence: "No schema.org Organization found on /", fix: "Add Organization structured data with your official profiles in sameAs.", effort: "Low", impact: "Low" },
];

export const SEV_LABEL: Record<Severity, string> = { high: "High", medium: "Medium", low: "Low" };
export const SEV_CLASS: Record<Severity, string> = {
  high: "bg-destructive/15 text-destructive", medium: "bg-warning/15 text-warning", low: "bg-accent-3/15 text-accent-3",
};
export const SEV_DOT: Record<Severity, string> = { high: "bg-destructive", medium: "bg-warning", low: "bg-accent-3" };
