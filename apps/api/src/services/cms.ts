import { defaultFaqs, defaultPlans, defaultServices } from "@webtivora/shared";
import { Faq, PricingPlan, Service } from "../models/cms";

export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "item";
export const readingMinutes = (md: string) => Math.max(1, Math.ceil(md.split(/\s+/).filter(Boolean).length / 200));

/** Inserts the built-in generic copy ONLY into empty collections, so deleted content is never resurrected. Plans are created with no prices. */
export async function seedDefaults() {
  if (!(await Service.countDocuments())) await Service.insertMany(defaultServices.map((s, order) => ({ ...s, order })));
  if (!(await PricingPlan.countDocuments())) await PricingPlan.insertMany(defaultPlans.map((p, order) => ({ ...p, order, visible: true, ctaLabel: "Request a quote", ctaHref: "/contact" })));
  if (!(await Faq.countDocuments())) await Faq.insertMany(defaultFaqs.map((f, order) => ({ question: f.q, answer: f.a, category: "general", order, status: "published", publishedAt: new Date() })));
}
