import { test, expect } from "@playwright/test";
import { login } from "./helpers";

test.describe("client portal (needs: npm run e2e:seed)", () => {
  test("a client sees only their own project and the portal sections", async ({ page }) => {
    await login(page, "client@e2e.test"); await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
    await page.getByRole("link", { name: "My projects" }).click(); await expect(page.getByText("E2E Seeded Project")).toBeVisible();
    for (const [link, heading] of [["SEO reports", /seo reports/i], ["Invoices", /invoices/i], ["Messages", /messages/i], ["Support", /support/i], ["Settings", /account settings/i]] as const) { await page.getByRole("link", { name: link }).click(); await expect(page.getByRole("heading", { name: heading }).first()).toBeVisible(); }
  });
  test("a client can open a support ticket and see it listed", async ({ page }) => {
    await login(page, "client@e2e.test"); await page.getByRole("link", { name: "Support" }).click(); const subject = `E2E ticket ${Date.now()}`;
    await page.getByLabel("Subject").fill(subject); await page.getByLabel("How can we help?").fill("This ticket was created by the browser test."); await page.getByRole("button", { name: "Submit" }).click(); await expect(page.getByText("Ticket created.")).toBeVisible(); await expect(page.getByRole("button", { name: new RegExp(subject) })).toBeVisible();
  });
  test("a client cannot reach another company's data by guessing a URL", async ({ page }) => { await login(page, "client@e2e.test"); await page.goto("/dashboard/projects/6afd7654cf09af3895e3414c"); await expect(page.getByText(/project not found/i)).toBeVisible(); });
});
