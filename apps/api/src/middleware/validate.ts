import type { RequestHandler } from "express";
import type { ZodTypeAny } from "zod";

export const validate = (schema: ZodTypeAny): RequestHandler => Object.assign(((req, _res, next) => {
  const r = schema.safeParse(req.body);
  if (!r.success) return next(r.error);
  req.body = r.data; // sanitised, typed, unknown keys stripped
  next();
}) as RequestHandler, { __schema: schema }); // schema is attached so the OpenAPI generator can describe the request body
