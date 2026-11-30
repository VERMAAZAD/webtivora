import { env } from "./config/env";
import { connectDb, disconnectDb } from "./config/db";
import { createApp } from "./app";
import { notifyOverdueInvoices } from "./services/finance";
import { seedDefaults } from "./services/cms";
import { log } from "./utils/logger";

async function main() {
  await connectDb(env.MONGODB_URI);
  log("info", "mongodb_connected");
  await seedDefaults().catch((e) => log("error", "content_seed_failed", { message: e.message })); // fills EMPTY collections only
  const server = createApp({ corsOrigins: env.corsOrigins, trustProxy: env.TRUST_PROXY }).listen(env.PORT, () =>
    log("info", "listening", { port: env.PORT, env: env.NODE_ENV }),
  );
  const tick = () => notifyOverdueInvoices().catch((e) => log("error", "overdue_job_failed", { message: e.message })); tick(); setInterval(tick, 60 * 60 * 1000).unref(); // hourly
  let closing = false;
  const shutdown = (signal: string) => { if (closing) return; closing = true; log("info", "shutting_down", { signal }); const force = setTimeout(() => process.exit(1), 10_000); force.unref(); server.close(async () => { await disconnectDb().catch(() => {}); process.exit(0); }); }; // finish in-flight requests, then close the DB
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}
// A crashed process is restarted by the supervisor (PM2 / Docker). Log it first so the cause is never lost.
process.on("unhandledRejection", (e) => { log("error", "unhandled_rejection", { message: (e as Error)?.message, stack: (e as Error)?.stack }); process.exit(1); });
process.on("uncaughtException", (e) => { log("error", "uncaught_exception", { message: e.message, stack: e.stack }); process.exit(1); });
main().catch((e) => { log("error", "startup_failed", { message: e.message }); process.exit(1); });
