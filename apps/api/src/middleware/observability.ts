import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import { log } from "../utils/logger";

declare global { namespace Express { interface Request { id: string } } }

// Correlates a request across logs and error reports. A caller-supplied id is accepted only if it is a safe, short token.
export const requestId: RequestHandler = (req, res, next) => {
  const inbound = req.get("x-request-id"); req.id = inbound && /^[A-Za-z0-9_-]{8,64}$/.test(inbound) ? inbound : randomUUID(); res.setHeader("X-Request-Id", req.id); next();
};
// One access-log line per request: method, path WITHOUT the query string (tokens can appear there), status, duration, user id. No bodies, no cookies, no headers.
export const accessLog: RequestHandler = (req, res, next) => {
  const start = process.hrtime.bigint();
  const path = req.originalUrl.split("?")[0]; // originalUrl keeps the full path (req.path loses the mount prefix inside routers)
  res.on("finish", () => { if (path === "/api/v1/live") return; log(res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info", "request", { id: req.id, method: req.method, path, status: res.statusCode, ms: Math.round(Number(process.hrtime.bigint() - start) / 1e6), user: req.auth?.user.id }); });
  next();
};
