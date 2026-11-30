/* Writes docs/openapi.json and docs/api.md from the real route table.  Run: npm run docs:openapi -w @webtivora/api */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
process.env.MONGODB_URI ??= "mongodb://localhost:27017/docs-only"; process.env.JWT_ACCESS_SECRET ??= "docs-only-docs-only-docs-only-docs-only"; // the app is only inspected, never started

async function main() {
const { createApp } = await import("../src/app"); const { buildOpenApi, collectOperations } = await import("../src/services/openapi");
const app = createApp({ corsOrigins: [] }); const spec = buildOpenApi(app); const ops = collectOperations(app).filter((o) => !o.path.endsWith("/openapi.json"));
const docs = join(__dirname, "../../../docs"); mkdirSync(docs, { recursive: true });
writeFileSync(join(docs, "openapi.json"), JSON.stringify(spec, null, 2));
const groups = new Map<string, typeof ops>(); for (const o of ops) { const g = o.path.split("/")[1] ?? "root"; groups.set(g, [...(groups.get(g) ?? []), o]); }
let md = `# API reference\n\nGenerated from the live route table (\`npm run docs:openapi\`). Do not edit by hand. Machine-readable version: [openapi.json](openapi.json).\n\nBase path \`/api/v1\`. Auth is by HTTP-only cookies; unsafe methods on cookie-authenticated routes need the \`x-csrf-token\` header. ${ops.length} operations.\n`;
for (const [g, list] of [...groups].sort()) { md += `\n## ${g}\n\n| Method | Path | Access |\n|---|---|---|\n`; for (const o of list) md += `| ${o.method.toUpperCase()} | \`${o.path}\` | ${[o.auth ? (o.clientOnly ? "client" : "signed in") : "public", ...(o.perms.length ? [o.perms.join(", ")] : [])].join(" · ")} |\n`; }
writeFileSync(join(docs, "api.md"), md); console.log(`Wrote docs/openapi.json and docs/api.md (${ops.length} operations)`);
}
main();
