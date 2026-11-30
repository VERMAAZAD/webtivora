import { CURRENCIES, PLAN_PERIODS, SERVICE_SLUGS } from "@webtivora/shared";

export type FieldType = "text" | "textarea" | "markdown" | "select" | "checkbox" | "tags" | "lines" | "faqs" | "prices" | "image" | "number" | "category" | "services";
export type Field = { name: string; label: string; type: FieldType; options?: readonly string[]; help?: string; required?: boolean; max?: number };
export type CmsType = { key: string; label: string; singular: string; hasStatus: boolean; canCreate: boolean; canDelete: boolean; titleField: string; publicPath?: (item: any) => string; fields: Field[]; blurb: string };

export const CMS_TYPES: CmsType[] = [
  { key: "blog", label: "Blog posts", singular: "post", hasStatus: true, canCreate: true, canDelete: true, titleField: "title", publicPath: (i) => `/blog/${i.slug}`, blurb: "Articles with SEO fields, categories and tags. Write in Markdown; raw HTML is never rendered.", fields: [
    { name: "title", label: "Title", type: "text", required: true, max: 150 }, { name: "slug", label: "URL slug (optional, locked after publishing)", type: "text", help: "Leave blank to generate from the title." },
    { name: "excerpt", label: "Excerpt", type: "textarea", max: 300 }, { name: "body", label: "Article (Markdown)", type: "markdown", required: true }, { name: "category", label: "Category", type: "category" }, { name: "tags", label: "Tags (comma separated)", type: "tags" },
    { name: "authorName", label: "Author name", type: "text" }, { name: "featuredImage", label: "Featured image (full https URL + description)", type: "image" },
    { name: "seoTitle", label: "SEO title (max 70)", type: "text", max: 70 }, { name: "metaDescription", label: "Meta description (max 170)", type: "textarea", max: 170 }, { name: "canonicalUrl", label: "Canonical URL (optional)", type: "text" } ] },
  { key: "services", label: "Services", singular: "service", hasStatus: false, canCreate: false, canDelete: false, titleField: "title", publicPath: (i) => `/services/${i.slug}`, blurb: "Edit the copy of the eight service pages. The services themselves are fixed because leads and URLs depend on them.", fields: [
    { name: "title", label: "Title", type: "text", required: true }, { name: "short", label: "Short description", type: "textarea" }, { name: "intro", label: "Introduction", type: "textarea" },
    { name: "problems", label: "Problems we solve (one per line)", type: "lines" }, { name: "benefits", label: "Benefits (one per line)", type: "lines" }, { name: "deliverables", label: "Deliverables (one per line)", type: "lines" },
    { name: "faqs", label: "FAQs", type: "faqs" }, { name: "related", label: "Related services", type: "services" } ] },
  { key: "pricing", label: "Pricing plans", singular: "plan", hasStatus: false, canCreate: true, canDelete: true, titleField: "name", publicPath: () => "/pricing", blurb: "Prices are entered per currency (major units, e.g. 999.00) and are never converted. Leave a currency blank for \"Custom quote\".", fields: [
    { name: "name", label: "Plan name", type: "text", required: true }, { name: "summary", label: "Summary", type: "textarea", max: 200 }, { name: "prices", label: "Prices", type: "prices" },
    { name: "period", label: "Billing period", type: "select", options: PLAN_PERIODS }, { name: "features", label: "Features (one per line)", type: "lines" }, { name: "featured", label: "Highlight as most popular", type: "checkbox" },
    { name: "ctaLabel", label: "Button label", type: "text" }, { name: "ctaHref", label: "Button link (path like /contact or https URL)", type: "text" }, { name: "visible", label: "Visible on the public site", type: "checkbox" }, { name: "order", label: "Order (lowest first)", type: "number" } ] },
  { key: "faqs", label: "FAQs", singular: "FAQ", hasStatus: true, canCreate: true, canDelete: true, titleField: "question", publicPath: () => "/faq", blurb: "Questions shown on the FAQ page and homepage.", fields: [
    { name: "question", label: "Question", type: "text", required: true }, { name: "answer", label: "Answer", type: "textarea", required: true }, { name: "category", label: "Category", type: "text" }, { name: "order", label: "Order", type: "number" } ] },
  { key: "case-studies", label: "Case studies", singular: "case study", hasStatus: true, canCreate: true, canDelete: true, titleField: "title", publicPath: (i) => `/case-studies/${i.slug}`, blurb: "Results are published only when you tick \"Results verified\".", fields: [
    { name: "title", label: "Title", type: "text", required: true }, { name: "slug", label: "URL slug (optional)", type: "text" }, { name: "industry", label: "Industry", type: "text" }, { name: "overview", label: "Project overview", type: "textarea" }, { name: "challenge", label: "Challenge", type: "textarea" },
    { name: "strategy", label: "Strategy", type: "textarea" }, { name: "workCompleted", label: "Work completed", type: "textarea" }, { name: "results", label: "Results", type: "textarea" }, { name: "resultsVerified", label: "Results verified (required for them to appear publicly)", type: "checkbox" },
    { name: "services", label: "Related services", type: "services" } ] },
  { key: "portfolio", label: "Portfolio", singular: "project", hasStatus: true, canCreate: true, canDelete: true, titleField: "name", publicPath: () => "/founder", blurb: "Founder portfolio projects. Outcomes appear only when verified.", fields: [
    { name: "name", label: "Project name", type: "text", required: true }, { name: "description", label: "Description", type: "textarea" }, { name: "role", label: "Role", type: "text" }, { name: "url", label: "Website (https)", type: "text" },
    { name: "skills", label: "Skills (comma separated)", type: "tags" }, { name: "outcome", label: "Outcome", type: "textarea" }, { name: "outcomeVerified", label: "Outcome verified", type: "checkbox" }, { name: "order", label: "Order", type: "number" } ] },
  { key: "testimonials", label: "Testimonials", singular: "testimonial", hasStatus: true, canCreate: true, canDelete: true, titleField: "authorName", publicPath: () => "/", blurb: "Only testimonials that are BOTH published and verified appear publicly. Record how you verified it.", fields: [
    { name: "quote", label: "Quote", type: "textarea", required: true }, { name: "authorName", label: "Author", type: "text", required: true }, { name: "authorRole", label: "Role", type: "text" }, { name: "company", label: "Company", type: "text" },
    { name: "verified", label: "Verified with the client", type: "checkbox" }, { name: "verificationNote", label: "How it was verified (internal, never public)", type: "text" } ] },
  { key: "blog-categories", label: "Blog categories", singular: "category", hasStatus: false, canCreate: true, canDelete: true, titleField: "name", blurb: "Categories used by blog posts.", fields: [{ name: "name", label: "Name", type: "text", required: true }] },
];
export const getType = (key: string) => CMS_TYPES.find((t) => t.key === key);
export { CURRENCIES, SERVICE_SLUGS };
