/* Writes docs/database.md from the real Mongoose models (fields and indexes). Run: npm run docs:database -w @webtivora/api */
process.env.MONGODB_URI ??= "mongodb://localhost:27017/docs-only"; process.env.JWT_ACCESS_SECRET ??= "docs-only-docs-only-docs-only-docs-only";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
async function main() {
  const mongoose = (await import("mongoose")).default;
  for (const f of ["User", "RefreshSession", "ActivityLog", "Lead", "LeadActivity", "Setting", "Client", "Project", "Milestone", "ProjectUpdate", "Task", "Conversation", "Message", "SupportTicket", "Notification", "SEOAudit", "SEOIssue", "Invoice", "Payment", "Counter", "cms"]) await import(`../src/models/${f}`);
  let md = "# Database reference\n\nGenerated from the Mongoose models (`npm run docs:database -w @webtivora/api`). Do not edit by hand. MongoDB, one collection per model. All money is stored as integer minor units with an explicit currency.\n\n";
  md += "| Collection | Model | Fields | Indexes |\n|---|---|---|---|\n";
  const models = mongoose.modelNames().sort().map((n) => mongoose.model(n));
  for (const m of models) md += `| \`${m.collection.name}\` | ${m.modelName} | ${Object.keys(m.schema.paths).filter((p) => !p.startsWith("_") && !p.includes(".$")).length} | ${m.schema.indexes().length + 1} |\n`;
  for (const m of models) {
    md += `\n## ${m.modelName} (\`${m.collection.name}\`)\n\n**Fields:** ${Object.keys(m.schema.paths).filter((p) => !["_id", "__v"].includes(p) && !p.includes(".$")).map((p) => `\`${p}\``).join(", ")}\n\n**Indexes:**\n`;
    md += `- \`_id\` (default)\n`;
    for (const [keys, opts] of m.schema.indexes()) md += `- \`${JSON.stringify(keys)}\`${opts?.unique ? " **unique**" : ""}${opts?.sparse ? " sparse" : ""}${opts?.expireAfterSeconds ? ` TTL ${opts.expireAfterSeconds}s` : ""}\n`;
  }
  md += "\n## Notes\n- **Soft deletion** (`deletedAt`): leads, projects, clients, invoices (drafts only), SEO audits. Queries filter it out. Issued invoices are never deleted.\n- **Referential integrity** is enforced in the application (e.g. a project's client must be active; assignees must be active staff; a payment's currency is taken from its invoice).\n- **Unique business identifiers:** lead reference, invoice number (gapless per year via `counters`), payment reference, ticket reference, blog/case-study/portfolio slugs, user email.\n- **TTL:** refresh sessions (7 days after expiry) and notifications (180 days) expire automatically.\n- Run `npm run db:indexes -w @webtivora/api` after any model change; `tests/indexes.test.ts` fails if a real query would do a full collection scan.\n";
  writeFileSync(join(__dirname, "../../../docs/database.md"), md); console.log(`Wrote docs/database.md (${models.length} collections)`);
}
main();
