import { Schema, model, Types } from "mongoose";
import { CONTENT_STATUSES, PLAN_PERIODS, SERVICE_SLUGS } from "@webtivora/shared";

const opts = { timestamps: true };
const status = { type: String, enum: CONTENT_STATUSES, default: "draft", index: true };
const by = { type: Types.ObjectId, ref: "User" };
const image = { _id: false, url: String, alt: String };

export const BlogCategory = model("BlogCategory", new Schema({ name: { type: String, required: true, maxlength: 60 }, slug: { type: String, required: true, unique: true }, createdBy: by }, opts));
const blogSchema = new Schema({
  title: { type: String, required: true, maxlength: 150 }, slug: { type: String, required: true, unique: true }, excerpt: { type: String, maxlength: 300 }, body: { type: String, required: true },
  category: { type: Types.ObjectId, ref: "BlogCategory", index: true }, tags: [{ type: String, index: true }], authorName: String, featuredImage: { type: image, default: undefined },
  seoTitle: String, metaDescription: String, canonicalUrl: String, status, publishedAt: Date, readingMinutes: Number, createdBy: by,
}, opts);
blogSchema.index({ status: 1, publishedAt: -1 }); // public blog list
blogSchema.index({ status: 1, tags: 1, publishedAt: -1 });
export const BlogPost = model("BlogPost", blogSchema);
export const Service = model("Service", new Schema({
  slug: { type: String, enum: SERVICE_SLUGS, required: true, unique: true }, title: String, short: String, intro: String, problems: [String], benefits: [String], deliverables: [String],
  faqs: [{ _id: false, q: String, a: String }], related: [{ type: String, enum: SERVICE_SLUGS }], order: { type: Number, default: 0 },
}, opts));
export const PricingPlan = model("PricingPlan", new Schema({
  key: { type: String, unique: true, sparse: true }, name: { type: String, required: true }, summary: String,
  prices: { USD: Number, GBP: Number, CAD: Number, AUD: Number, _id: false }, // minor units, per currency. Never converted between currencies.
  period: { type: String, enum: PLAN_PERIODS, default: "month" }, features: [String], featured: { type: Boolean, default: false }, ctaLabel: { type: String, default: "Request a quote" }, ctaHref: { type: String, default: "/contact" },
  visible: { type: Boolean, default: true }, order: { type: Number, default: 0 }, createdBy: by,
}, opts));
export const Faq = model("Faq", new Schema({ question: { type: String, required: true }, answer: { type: String, required: true }, category: { type: String, default: "general" }, order: { type: Number, default: 0 }, status, publishedAt: Date, createdBy: by }, opts));
export const CaseStudy = model("CaseStudy", new Schema({
  title: { type: String, required: true }, slug: { type: String, required: true, unique: true }, industry: String, overview: String, challenge: String, strategy: String, workCompleted: String,
  results: String, resultsVerified: { type: Boolean, default: false }, images: [image], services: [{ type: String, enum: SERVICE_SLUGS }], status, publishedAt: Date, createdBy: by,
}, opts));
export const PortfolioProject = model("PortfolioProject", new Schema({
  name: { type: String, required: true }, slug: { type: String, required: true, unique: true }, description: String, role: String, url: String, skills: [String], outcome: String,
  outcomeVerified: { type: Boolean, default: false }, order: { type: Number, default: 0 }, status, publishedAt: Date, createdBy: by,
}, opts));
export const Testimonial = model("Testimonial", new Schema({
  quote: { type: String, required: true }, authorName: { type: String, required: true }, authorRole: String, company: String,
  verified: { type: Boolean, default: false }, verificationNote: String, // internal: how it was verified. Never public.
  status, publishedAt: Date, createdBy: by,
}, opts));
