export const site = {
  name: "Webtivora",
  tagline: "Build Better Websites. Get Found. Grow Faster.",
  support: "Your Digital Growth Partner for Technical SEO, AI Search Visibility and Website Performance.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  // Shown only when configured. Never invent a contact address.
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || null,
  founder: { name: "Azad Kumar", role: "Founder, Webtivora" },
  markets: ["United States", "United Kingdom", "Canada", "Australia"],
};

export const nav = [
  { href: "/services", label: "Services" },
  { href: "/pricing", label: "Pricing" },
  { href: "/case-studies", label: "Case studies" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/founder", label: "Founder" },
  { href: "/contact", label: "Contact" },
];

export const industries = [
  "SaaS companies", "Local service businesses", "Professional services", "E-commerce stores",
  "Affiliate and publisher sites", "Digital marketing agencies", "Small and medium businesses",
];

export const processSteps = [
  { title: "Discover", body: "We review your goals, site, market and current search presence before proposing anything." },
  { title: "Audit and plan", body: "Findings are documented with severity, evidence and a recommended fix, then prioritised by impact and effort." },
  { title: "Implement", body: "Fixes are made by us or handed to your developers with clear instructions, whichever suits your team." },
  { title: "Verify and report", body: "Each fix is checked, and you receive plain-language reports on what changed and what is next." },
];

