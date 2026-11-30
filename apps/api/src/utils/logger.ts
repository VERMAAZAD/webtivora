import { env } from "../config/env";

type Level = "debug" | "info" | "warn" | "error";
const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const threshold = ORDER[(process.env.LOG_LEVEL as Level) ?? (env.NODE_ENV === "test" ? "error" : "info")] ?? 20;

// Structured JSON in production (one line per event, easy to ship to any log service); readable lines in development.
// NEVER pass passwords, tokens, cookies or request bodies to the logger.
export function log(level: Level, msg: string, fields: Record<string, unknown> = {}) {
  if (ORDER[level] < threshold) return;
  const line = env.isProd ? JSON.stringify({ t: new Date().toISOString(), level, msg, ...fields }) : `[${level}] ${msg}${Object.keys(fields).length ? " " + JSON.stringify(fields) : ""}`;
  (level === "error" ? console.error : level === "warn" ? console.warn : console.log)(line);
}
