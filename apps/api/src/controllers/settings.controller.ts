import { asyncHandler } from "../utils/asyncHandler";
import { audit } from "../utils/audit";
import { ok } from "../utils/http";
import { Setting } from "../models/Setting";
import { loadSite } from "./public.controller";

export const getSite = asyncHandler(async (_req, res) => res.json(ok(await loadSite())));
export const putSite = asyncHandler(async (req, res) => {
  const value = { ...(await loadSite()), ...req.body };
  await Setting.findOneAndUpdate({ key: "site_settings" }, { value, updatedBy: req.auth!.user._id }, { upsert: true });
  await audit(req, "settings.site_updated", { meta: { fields: Object.keys(req.body) } }); res.json(ok(value));
});
