import type { Model } from "mongoose";
import { ApiError } from "../utils/ApiError";
import { asyncHandler } from "../utils/asyncHandler";
import { audit } from "../utils/audit";
import { escRe, meta, ok, paging } from "../utils/http";
import { slugify } from "../services/cms";

type Cfg = { model: Model<any>; label: string; slugFrom?: string; hasStatus?: boolean; canCreate?: boolean; canDelete?: boolean; searchField: string; sort: Record<string, 1 | -1>; populate?: string; beforeSave?: (doc: any, isNew: boolean) => void; canDeleteCheck?: (doc: any) => Promise<void> };

/** Generic, validated CRUD + status workflow shared by every CMS collection. Permissions and Zod validation are applied in the router. */
export function cmsController(c: Cfg) {
  const find = async (id: unknown) => { const d = await c.model.findById(id); if (!d) throw ApiError.notFound(`${c.label} not found`); return d; };
  const dup = (e: any) => { if (e?.code === 11000) throw new ApiError(409, "DUPLICATE_SLUG", "That slug is already in use"); throw e; };
  const uniqueSlug = async (base: string, excludeId?: unknown) => { let s = base, n = 2; while (await c.model.exists({ slug: s, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) s = `${base}-${n++}`; return s; };

  return {
    list: asyncHandler(async (req, res) => {
      const p = paging(req); const f: Record<string, unknown> = {};
      if (c.hasStatus && req.query.status) { if (!["draft", "published", "archived"].includes(String(req.query.status))) throw ApiError.badRequest("Invalid status"); f.status = req.query.status; }
      if (typeof req.query.q === "string" && req.query.q.trim()) f[c.searchField] = new RegExp(escRe(req.query.q.trim().slice(0, 100)), "i");
      let q = c.model.find(f).sort(c.sort).skip((p.page - 1) * p.limit).limit(p.limit); if (c.populate) q = q.populate(c.populate);
      const [rows, total] = await Promise.all([q.lean(), c.model.countDocuments(f)]); res.json(ok(rows, meta(p, total)));
    }),
    get: asyncHandler(async (req, res) => { let q = c.model.findById(req.params.id); if (c.populate) q = q.populate(c.populate); const d = await q.lean(); if (!d) throw ApiError.notFound(`${c.label} not found`); res.json(ok(d)); }),
    create: asyncHandler(async (req, res) => {
      const b = { ...req.body };
      if (c.slugFrom) { if (b.slug) { if (await c.model.exists({ slug: b.slug })) throw new ApiError(409, "DUPLICATE_SLUG", "That slug is already in use"); } else b.slug = await uniqueSlug(slugify(b[c.slugFrom])); }
      const d = new c.model({ ...b, createdBy: req.auth!.user._id }); c.beforeSave?.(d, true);
      try { await d.save(); } catch (e) { dup(e); }
      await audit(req, `${c.label}.created`, { target: d.id, targetType: c.label }); res.status(201).json(ok(d));
    }),
    update: asyncHandler(async (req, res) => {
      const d = await find(req.params.id); const b = { ...req.body };
      if (b.slug && b.slug !== d.slug) { if (d.publishedAt) throw new ApiError(409, "SLUG_LOCKED", "A slug cannot change once the item has been published, because that would break its public URL"); if (await c.model.exists({ slug: b.slug, _id: { $ne: d._id } })) throw new ApiError(409, "DUPLICATE_SLUG", "That slug is already in use"); }
      for (const k of ["category", "featuredImage"]) if (b[k] === null) b[k] = undefined;
      d.set(b); c.beforeSave?.(d, false); try { await d.save(); } catch (e) { dup(e); }
      await audit(req, `${c.label}.updated`, { target: d.id, targetType: c.label }); res.json(ok(d));
    }),
    setStatus: asyncHandler(async (req, res) => {
      if (!c.hasStatus) throw ApiError.notFound("Not found"); const d = await find(req.params.id); const { status, publishedAt } = req.body;
      d.status = status; if (status === "published") d.publishedAt = publishedAt ? new Date(publishedAt) : d.publishedAt ?? new Date(); // a future date = scheduled; it appears automatically when due
      await d.save(); await audit(req, `${c.label}.${status}`, { target: d.id, targetType: c.label }); res.json(ok(d));
    }),
    remove: asyncHandler(async (req, res) => {
      if (c.canDelete === false) throw ApiError.notFound("Not found"); const d = await find(req.params.id);
      if (c.hasStatus && d.status === "published") throw new ApiError(409, "PUBLISHED", "Archive a published item before deleting it");
      await c.canDeleteCheck?.(d); await d.deleteOne(); await audit(req, `${c.label}.deleted`, { target: String(req.params.id), targetType: c.label }); res.json(ok({ deleted: true }));
    }),
  };
}
