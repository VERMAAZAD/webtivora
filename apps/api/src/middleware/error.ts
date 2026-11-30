import type { ErrorRequestHandler, RequestHandler } from "express";
import { ApiError } from "../utils/ApiError";
import { log } from "../utils/logger";

export const notFoundHandler: RequestHandler = (_req, _res, next) => next(ApiError.notFound("Route not found"));

// Never leaks internal errors, stack traces or DB messages to clients. Every response carries the request id so support can find the log line.
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const requestId = req.id;
  const send = (status: number, code: string, message: string, details?: unknown) => res.status(status).json({ success: false, error: { code, message, details, requestId } });
  // Duck-typed: @webtivora/shared may bundle a different copy of zod, which breaks instanceof.
  if (err?.name === "ZodError" && Array.isArray(err.issues)) return send(422, "VALIDATION_ERROR", "Invalid request", err.flatten?.() ?? { issues: err.issues.slice(0, 20).map((i: any) => ({ path: i.path, message: i.message })) });
  if (err instanceof ApiError) return send(err.status, err.code, err.message, err.details);
  // body-parser errors are the CLIENT's fault, not a server fault.
  if (err?.type === "entity.too.large") return send(413, "PAYLOAD_TOO_LARGE", "The request body is too large");
  if (err?.type === "entity.parse.failed" || err?.type === "encoding.unsupported" || err?.type === "charset.unsupported") return send(400, "INVALID_BODY", "The request body could not be read");
  log("error", "unhandled_error", { id: requestId, method: req.method, path: req.path, name: err?.name, message: err?.message, stack: err?.stack });
  send(500, "INTERNAL_ERROR", "Something went wrong");
};
