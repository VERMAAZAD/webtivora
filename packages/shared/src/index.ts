import { z } from "zod";

export const ROLES = ["super_admin", "admin", "manager", "seo_specialist", "client"] as const;
export type Role = (typeof ROLES)[number];

export const LEAD_STATUSES = [
  "new", "contacted", "qualified", "proposal_sent", "negotiation", "won", "lost", "nurture",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const CURRENCIES = ["USD", "GBP", "CAD", "AUD"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const PROJECT_STATUSES = [
  "pending", "planning", "in_progress", "review", "on_hold", "completed", "cancelled",
] as const;
export const SEVERITIES = ["critical", "high", "medium", "low", "informational"] as const;

export const healthResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    status: z.enum(["ok", "degraded"]),
    service: z.string(),
    version: z.string(),
    database: z.enum(["connected", "connecting", "disconnecting", "disconnected"]),
    uptimeSeconds: z.number(),
    timestamp: z.string(),
  }),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export type ApiError = {
  success: false;
  error: { code: string; message: string; details?: unknown };
};

// ---------- Public lead capture (used by web forms; stored by the API in Phase 4) ----------
export const SERVICE_SLUGS = [
  "technical-seo", "on-page-seo", "off-page-seo", "local-seo",
  "geo-aeo", "website-development", "vps-hosting", "website-management",
] as const;
export type ServiceSlug = (typeof SERVICE_SLUGS)[number];

export const PUBLIC_LEAD_SOURCES = ["free_seo_audit", "contact", "service_page", "pricing", "homepage", "consultation"] as const;
export const LEAD_SOURCES = [...PUBLIC_LEAD_SOURCES, "manual"] as const; // "manual" can only be set by staff
export const CHANNELS = ["organic_search", "direct", "referral", "social_media", "paid_campaign", "other"] as const;
export const PRIORITIES = ["low", "medium", "high"] as const;

/** Returns a normalised http(s) URL for things like "example.com", or null if it is not a plausible website. */
export function normalizeUrl(input: string): string | null {
  const v = input.trim();
  if (!v) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (!["http:", "https:"].includes(u.protocol) || !u.hostname.includes(".") || /\s/.test(v)) return null;
    return u.href.replace(/\/$/, "");
  } catch { return null; }
}
export const COUNTRIES = ["United States", "United Kingdom", "Canada", "Australia", "Other"] as const;

export const leadSubmissionSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200),
  website: z.string().trim().max(300).refine((v) => !v || normalizeUrl(v) !== null, "Enter a valid website, e.g. example.com").optional(),
  company: z.string().trim().max(150).optional().or(z.literal("")),
  country: z.enum(COUNTRIES, { message: "Select your country" }),
  industry: z.string().trim().max(100).optional().or(z.literal("")),
  service: z.enum(SERVICE_SLUGS, { message: "Select a service" }),
  challenge: z.string().trim().max(1000).optional().or(z.literal("")),
  message: z.string().trim().max(3000).optional().or(z.literal("")),
  consent: z.literal(true, { message: "Please confirm you agree to be contacted" }),
  source: z.enum(PUBLIC_LEAD_SOURCES),
  hp: z.string().max(500).optional(), // honeypot: bots fill it; the API silently discards those submissions
  tracking: z.object({
    landingPage: z.string().max(500).optional(),
    referrer: z.string().max(500).optional(),
    utmSource: z.string().max(100).optional(),
    utmMedium: z.string().max(100).optional(),
    utmCampaign: z.string().max(100).optional(),
    submittedAt: z.string().optional(),
  }).default({}),
});
export type LeadSubmission = z.infer<typeof leadSubmissionSchema>;

// ---------- Auth schemas ----------
export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(200);
export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128, "Use at most 128 characters")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

export const registerSchema = z.object({ name: z.string().trim().min(2, "Enter your name").max(100), email: emailSchema, password: passwordSchema });
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password").max(128) });
export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({ token: z.string().min(20).max(200), password: passwordSchema });
export const tokenSchema = z.object({ token: z.string().min(20).max(200) });
export const inviteUserSchema = z.object({ name: z.string().trim().min(2).max(100), email: emailSchema, role: z.enum(ROLES) });
export const updateUserSchema = z.object({ role: z.enum(ROLES).optional(), status: z.enum(["active", "deactivated"]).optional() })
  .refine((v) => v.role !== undefined || v.status !== undefined, { message: "Provide a role or status" });
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export type AuthUser = { id: string; email: string; name: string; role: Role; status: "active" | "deactivated"; emailVerified: boolean };

// ---------- RBAC (code-defined matrix; enforced by the API) ----------
export const PERMISSIONS = [
  "leads:read", "leads:write", "clients:read", "clients:write", "projects:read", "projects:write",
  "tasks:read", "tasks:write", "seo:read", "seo:write", "invoices:read", "invoices:write",
  "payments:read", "payments:write", "content:write", "analytics:read",
  "users:read", "users:manage", "settings:manage", "audit:read", "messages:manage", "support:manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  super_admin: PERMISSIONS,
  admin: PERMISSIONS,
  manager: ["leads:read", "leads:write", "clients:read", "clients:write", "projects:read", "projects:write", "tasks:read", "tasks:write", "seo:read", "invoices:read", "analytics:read", "messages:manage", "support:manage"],
  seo_specialist: ["leads:read", "projects:read", "tasks:read", "tasks:write", "seo:read", "seo:write", "content:write", "clients:read", "messages:manage", "support:manage"],
  client: [], // clients are authorised by record ownership, not by staff permissions
};
export const ROLE_RANK: Record<Role, number> = { client: 0, seo_specialist: 1, manager: 2, admin: 3, super_admin: 4 };
export const STAFF_ROLES: readonly Role[] = ["super_admin", "admin", "manager", "seo_specialist"];
export const isStaff = (r: Role) => STAFF_ROLES.includes(r);
export const hasPermission = (role: Role, p: Permission) => ROLE_PERMISSIONS[role].includes(p);

// ---------- CRM ----------
export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New", contacted: "Contacted", qualified: "Qualified", proposal_sent: "Proposal Sent",
  negotiation: "Negotiation", won: "Won", lost: "Lost", nurture: "Nurture",
};
const objectId = z.string().regex(/^[a-f0-9]{24}$/, "Invalid id");
export const objectIdSchema = objectId;
const optText = (n: number) => z.string().trim().max(n).optional().or(z.literal(""));
export const leadUpdateSchema = z.object({
  status: z.enum(LEAD_STATUSES), priority: z.enum(PRIORITIES), assignedTo: objectId.nullable(),
  estimatedValue: z.object({ amount: z.number().min(0).max(1_000_000_000), currency: z.enum(CURRENCIES) }).nullable(),
  followUpAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date").nullable(),
  fullName: z.string().trim().min(2).max(100), company: optText(150), industry: optText(100),
  service: z.enum(SERVICE_SLUGS), country: z.enum(COUNTRIES),
  website: z.string().trim().max(300).refine((v) => !v || normalizeUrl(v) !== null, "Enter a valid website").optional(),
}).partial().refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
export const leadCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(100), email: emailSchema, website: leadSubmissionSchema.shape.website, company: optText(150),
  country: z.enum(COUNTRIES), industry: optText(100), service: z.enum(SERVICE_SLUGS), message: optText(3000),
});
export const noteSchema = z.object({ body: z.string().trim().min(1, "Write a note").max(5000) });
export const bulkStatusSchema = z.object({ ids: z.array(objectId).min(1).max(100), status: z.enum(LEAD_STATUSES) });
export const scoringRulesSchema = z.object({ rules: z.array(z.object({ key: z.string().max(50), points: z.number().int().min(0).max(50), enabled: z.boolean() })).min(1).max(20) });
export type LeadUpdate = z.infer<typeof leadUpdateSchema>;

// ---------- Clients, projects, portal ----------
export const CLIENT_STATUSES = ["active", "inactive", "archived"] as const;
export const TASK_STATUSES = ["todo", "in_progress", "review", "done"] as const;
export const MILESTONE_STATUSES = ["pending", "in_progress", "completed"] as const;
export const TICKET_STATUSES = ["open", "in_progress", "waiting_for_client", "resolved", "closed"] as const;
export const TICKET_CATEGORIES = ["technical_seo", "reporting", "billing", "website", "general"] as const;
const dateStr = z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date");
const text = (max: number) => z.string().trim().max(max);
const body = z.string().trim().min(1, "Write a message").max(5000);

export const clientCreateSchema = z.object({ name: z.string().trim().min(2).max(150), website: text(300).optional().refine((v) => !v || normalizeUrl(v) !== null, "Enter a valid website"), country: z.enum(COUNTRIES).optional(), industry: text(100).optional(), notes: text(3000).optional() });
export const clientUpdateSchema = clientCreateSchema.partial().extend({ status: z.enum(CLIENT_STATUSES).optional() }).refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
export const inviteClientUserSchema = z.object({ name: z.string().trim().min(2).max(100), email: emailSchema });
export const convertLeadSchema = z.object({ invite: z.boolean().default(false) });
export const projectCreateSchema = z.object({ client: objectId, name: z.string().trim().min(2).max(150), description: text(3000).optional(), scope: text(5000).optional(), services: z.array(z.enum(SERVICE_SLUGS)).max(10).optional(), status: z.enum(PROJECT_STATUSES).optional(), startDate: dateStr.nullable().optional(), dueDate: dateStr.nullable().optional(), team: z.array(objectId).max(20).optional() });
export const projectUpdateSchema = projectCreateSchema.omit({ client: true }).partial().refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
export const milestoneSchema = z.object({ title: z.string().trim().min(2).max(150), description: text(1000).optional(), dueDate: dateStr.nullable().optional(), status: z.enum(MILESTONE_STATUSES).optional() });
export const milestoneUpdateSchema = milestoneSchema.partial().refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
export const taskCreateSchema = z.object({ project: objectId, title: z.string().trim().min(2).max(200), description: text(3000).optional(), assignee: objectId.nullable().optional(), priority: z.enum(PRIORITIES).optional(), status: z.enum(TASK_STATUSES).optional(), dueDate: dateStr.nullable().optional(), clientVisible: z.boolean().optional() });
export const taskUpdateSchema = taskCreateSchema.omit({ project: true }).partial().refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
export const projectUpdatePostSchema = z.object({ body, clientVisible: z.boolean().default(false) });
export const conversationCreateSchema = z.object({ subject: z.string().trim().min(2).max(150), body, project: objectId.optional() });
export const staffConversationCreateSchema = conversationCreateSchema.extend({ client: objectId });
export const messageSchema = z.object({ body });
export const ticketCreateSchema = z.object({ subject: z.string().trim().min(2).max(150), category: z.enum(TICKET_CATEGORIES), priority: z.enum(PRIORITIES).default("medium"), body });
export const ticketReplySchema = z.object({ body, internal: z.boolean().optional() });
export const ticketUpdateSchema = z.object({ status: z.enum(TICKET_STATUSES).optional(), priority: z.enum(PRIORITIES).optional(), assignedTo: objectId.nullable().optional() }).refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
export const accountUpdateSchema = z.object({ name: z.string().trim().min(2).max(100).optional(), emailNotifications: z.boolean().optional() }).refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: passwordSchema });

// ---------- SEO audits ----------
export const SEO_CATEGORIES = ["technical_seo", "indexability", "crawlability", "on_page_seo", "content_quality", "internal_linking", "backlink_profile", "core_web_vitals", "mobile_usability", "structured_data", "local_seo", "geo_aeo"] as const;
export const ISSUE_STATUSES = ["open", "in_progress", "fixed", "verified", "ignored"] as const;
export const AUDIT_STATUSES = ["draft", "published"] as const;
const urlish = z.string().trim().max(500).refine((v) => !v || v.startsWith("/") || normalizeUrl(v) !== null, "Enter a URL or a path starting with /");
export const auditCreateSchema = z.object({ client: objectId, project: objectId.optional(), title: z.string().trim().min(3).max(150), summary: z.string().trim().max(5000).optional(), auditDate: dateStr.optional() });
export const auditUpdateSchema = z.object({ title: z.string().trim().min(3).max(150), summary: z.string().trim().max(5000), auditDate: dateStr, project: objectId.nullable() }).partial().refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
export const issueCreateSchema = z.object({
  title: z.string().trim().min(3).max(200), description: z.string().trim().max(5000).optional(), category: z.enum(SEO_CATEGORIES), severity: z.enum(SEVERITIES),
  affectedUrl: urlish.optional(), evidence: z.string().trim().max(5000).optional(), recommendation: z.string().trim().max(5000).optional(),
  status: z.enum(ISSUE_STATUSES).optional(), priority: z.enum(PRIORITIES).optional(), assignedTo: objectId.nullable().optional(), clientVisible: z.boolean().optional(),
});
export const issueUpdateSchema = issueCreateSchema.partial().refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
export const visibilitySchema = z.object({ visible: z.boolean(), ids: z.array(objectId).max(500).optional() });

export const SEO_CATEGORY_LABELS: Record<(typeof SEO_CATEGORIES)[number], string> = {
  technical_seo: "Technical SEO", indexability: "Indexability", crawlability: "Crawlability", on_page_seo: "On-page SEO", content_quality: "Content quality",
  internal_linking: "Internal linking", backlink_profile: "Backlink profile", core_web_vitals: "Core Web Vitals", mobile_usability: "Mobile usability",
  structured_data: "Structured data", local_seo: "Local SEO", geo_aeo: "GEO / AEO",
};

// ---------- Finance (integer minor units; USD/GBP/CAD/AUD all have 2 decimals) ----------
export const INVOICE_STATES = ["draft", "issued", "cancelled"] as const;
export const INVOICE_STATUSES = ["draft", "sent", "partially_paid", "paid", "overdue", "cancelled"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];
export const PAYMENT_METHODS = ["bank_transfer", "card", "paypal", "cash", "cheque", "other"] as const;
export const PAYMENT_STATUSES = ["pending", "completed", "failed", "refunded"] as const;
const twoDp = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

export const lineItemSchema = z.object({
  description: z.string().trim().min(1, "Describe the item").max(300),
  quantity: z.number().positive().max(10000).refine(twoDp, "At most 2 decimals"),
  unitPriceMinor: z.number().int().min(0).max(1_000_000_000),
});
export const discountSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("percent"), value: z.number().min(0).max(100).refine(twoDp, "At most 2 decimals") }),
  z.object({ type: z.literal("fixed"), valueMinor: z.number().int().min(0).max(1_000_000_000_000) }),
]);
const rate = z.number().min(0).max(100).refine(twoDp, "At most 2 decimals");
export const invoiceCreateSchema = z.object({
  client: objectId, project: objectId.optional(), currency: z.enum(CURRENCIES), issueDate: dateStr.optional(), dueDate: dateStr,
  lineItems: z.array(lineItemSchema).min(1, "Add at least one line item").max(50), discount: discountSchema.nullable().optional(), taxRatePercent: rate.default(0), notes: z.string().trim().max(2000).optional(),
});
export const invoiceUpdateSchema = z.object({
  project: objectId.nullable(), issueDate: dateStr, dueDate: dateStr, lineItems: z.array(lineItemSchema).min(1).max(50), discount: discountSchema.nullable(), taxRatePercent: rate, notes: z.string().trim().max(2000), currency: z.enum(CURRENCIES),
}).partial().refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
export const paymentCreateSchema = z.object({
  amountMinor: z.number().int().min(1).max(1_000_000_000_000), method: z.enum(PAYMENT_METHODS), transactionReference: z.string().trim().max(120).optional(),
  paymentDate: dateStr.optional(), notes: z.string().trim().max(1000).optional(), status: z.enum(["pending", "completed"]).default("completed"),
});
export const paymentUpdateSchema = z.object({ status: z.enum(PAYMENT_STATUSES) });
export const emailInvoiceSchema = z.object({ message: z.string().trim().max(1000).optional() });

export type LineItemInput = { quantity: number; unitPriceMinor: number };
export type DiscountInput = { type: "percent"; value: number } | { type: "fixed"; valueMinor: number } | null | undefined;
/** The single source of truth for invoice maths (used by the API and the UI preview). Whole minor units, round-half-up. Discount first, then tax on the discounted amount. */
export function computeTotals(items: LineItemInput[], discount: DiscountInput, taxRatePercent = 0) {
  const lines = items.map((i) => Math.round((Math.round(i.quantity * 100) * i.unitPriceMinor) / 100));
  const subtotalMinor = lines.reduce((a, b) => a + b, 0);
  const discountMinor = !discount ? 0 : discount.type === "percent" ? Math.round((subtotalMinor * discount.value) / 100) : Math.min(discount.valueMinor, subtotalMinor);
  const base = subtotalMinor - discountMinor;
  const taxMinor = Math.round((base * taxRatePercent) / 100);
  return { lines, subtotalMinor, discountMinor, taxMinor, totalMinor: base + taxMinor };
}

export * from "./defaults";

// ---------- CMS ----------
export const CONTENT_STATUSES = ["draft", "published", "archived"] as const;
export const PLAN_PERIODS = ["month", "year", "one_off"] as const;
const slugSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens").max(80);
const httpUrl = z.string().trim().max(500).refine((v) => /^https?:\/\//i.test(v) && normalizeUrl(v) !== null, "Enter a full http(s) URL"); // blocks javascript:, data: and relative URLs
const pathOrUrl = z.string().trim().max(300).refine((v) => (v.startsWith("/") && !v.startsWith("//")) || /^https?:\/\//i.test(v), "Use a path like /contact or a full http(s) URL");
const tag = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9 -]{0,29}$/, "Tags: letters, numbers, spaces, hyphens (max 30)");
const image = z.object({ url: httpUrl, alt: z.string().trim().min(1, "Describe the image for accessibility").max(200) });
const strList = (max: number, n = 30) => z.array(z.string().trim().min(1).max(max)).max(n);
const qa = z.object({ q: z.string().trim().min(1).max(300), a: z.string().trim().min(1).max(3000) });

export const categorySchema = z.object({ name: z.string().trim().min(2).max(60), slug: slugSchema.optional() });
export const blogSchema = z.object({
  title: z.string().trim().min(3).max(150), slug: slugSchema.optional(), excerpt: z.string().trim().max(300).optional(), body: z.string().min(1, "Write the article").max(60000),
  category: objectId.nullable().optional(), tags: z.array(tag).max(10).optional(), authorName: z.string().trim().min(2).max(100).optional(), featuredImage: image.nullable().optional(),
  seoTitle: z.string().trim().max(70).optional(), metaDescription: z.string().trim().max(170).optional(), canonicalUrl: z.union([httpUrl, z.literal("")]).optional(),
});
export const serviceSchema = z.object({ title: z.string().trim().min(2).max(100), short: z.string().trim().min(2).max(200), intro: z.string().trim().min(2).max(1500), problems: strList(200, 10), benefits: strList(200, 10), deliverables: strList(200, 15), faqs: z.array(qa).max(10), related: z.array(z.enum(SERVICE_SLUGS)).max(5) }).partial();
const priceField = z.number().int().min(0).max(100_000_000_00);
export const planSchema = z.object({
  name: z.string().trim().min(2).max(60), summary: z.string().trim().max(200).optional(), prices: z.object({ USD: priceField.optional(), GBP: priceField.optional(), CAD: priceField.optional(), AUD: priceField.optional() }).optional(),
  period: z.enum(PLAN_PERIODS).optional(), features: strList(150, 20).optional(), featured: z.boolean().optional(), ctaLabel: z.string().trim().max(40).optional(), ctaHref: pathOrUrl.optional(), visible: z.boolean().optional(), order: z.number().int().min(0).max(999).optional(),
});
export const faqSchema = z.object({ question: z.string().trim().min(3).max(300), answer: z.string().trim().min(3).max(3000), category: z.string().trim().max(40).optional(), order: z.number().int().min(0).max(999).optional() });
export const caseStudySchema = z.object({
  title: z.string().trim().min(3).max(150), slug: slugSchema.optional(), industry: z.string().trim().max(80).optional(), overview: z.string().trim().max(3000).optional(), challenge: z.string().trim().max(3000).optional(), strategy: z.string().trim().max(3000).optional(),
  workCompleted: z.string().trim().max(3000).optional(), results: z.string().trim().max(3000).optional(), resultsVerified: z.boolean().optional(), images: z.array(image).max(8).optional(), services: z.array(z.enum(SERVICE_SLUGS)).max(8).optional(),
});
export const portfolioSchema = z.object({ name: z.string().trim().min(2).max(100), slug: slugSchema.optional(), description: z.string().trim().max(3000).optional(), role: z.string().trim().max(150).optional(), url: z.union([httpUrl, z.literal("")]).optional(), skills: z.array(tag).max(15).optional(), outcome: z.string().trim().max(2000).optional(), outcomeVerified: z.boolean().optional(), order: z.number().int().min(0).max(999).optional() });
export const testimonialSchema = z.object({ quote: z.string().trim().min(10).max(1500), authorName: z.string().trim().min(2).max(100), authorRole: z.string().trim().max(100).optional(), company: z.string().trim().max(100).optional(), verified: z.boolean().optional(), verificationNote: z.string().trim().max(500).optional() });
export const contentStatusSchema = z.object({ status: z.enum(CONTENT_STATUSES), publishedAt: dateStr.optional() });
export const siteSettingsSchema = z.object({
  businessName: z.string().trim().min(2).max(80), contactEmail: z.union([emailSchema, z.literal("")]).optional(), phone: z.string().trim().max(40).optional(),
  socialLinks: z.array(z.object({ label: z.string().trim().min(1).max(30), url: httpUrl })).max(8).optional(), defaultCurrency: z.enum(CURRENCIES), timezone: z.string().trim().max(60).optional(),
  seoTitleSuffix: z.string().trim().max(40).optional(), seoDefaultDescription: z.string().trim().max(170).optional(),
});

/** Shape of the form BEFORE validation/defaults (what react-hook-form edits). LeadSubmission is the validated output. */
export type LeadSubmissionInput = z.input<typeof leadSubmissionSchema>;
