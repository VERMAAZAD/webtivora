import { z } from "zod";
import { authenticate } from "../middleware/auth";
import { clientScope } from "../middleware/clientScope";

type Op = { method: string; path: string; auth: boolean; clientOnly: boolean; perms: string[]; body?: unknown };
const mountOf = (layer: any): string => layer.regexp?.fast_slash ? "" : layer.regexp.source.replace("^\\", "").replace("\\/?(?=\\/|$)", "").replace(/\\\//g, "/");

// Walks the REAL Express route table, so the documentation can never drift from the code. Auth/permission context accumulates in stack order.
function walk(stack: any[], prefix: string, ctx: { auth: boolean; clientOnly: boolean; perms: string[] }, out: Op[]) {
  const local = { ...ctx, perms: [...ctx.perms] };
  for (const l of stack) {
    if (l.route) {
      const handlers = l.route.stack.map((x: any) => x.handle); const rc = { ...local, perms: [...local.perms] };
      for (const h of handlers) { if (h === authenticate) rc.auth = true; if (h === clientScope) rc.clientOnly = true; if (h.__perms) rc.perms.push(...h.__perms); }
      const body = handlers.find((h: any) => h.__schema)?.__schema;
      for (const m of Object.keys(l.route.methods)) out.push({ method: m, path: (prefix + l.route.path).replace(/\/+$/, "") || "/", auth: rc.auth, clientOnly: rc.clientOnly, perms: [...new Set(rc.perms)], body });
    } else if (l.name === "router" && l.handle?.stack) walk(l.handle.stack, prefix + mountOf(l), local, out);
    else if (l.handle === authenticate) local.auth = true;
    else if (l.handle === clientScope) local.clientOnly = true;
    else if (l.handle?.__perms) local.perms.push(...l.handle.__perms);
  }
}
export function collectOperations(app: any): Op[] {
  const out: Op[] = []; for (const l of app._router.stack) if (l.name === "router" && l.handle?.stack) walk(l.handle.stack, mountOf(l), { auth: false, clientOnly: false, perms: [] }, out);
  return out.map((o) => ({ ...o, path: o.path.replace(/^\/api\/v1/, "") || "/" })); // paths are relative to the /api/v1 server URL
}
const strip = (x: any): any => (Array.isArray(x) ? x.map(strip) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== "$schema").map(([k, v]) => [k, strip(v)])) : x);
const toSchema = (s: unknown) => { try { return strip(z.toJSONSchema(s as z.ZodType, { io: "input", unrepresentable: "any" })); } catch { return { type: "object" }; } };

export function buildOpenApi(app: any, server = "/api/v1") {
  const paths: Record<string, any> = {}; const ops = collectOperations(app).filter((o) => !o.path.endsWith("/openapi.json"));
  for (const o of ops) {
    const oaPath = o.path.replace(/:(\w+)/g, "{$1}"); const params = [...o.path.matchAll(/:(\w+)/g)].map((m) => ({ name: m[1], in: "path", required: true, schema: { type: "string" } }));
    const unsafe = ["post", "put", "patch", "delete"].includes(o.method);
    (paths[oaPath] ??= {})[o.method] = {
      tags: [o.path.split("/")[1] ?? "root"], summary: `${o.method.toUpperCase()} ${oaPath}`,
      description: [o.auth ? "Requires a signed-in user." : "Public.", o.clientOnly ? "Client accounts linked to an active company only." : "", o.perms.length ? `Requires permission: ${o.perms.join(", ")}.` : ""].filter(Boolean).join(" "),
      "x-permissions": o.perms, ...(params.length ? { parameters: params } : {}),
      ...(o.auth ? { security: [unsafe ? { cookieAuth: [], csrfToken: [] } : { cookieAuth: [] }] } : {}),
      ...(o.body ? { requestBody: { required: true, content: { "application/json": { schema: toSchema(o.body) } } } } : {}),
      responses: { 200: { description: "Success", content: { "application/json": { schema: { $ref: "#/components/schemas/Success" } } } }, ...(o.body ? { 422: { $ref: "#/components/responses/ValidationError" } } : {}), ...(o.auth ? { 401: { $ref: "#/components/responses/Unauthenticated" }, 403: { $ref: "#/components/responses/Forbidden" } } : {}), 404: { $ref: "#/components/responses/NotFound" } },
    };
  }
  const err = (d: string) => ({ description: d, content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } });
  return {
    openapi: "3.1.0", info: { title: "Webtivora API", version: "0.1.0", description: "Generated from the live route table. Authentication uses HTTP-only cookies; unsafe methods on cookie-authenticated routes also need the x-csrf-token header. Responses are wrapped as { success, data, meta? }. Detailed response bodies are not described yet." },
    servers: [{ url: server }], paths,
    components: {
      securitySchemes: { cookieAuth: { type: "apiKey", in: "cookie", name: "wv_at" }, csrfToken: { type: "apiKey", in: "header", name: "x-csrf-token", description: "Value returned as csrfToken by /auth/login, /auth/refresh and /auth/me" } },
      schemas: { Success: { type: "object", properties: { success: { type: "boolean", enum: [true] }, data: {}, meta: { type: "object" } }, required: ["success"] }, Error: { type: "object", properties: { success: { type: "boolean", enum: [false] }, error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" }, details: {}, requestId: { type: "string" } }, required: ["code", "message"] } }, required: ["success", "error"] } },
      responses: { ValidationError: err("Validation failed (422)"), Unauthenticated: err("Not signed in (401)"), Forbidden: err("Missing permission or CSRF token (403)"), NotFound: err("Not found (404)") },
    },
  };
}
