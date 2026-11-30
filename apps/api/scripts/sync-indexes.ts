/* Creates/updates every collection's indexes (including UNIQUE constraints) from the model definitions.
 * Run on every deploy that changes a model:  npm run db:indexes -w @webtivora/api
 * Safe to re-run. Set AUTO_INDEX=false in production if you prefer index builds to happen here instead of at API start-up. */
import mongoose from "mongoose";
import { env } from "../src/config/env";
import { connectDb, disconnectDb } from "../src/config/db";
import "../src/models/User"; import "../src/models/RefreshSession"; import "../src/models/ActivityLog"; import "../src/models/Lead"; import "../src/models/LeadActivity"; import "../src/models/Setting"; import "../src/models/Client"; import "../src/models/Project"; import "../src/models/Milestone";
import "../src/models/ProjectUpdate"; import "../src/models/Task"; import "../src/models/Conversation"; import "../src/models/Message"; import "../src/models/SupportTicket"; import "../src/models/Notification"; import "../src/models/SEOAudit"; import "../src/models/SEOIssue";
import "../src/models/Invoice"; import "../src/models/Payment"; import "../src/models/Counter"; import "../src/models/cms";

async function main() {
  await connectDb(env.MONGODB_URI);
  for (const name of mongoose.modelNames().sort()) { const m = mongoose.model(name); const dropped = await m.syncIndexes(); console.log(`${name.padEnd(18)} ${(await m.collection.indexes().catch(() => [])).length} indexes${dropped.length ? `  (dropped stale: ${dropped.join(", ")})` : ""}`); }
}
main().catch((e) => { console.error("Index sync failed:", e.message); process.exitCode = 1; }).finally(() => disconnectDb());
