import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { escRe, meta, ok, paging } from "../utils/http";
import { BlogCategory, BlogPost, CaseStudy, Faq, PortfolioProject, PricingPlan, Service, Testimonial } from "../models/cms";
import { Setting } from "../models/Setting";

// Public, unauthenticated, cacheable. Only PUBLISHED items whose publish date has arrived (scheduled posts appear automatically).
const live = () => ({ status: "published", publishedAt: { $lte: new Date() } });
const cache = (res: any) => res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
const POST_LIST = "title slug excerpt featuredImage tags authorName publishedAt readingMinutes category";

export const blogList = asyncHandler(async (req, res) => {
  const p = paging(req); const f: Record<string, unknown> = live();
  if (req.query.category) { const c = await BlogCategory.findOne({ slug: z.string().max(80).parse(req.query.category) }).select("_id"); f.category = c?._id ?? null; }
  if (req.query.tag) f.tags = z.string().max(30).toLowerCase().parse(req.query.tag);
  if (typeof req.query.q === "string" && req.query.q.trim()) f.title = new RegExp(escRe(req.query.q.trim().slice(0, 80)), "i");
  const [rows, total] = await Promise.all([BlogPost.find(f).sort({ publishedAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).select(POST_LIST).populate("category", "name slug").lean(), BlogPost.countDocuments(f)]);
  cache(res); res.json(ok(rows, meta(p, total)));
});
export const blogGet = asyncHandler(async (req, res) => {
  const post = await BlogPost.findOne({ slug: req.params.slug, ...live() }).select("-createdBy -status").populate("category", "name slug").lean(); if (!post) throw ApiError.notFound("Post not found");
  const cat = (post.category as any)?._id; const or: any[] = []; if (cat) or.push({ category: cat }); if (post.tags?.length) or.push({ tags: { $in: post.tags } });
  let related = or.length ? await BlogPost.find({ ...live(), _id: { $ne: post._id }, $or: or }).sort({ publishedAt: -1 }).limit(3).select(POST_LIST).populate("category", "name slug").lean() : [];
  if (related.length < 3) related = [...related, ...(await BlogPost.find({ ...live(), _id: { $nin: [post._id, ...related.map((r) => r._id)] } }).sort({ publishedAt: -1 }).limit(3 - related.length).select(POST_LIST).populate("category", "name slug").lean())];
  cache(res); res.json(ok({ post, related }));
});
export const blogCategories = asyncHandler(async (_req, res) => {
  const counts = await BlogPost.aggregate([{ $match: live() }, { $group: { _id: "$category", n: { $sum: 1 } } }]);
  const cats = await BlogCategory.find().sort({ name: 1 }).lean(); cache(res);
  res.json(ok(cats.map((c) => ({ name: c.name, slug: c.slug, count: counts.find((x) => String(x._id) === String(c._id))?.n ?? 0 })).filter((c) => c.count > 0)));
});
export const servicesList = asyncHandler(async (_req, res) => { cache(res); res.json(ok(await Service.find().sort({ order: 1 }).select("-createdAt -updatedAt").lean())); });
export const pricingList = asyncHandler(async (_req, res) => { cache(res); res.json(ok(await PricingPlan.find({ visible: true }).sort({ order: 1 }).select("-createdBy -createdAt -updatedAt").lean())); });
export const faqList = asyncHandler(async (_req, res) => { cache(res); res.json(ok(await Faq.find(live()).sort({ order: 1 }).select("question answer category").lean())); });
export const caseStudyList = asyncHandler(async (_req, res) => {
  const rows = await CaseStudy.find(live()).sort({ publishedAt: -1 }).select("title slug industry overview images services publishedAt").lean(); cache(res); res.json(ok(rows));
});
export const caseStudyGet = asyncHandler(async (req, res) => {
  const c: any = await CaseStudy.findOne({ slug: req.params.slug, ...live() }).select("-createdBy -status").lean(); if (!c) throw ApiError.notFound("Case study not found");
  if (!c.resultsVerified) delete c.results; // results are published ONLY when staff have marked them verified
  delete c.resultsVerified; cache(res); res.json(ok(c));
});
export const portfolioList = asyncHandler(async (_req, res) => {
  const rows: any[] = await PortfolioProject.find(live()).sort({ order: 1 }).select("name slug description role url skills outcome outcomeVerified").lean();
  cache(res); res.json(ok(rows.map(({ outcomeVerified, outcome, ...r }) => (outcomeVerified && outcome ? { ...r, outcome } : r))));
});
export const testimonialList = asyncHandler(async (_req, res) => { cache(res); res.json(ok(await Testimonial.find({ ...live(), verified: true }).sort({ publishedAt: -1 }).select("quote authorName authorRole company").lean())); }); // never unverified, never the verification note
export const DEFAULT_SITE = { businessName: "Webtivora", contactEmail: "", phone: "", socialLinks: [] as { label: string; url: string }[], defaultCurrency: "USD", timezone: "UTC", seoTitleSuffix: "", seoDefaultDescription: "" };
export const loadSite = async () => ({ ...DEFAULT_SITE, ...((await Setting.findOne({ key: "site_settings" }).lean())?.value as object | undefined) });
export const publicSettings = asyncHandler(async (_req, res) => { const { timezone, ...s } = await loadSite(); void timezone; cache(res); res.json(ok(s)); });
