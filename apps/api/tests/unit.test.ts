import { describe, it, expect } from "vitest";
import { passwordSchema, hasPermission, ROLE_RANK, ROLE_PERMISSIONS, isStaff } from "@webtivora/shared";
import { sha256, randomToken, safeEqual, hashPassword, verifyPassword } from "../src/utils/crypto";

describe("password policy", () => {
  it.each(["short1", "alllettersonly", "1234567890123"])("rejects %s", (p) => expect(passwordSchema.safeParse(p).success).toBe(false));
  it("accepts a valid password", () => expect(passwordSchema.safeParse("CorrectHorse42").success).toBe(true));
});
describe("crypto", () => {
  it("hashes passwords with bcrypt, never plain", async () => {
    const h = await hashPassword("CorrectHorse42");
    expect(h).not.toContain("CorrectHorse42");
    expect(h.startsWith("$2")).toBe(true);
    expect(await verifyPassword("CorrectHorse42", h)).toBe(true);
    expect(await verifyPassword("wrong", h)).toBe(false);
  });
  it("tokens are random and hashed deterministically", () => {
    expect(randomToken()).not.toBe(randomToken());
    expect(sha256("a")).toBe(sha256("a"));
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
describe("RBAC matrix", () => {
  it("clients have no staff permissions", () => { expect(ROLE_PERMISSIONS.client).toHaveLength(0); expect(isStaff("client")).toBe(false); });
  it("only admin tiers manage users", () => {
    expect(hasPermission("super_admin", "users:manage")).toBe(true);
    expect(hasPermission("admin", "users:manage")).toBe(true);
    expect(hasPermission("manager", "users:manage")).toBe(false);
    expect(hasPermission("seo_specialist", "invoices:read")).toBe(false);
  });
  it("role ranks are strictly ordered", () => expect(ROLE_RANK.super_admin).toBeGreaterThan(ROLE_RANK.admin));
});
