import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import { v1Router } from "./routes";
import { csrfProtection } from "./middleware/csrf";
import { accessLog, requestId } from "./middleware/observability";
import { errorHandler, notFoundHandler } from "./middleware/error";
import { buildOpenApi } from "./services/openapi";

// Unauthenticated endpoints get a much smaller body limit (defence in depth against memory-exhaustion payloads).
const smallJson = express.json({ limit: "16kb" }), normalJson = express.json({ limit: "100kb" });
const PUBLIC_WRITE = /^\/api\/v1\/(auth|leads\/public)(\/|$)/;

export function createApp(opts: { corsOrigins: string[]; trustProxy?: boolean }) {
  const app = express();
  if (opts.trustProxy) app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(requestId);
  if (process.env.NODE_ENV !== "test" || process.env.LOG_REQUESTS === "true") app.use(accessLog);
  app.use(helmet());
  app.use(cors({ origin: opts.corsOrigins, credentials: true, exposedHeaders: ["Content-Disposition", "X-Request-Id"] }));
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false, skip: (r) => r.path === "/api/v1/live" || r.path === "/api/v1/ready" }));
  app.use((req, res, next) => (PUBLIC_WRITE.test(req.path) ? smallJson : normalJson)(req, res, next));
  app.use(cookieParser());
  app.use(mongoSanitize()); // strips $ and . operators from bodies/params (NoSQL injection)
  app.use("/api/v1", csrfProtection, v1Router);
  // Interactive-docs source. Off in production unless ENABLE_API_DOCS=true.
  if (process.env.NODE_ENV !== "production" || process.env.ENABLE_API_DOCS === "true") app.get("/api/v1/openapi.json", (_req, res) => res.json(buildOpenApi(app)));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
