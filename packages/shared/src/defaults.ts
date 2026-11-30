import type { ServiceSlug } from "./index";

export type Service = {
  slug: ServiceSlug; title: string; short: string; intro: string;
  problems: string[]; benefits: string[]; deliverables: string[]; faqs: { q: string; a: string }[]; related: ServiceSlug[];
};

export const defaultServices: Service[] = [
  { slug: "technical-seo", title: "Technical SEO", short: "Crawlability, indexing, speed and structure fixed at the source.",
    intro: "Search engines can only rank what they can crawl, render and understand. We find and fix the technical barriers that quietly limit your visibility.",
    problems: ["Important pages not indexed or wrongly excluded", "Slow pages and poor Core Web Vitals", "Duplicate URLs, broken redirects and crawl waste"],
    benefits: ["A site search engines can reliably crawl and index", "Faster, more stable pages for visitors", "A clear, prioritised fix list your team can act on"],
    deliverables: ["Technical audit with severity and evidence", "Indexation and crawl review", "Core Web Vitals review", "Structured data review", "Prioritised fix plan"],
    faqs: [{ q: "Do you implement the fixes?", a: "We can implement them or give your developers precise tickets, depending on your setup." }, { q: "How long does an audit take?", a: "It depends on the size and complexity of the site. We confirm timing after a first look." }],
    related: ["on-page-seo", "website-management", "vps-hosting"] },
  { slug: "on-page-seo", title: "On-Page SEO", short: "Content, titles, headings and internal links aligned with search intent.",
    intro: "Strong pages match what people are searching for and make that obvious to search engines. We improve what is on the page and how pages connect.",
    problems: ["Titles and descriptions that do not match intent", "Thin or overlapping content", "Weak internal linking between related pages"],
    benefits: ["Pages that clearly answer real queries", "Better use of the content you already have", "A cleaner site structure"],
    deliverables: ["Keyword and intent research", "Page-level optimisation recommendations", "Internal linking plan", "Content gap analysis"],
    faqs: [{ q: "Do you write the content?", a: "We provide briefs and recommendations, and can discuss content production as a separate scope." }],
    related: ["technical-seo", "off-page-seo", "geo-aeo"] },
  { slug: "off-page-seo", title: "Off-Page SEO", short: "Authority built through relevant, earned links and mentions.",
    intro: "Links and brand mentions from relevant sites signal trust. We focus on quality and relevance, not volume.",
    problems: ["Few or low-quality backlinks", "Unclear view of competitors' link profiles", "Past link practices that may carry risk"],
    benefits: ["A realistic, relevant link strategy", "Transparency about where links come from", "Lower risk than shortcut tactics"],
    deliverables: ["Backlink profile review", "Competitor link analysis", "Outreach and link-building plan", "Monthly link reporting"],
    faqs: [{ q: "Do you buy links?", a: "No. We do not use tactics that violate search engine guidelines." }],
    related: ["on-page-seo", "local-seo", "geo-aeo"] },
  { slug: "local-seo", title: "Local SEO", short: "Be found by nearby customers in maps and local results.",
    intro: "For businesses that serve a place, local visibility depends on accurate listings, relevant pages and genuine reviews.",
    problems: ["Inconsistent business details across the web", "Incomplete or unoptimised business profile", "Location pages that add little value"],
    benefits: ["Consistent, accurate local presence", "Clearer relevance to local searches", "A practical process for gathering reviews"],
    deliverables: ["Local presence audit", "Business profile optimisation guidance", "Citation consistency review", "Location page recommendations"],
    faqs: [{ q: "Do you create many near-identical location pages?", a: "No. Location pages are only recommended when each has genuinely useful, distinct content." }],
    related: ["off-page-seo", "on-page-seo", "website-management"] },
  { slug: "geo-aeo", title: "AI Search Visibility (GEO / AEO)", short: "Make your expertise clear and citable in AI-powered search.",
    intro: "People increasingly get answers from AI search experiences. Generative and answer engine optimisation focuses on clear, structured, trustworthy content that is easy to understand and cite.",
    problems: ["Content that is vague or hard to extract answers from", "Missing structured data and entity clarity", "No view of how your brand appears in AI answers"],
    benefits: ["Content structured for both people and machines", "Stronger signals of expertise and trust", "A forward-looking addition to classic SEO"],
    deliverables: ["AI search visibility review", "Answer-focused content recommendations", "Structured data and entity guidance", "Competitor comparison"],
    faqs: [{ q: "Can you guarantee citations in AI answers?", a: "No. These systems change often and no one controls them. We improve the factors within your control." }],
    related: ["on-page-seo", "technical-seo", "off-page-seo"] },
  { slug: "website-development", title: "Website Development", short: "Fast, accessible, search-friendly websites built to convert.",
    intro: "We build modern websites with performance, accessibility and SEO foundations from the first line of code.",
    problems: ["A slow or dated site that hurts trust", "A site that is hard to update", "A redesign that risks losing existing rankings"],
    benefits: ["Strong performance by design", "SEO-safe structure and migrations", "A site your team can manage"],
    deliverables: ["Planning and structure", "Responsive design and build", "SEO setup and redirect plan", "Launch and handover"],
    faqs: [{ q: "Will a redesign hurt my rankings?", a: "Not when planned properly. We map redirects and preserve what already works." }],
    related: ["technical-seo", "vps-hosting", "website-management"] },
  { slug: "vps-hosting", title: "VPS Hosting and Deployment", short: "Reliable hosting, deployment and server setup.",
    intro: "Speed and uptime start with the server. We set up, secure and deploy sites and applications on VPS infrastructure.",
    problems: ["Slow response times from poor hosting", "Manual, error-prone deployments", "Unclear backups and security"],
    benefits: ["Faster, more reliable delivery", "Repeatable deployments", "Documented backup and security basics"],
    deliverables: ["Server setup and hardening", "Deployment configuration", "SSL and caching setup", "Backup guidance"],
    faqs: [{ q: "Do you manage servers long term?", a: "Ongoing management can be scoped as part of website management." }],
    related: ["website-management", "website-development", "technical-seo"] },
  { slug: "website-management", title: "Website Management", short: "Ongoing updates, monitoring and care for your site.",
    intro: "Websites need steady attention. We keep yours updated, monitored and improving so problems are caught early.",
    problems: ["Nobody owns routine updates and fixes", "Issues found only after traffic drops", "Plugins and dependencies falling out of date"],
    benefits: ["A dependable point of contact", "Issues caught early", "Steady, documented improvements"],
    deliverables: ["Routine updates and fixes", "Monitoring and health checks", "Monthly summary", "Priority support channel"],
    faqs: [{ q: "Can I pair this with an SEO plan?", a: "Yes. Many clients combine ongoing management with SEO work." }],
    related: ["technical-seo", "vps-hosting", "website-development"] },
];


export const defaultFaqs = [
  { q: "Do you guarantee rankings or traffic?", a: "No. Search engines make the final decision and no honest provider can guarantee a position. We commit to the work, the process and clear reporting." },
  { q: "What does the free SEO audit include?", a: "It is a request for a review. After you submit the form, a specialist looks at your site and replies. Nothing is generated automatically at submission." },
  { q: "Which countries do you work with?", a: "Our focus markets are the United States, United Kingdom, Canada and Australia." },
  { q: "Can you work alongside our developers?", a: "Yes. We can deliver prioritised tickets with evidence and fixes, or implement changes ourselves." },
  { q: "What is AI search visibility (GEO / AEO)?", a: "It is the practice of making your content clear, well-structured and trustworthy so it can be understood and cited by AI-powered search experiences, alongside traditional rankings." },
];

// Default pricing plans have NO prices: prices are entered by staff per currency (blank = "Custom quote").
export type DefaultPlan = { key: string; name: string; summary: string; period: "month" | "year" | "one_off"; features: string[]; featured?: boolean };
export const defaultPlans: DefaultPlan[] = [
  { key: "starter", name: "Starter Growth", summary: "A focused review to find what is holding your site back.", period: "month",
    features: ["Basic technical SEO review", "Website health review", "Priority recommendations", "Monthly progress summary"] },
  { key: "growth", name: "Growth Plan", summary: "Ongoing optimisation for sites ready to grow steadily.", period: "month", featured: true,
    features: ["Technical SEO", "On-page optimisation", "Keyword research", "Content recommendations", "Performance monitoring", "Monthly reporting"] },
  { key: "advanced", name: "Advanced Growth", summary: "A full programme including AI search visibility.", period: "month",
    features: ["Comprehensive technical SEO", "On-page and off-page strategy", "Link-building management", "AI search visibility strategy", "Competitor analysis", "Detailed monthly reporting"] },
];
