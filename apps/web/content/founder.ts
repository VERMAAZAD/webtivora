/** Founder profile facts. Source: Azad Kumar's resume. Nothing here is a result, metric or testimonial: only roles, skills and history. */
export const founderProfile = {
  headline: "Builds the site. Ships it. Makes it findable.",
  role: "Frontend Developer & SEO Specialist",
  location: "Sirsa, Haryana, India",
  languages: ["English", "Hindi", "Punjabi"],
  experienceLine: "2+ years building, optimizing and ranking affiliate marketing websites",
  summary: "Covers the full cycle from site build and deployment to ranking, speed and lead generation, across technical, on-page and off-page SEO.",
  /** The lifecycle the summary describes, with the resume's skills placed where they are used. */
  stages: [
    { key: "build", label: "Build", blurb: "Responsive, mobile-first websites written by hand, so performance and SEO are part of the foundation.", skills: ["HTML5", "CSS3", "JavaScript", "Bootstrap", "Responsive design", "Mobirise", "Canva (basic UI design)"] },
    { key: "deploy", label: "Deploy", blurb: "Hosting, domains and security set up end to end, so a launch is not left waiting on someone else.", skills: ["cPanel", "Hostinger", "Domain and DNS configuration", "SSL installation"] },
    { key: "technical", label: "Technical SEO", blurb: "Crawlability and indexing fixed at the source, with speed work checked in PageSpeed Insights and GTmetrix.", skills: ["Schema markup", "XML sitemaps", "Robots.txt", "Canonical tags", "Internal linking", "Core Web Vitals", "Indexing and crawl optimization"] },
    { key: "onpage", label: "On-page SEO", blurb: "Each page matched to what people search for, then written and structured to say so clearly.", skills: ["Keyword research", "Title and meta tags", "Header structure", "Content optimization", "Internal linking", "Image optimization"] },
    { key: "offpage", label: "Off-page SEO", blurb: "Authority built through relevant links and mentions, informed by what competitors already have.", skills: ["Link building", "Backlink analysis", "Competitor backlink research", "Brand mentions"] },
    { key: "measure", label: "Measure", blurb: "Site health tracked in the tools that matter, with the data turned into the next round of fixes.", skills: ["Google Search Console", "Google Analytics 4", "Bing Webmaster Tools", "PageSpeed Insights", "GTmetrix"] },
  ],
  experience: {
    company: "Bigmarketing", place: "Hisar, Haryana", title: "Frontend Developer & SEO Specialist", period: "July 2024 to present",
    items: [
      { icon: "code", lead: "Builds", body: "Responsive, mobile-first affiliate marketing websites using HTML, CSS, JavaScript and Bootstrap." },
      { icon: "gauge", lead: "Speeds up", body: "Improves Core Web Vitals and page speed through image compression, caching and code optimization, validated with PageSpeed Insights and GTmetrix." },
      { icon: "wrench", lead: "Fixes technical SEO", body: "Schema markup, XML sitemaps, robots.txt optimization, canonical tags and internal linking, to improve crawlability and indexing." },
      { icon: "file", lead: "Optimizes on-page", body: "Keyword research and mapping, title and meta descriptions, heading structure, content and image alt text for each site." },
      { icon: "search", lead: "Studies competitors", body: "Competitor analysis to find ranking opportunities and content gaps." },
      { icon: "link", lead: "Builds authority", body: "Link building and backlink analysis to strengthen domain authority and search visibility." },
      { icon: "server", lead: "Deploys", body: "Hosting setup, domain configuration and SSL installation, managed end to end." },
      { icon: "chart", lead: "Tracks and acts", body: "Site health and performance in Search Console, GA4 and Bing Webmaster Tools, turned into fixes." },
      { icon: "users", lead: "Works with marketing", body: "Aligns site structure and content with SEO goals to support organic traffic growth and lead generation." },
    ],
  },
  education: [
    { what: "Bachelor of Arts (BA)", where: "Indira Gandhi National Open University", when: "2017 to 2020" },
    { what: "Senior Secondary (12th)", where: "Haryana Board of School Education", when: "2016 to 2017" },
  ],
  certifications: [
    { what: "Frontend and Backend Development Course", where: "KODU Institute, Sirsa" },
    { what: "Computer Diploma (6 months)", where: "HARTRON" },
  ],
};
export type Stage = (typeof founderProfile.stages)[number];
