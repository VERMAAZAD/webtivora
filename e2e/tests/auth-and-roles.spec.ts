import { test, expect } from "@playwright/test";
import { login, logout } from "./helpers";

test.describe("authentication and role-based access (needs: npm run e2e:seed)", () => {
  test("a wrong password shows one generic error", async ({ page }) => { await login(page, "admin@e2e.test", "wrong-password-123"); await expect(page.getByRole("alert")).toContainText("Invalid email or password"); await expect(page).toHaveURL(/\/login/); });
  test("anonymous visitors are sent to the login page from private areas", async ({ page }) => { for (const p of ["/admin", "/dashboard", "/admin/leads"]) { await page.goto(p); await expect(page).toHaveURL(/\/login/); } });
  test("an admin signs in to the admin area, sees the full menu, and signs out", async ({ page }) => {
    await login(page, "admin@e2e.test"); await expect(page).toHaveURL(/\/admin/); const nav = page.getByRole("navigation", { name: "Admin navigation" });
    for (const l of ["Leads", "Invoices", "Website content", "Audit log"]) await expect(nav.getByRole("link", { name: l })).toBeVisible(); await logout(page);
  });
  test("a manager does not see content, settings or the audit log", async ({ page }) => {
    await login(page, "manager@e2e.test"); const nav = page.getByRole("navigation", { name: "Admin navigation" }); await expect(nav.getByRole("link", { name: "Leads" })).toBeVisible();
    for (const l of ["Website content", "Settings", "Audit log"]) await expect(nav.getByRole("link", { name: l })).toHaveCount(0);
  });
  test("a client is kept out of the admin area and lands in their portal", async ({ page }) => { await login(page, "client@e2e.test"); await expect(page).toHaveURL(/\/dashboard/); await page.goto("/admin"); await expect(page).toHaveURL(/\/dashboard/); });
  test("a signed-out session cannot reuse the page after logout", async ({ page }) => { await login(page, "admin@e2e.test"); await logout(page); await page.goto("/admin"); await expect(page).toHaveURL(/\/login/); });
});
