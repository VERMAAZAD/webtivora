import { Router } from "express";
import * as S from "@webtivora/shared";
import { authenticate, requirePermission as can } from "../middleware/auth";
import { validate as v } from "../middleware/validate";
import { validateIds } from "../middleware/params";
import * as cms from "../controllers/cms.controller";
import * as pub from "../controllers/public.controller";
import * as settings from "../controllers/settings.controller";
import { cmsController } from "../controllers/cms.engine";

type C = ReturnType<typeof cmsController>;
function collection(ctl: C, schema: any, opts: { create?: boolean; remove?: boolean; status?: boolean; update?: any } = {}) {
  const r = Router(); validateIds(r, "id"); r.use(authenticate, can("content:write"));
  r.get("/", ctl.list); r.get("/:id", ctl.get);
  if (opts.create !== false) r.post("/", v(schema), ctl.create);
  r.patch("/:id", v(opts.update ?? schema.partial()), ctl.update);
  if (opts.status) r.post("/:id/status", v(S.contentStatusSchema), ctl.setStatus);
  if (opts.remove !== false) r.delete("/:id", ctl.remove);
  return r;
}
export const cmsRouter = Router();
cmsRouter.use("/blog", collection(cms.blog, S.blogSchema, { status: true }));
cmsRouter.use("/blog-categories", collection(cms.categories, S.categorySchema));
cmsRouter.use("/services", collection(cms.services, S.serviceSchema, { create: false, remove: false, update: S.serviceSchema }));
cmsRouter.use("/pricing", collection(cms.pricing, S.planSchema));
cmsRouter.use("/faqs", collection(cms.faqs, S.faqSchema, { status: true }));
cmsRouter.use("/case-studies", collection(cms.caseStudies, S.caseStudySchema, { status: true }));
cmsRouter.use("/portfolio", collection(cms.portfolio, S.portfolioSchema, { status: true }));
cmsRouter.use("/testimonials", collection(cms.testimonials, S.testimonialSchema, { status: true }));

export const publicRouter = Router();
publicRouter.get("/blog", pub.blogList); publicRouter.get("/blog/:slug", pub.blogGet); publicRouter.get("/blog-categories", pub.blogCategories);
publicRouter.get("/services", pub.servicesList); publicRouter.get("/pricing", pub.pricingList); publicRouter.get("/faqs", pub.faqList);
publicRouter.get("/case-studies", pub.caseStudyList); publicRouter.get("/case-studies/:slug", pub.caseStudyGet);
publicRouter.get("/portfolio", pub.portfolioList); publicRouter.get("/testimonials", pub.testimonialList); publicRouter.get("/settings", pub.publicSettings);

export const settingsRouter = Router();
settingsRouter.use(authenticate);
settingsRouter.get("/site", can("content:write"), settings.getSite);
settingsRouter.put("/site", can("settings:manage"), v(S.siteSettingsSchema.partial().refine((x) => Object.keys(x).length > 0, { message: "Nothing to update" })), settings.putSite);
