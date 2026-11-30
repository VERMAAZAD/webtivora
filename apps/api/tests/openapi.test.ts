import { describe, it, expect } from "vitest";
import SwaggerParser from "@apidevtools/swagger-parser";
import request from "supertest";
import { app, ORIGIN } from "./helpers";
import { buildOpenApi, collectOperations } from "../src/services/openapi";

describe("generated OpenAPI spec", () => {
  const spec: any = buildOpenApi(app); const ops = collectOperations(app);
  it("is a valid OpenAPI 3 document", async () => { await expect(SwaggerParser.validate(structuredClone(spec))).resolves.toBeTruthy(); });
  it("documents every registered route (generated, so it cannot drift)", () => { expect(ops.length).toBeGreaterThan(150); const keys = new Set(Object.entries(spec.paths).flatMap(([p, m]: any) => Object.keys(m).map((k) => `${k} ${p}`))); expect(keys.size).toBe(new Set(ops.filter((o) => !o.path.endsWith("/openapi.json")).map((o) => `${o.method} ${o.path.replace(/:(\w+)/g, "{$1}")}`)).size); });
  it("describes request bodies from the real validation schemas", () => {
    const login = spec.paths["/auth/login"].post.requestBody.content["application/json"].schema; expect(Object.keys(login.properties)).toEqual(["email", "password"]); expect(login.required).toEqual(expect.arrayContaining(["email", "password"]));
    expect(spec.paths["/leads/public"].post.requestBody.content["application/json"].schema.properties.consent).toBeTruthy();
  });
  it("marks access requirements correctly", () => {
    expect(spec.paths["/leads/public"].post.security).toBeUndefined(); expect(spec.paths["/auth/login"].post.security).toBeUndefined(); expect(spec.paths["/public/blog"].get.security).toBeUndefined();
    expect(spec.paths["/users"].get["x-permissions"]).toEqual(["users:read"]); expect(spec.paths["/users"].get.security).toEqual([{ cookieAuth: [] }]);
    expect(spec.paths["/invoices"].post["x-permissions"]).toEqual(["invoices:write"]); expect(spec.paths["/invoices"].post.security).toEqual([{ cookieAuth: [], csrfToken: [] }]);
    expect(spec.paths["/portal/overview"].get.description).toMatch(/Client accounts/); expect(spec.paths["/audit-logs"].get["x-permissions"]).toEqual(["audit:read"]);
    expect(spec.paths["/clients/from-lead/{leadId}"].post["x-permissions"]).toEqual(expect.arrayContaining(["clients:write", "leads:write"]));
  });
  it("every route that mutates state with a cookie requires the CSRF scheme", () => { for (const [p, m] of Object.entries<any>(spec.paths)) for (const [k, op] of Object.entries<any>(m)) if (["post", "put", "patch", "delete"].includes(k) && op.security) expect(op.security[0].csrfToken, `${k} ${p}`).toBeDefined(); });
  it("is served in non-production and describes itself", async () => { const r = await request(app).get("/api/v1/openapi.json").set("Origin", ORIGIN); expect(r.status).toBe(200); expect(r.body.info.title).toBe("Webtivora API"); });
});
