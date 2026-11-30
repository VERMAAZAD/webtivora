import type { Router } from "express";
import { objectIdSchema } from "@webtivora/shared";
import { ApiError } from "../utils/ApiError";
// Malformed ids are a 404, not a 500 or a Mongo cast error.
export const validateIds = (r: Router, ...names: string[]) => names.forEach((n) => r.param(n, (_q, _s, next, v) => (objectIdSchema.safeParse(v).success ? next() : next(ApiError.notFound("Not found")))));
