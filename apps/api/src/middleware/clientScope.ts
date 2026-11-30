import type { RequestHandler } from "express";
import { Client } from "../models/Client";
import { ApiError } from "../utils/ApiError";

/** Gate for every /portal route. The company id comes ONLY from the authenticated user record, never from the request. */
export const clientScope: RequestHandler = async (req, _res, next) => {
  try {
    const u = req.auth!.user;
    if (u.role !== "client") throw new ApiError(403, "FORBIDDEN", "This area is for client accounts");
    if (!u.client) throw new ApiError(403, "NO_COMPANY", "Your account is not linked to a company yet. Please contact Webtivora.");
    const c = await Client.findOne({ _id: u.client, status: "active", deletedAt: null }).select("_id");
    if (!c) throw new ApiError(403, "COMPANY_INACTIVE", "Your company account is not active. Please contact Webtivora.");
    req.clientId = c._id;
    next();
  } catch (e) { next(e); }
};
