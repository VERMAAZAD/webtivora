import { ApiError } from "../utils/ApiError";
import { BlogCategory, BlogPost, CaseStudy, Faq, PortfolioProject, PricingPlan, Service, Testimonial } from "../models/cms";
import { readingMinutes, slugify } from "../services/cms";
import { cmsController } from "./cms.engine";

export const blog = cmsController({ model: BlogPost, label: "blog_post", slugFrom: "title", hasStatus: true, searchField: "title", sort: { updatedAt: -1 }, populate: "category", beforeSave: (d) => { d.readingMinutes = readingMinutes(d.body ?? ""); } });
export const categories = cmsController({ model: BlogCategory, label: "blog_category", slugFrom: "name", searchField: "name", sort: { name: 1 }, canDeleteCheck: async (d) => { if (await BlogPost.exists({ category: d._id })) throw new ApiError(409, "IN_USE", "This category is used by posts. Re-assign them first."); } });
export const services = cmsController({ model: Service, label: "service", searchField: "title", sort: { order: 1 }, canCreate: false, canDelete: false }); // the 8 service slugs are fixed: leads and routes depend on them
export const pricing = cmsController({ model: PricingPlan, label: "pricing_plan", searchField: "name", sort: { order: 1, createdAt: 1 } });
export const faqs = cmsController({ model: Faq, label: "faq", hasStatus: true, searchField: "question", sort: { order: 1, createdAt: 1 } });
export const caseStudies = cmsController({ model: CaseStudy, label: "case_study", slugFrom: "title", hasStatus: true, searchField: "title", sort: { updatedAt: -1 } });
export const portfolio = cmsController({ model: PortfolioProject, label: "portfolio_project", slugFrom: "name", hasStatus: true, searchField: "name", sort: { order: 1, createdAt: 1 } });
export const testimonials = cmsController({ model: Testimonial, label: "testimonial", hasStatus: true, searchField: "authorName", sort: { updatedAt: -1 } });
void slugify;
