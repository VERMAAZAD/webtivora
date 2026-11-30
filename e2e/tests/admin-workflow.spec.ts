import { test, expect } from "@playwright/test";
import { login } from "./helpers";

// Browser version of the CRM journey. The same business flow is verified headlessly (and RUN) in apps/api/tests/e2e-workflows.test.ts.
test.describe("admin workflow (needs: npm run e2e:seed)", () => {
  test("lead arrives, is qualified and converted to a client", async ({ page }) => {
    const email = `lead+${Date.now()}@brightleaf-e2e.com`;
    await page.goto("/free-seo-audit"); await page.getByLabel("Full name").fill("Lena Lead"); await page.getByLabel("Business email").fill(email); await page.getByLabel("Company name").fill("Brightleaf E2E"); await page.getByLabel("Country").selectOption("Canada"); await page.getByLabel("Main service required").selectOption("local-seo");
    await page.getByLabel(/i agree/i).check(); await page.getByRole("button", { name: /request my free audit/i }).click(); await expect(page.getByText(/WV-\d{4}-/)).toBeVisible();
    await login(page, "admin@e2e.test"); await page.goto("/admin/leads"); await page.getByLabel("Search leads").fill("Lena Lead"); await page.getByRole("link", { name: "Lena Lead" }).first().click();
    await page.getByLabel("Status").selectOption({ label: "Qualified" }); await expect(page.getByText("Saved.")).toBeVisible();
    page.once("dialog", (d) => d.accept()); await page.getByRole("button", { name: "Convert to client" }).click(); await expect(page).toHaveURL(/\/admin\/clients\//); await expect(page.getByRole("heading", { name: "Brightleaf E2E" })).toBeVisible();
  });
  test("the audit log records administrative actions", async ({ page }) => { await login(page, "admin@e2e.test"); await page.goto("/admin/audit-logs"); await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible(); await expect(page.getByText("auth.login").first()).toBeVisible(); });
  test("a draft blog post stays private until published", async ({ page, request }) => {
    await login(page, "admin@e2e.test"); await page.goto("/admin/content/blog"); await page.getByRole("button", { name: "New post" }).click(); const title = `E2E post ${Date.now()}`;
    await page.getByLabel("Title").fill(title); await page.getByLabel(/Article \(Markdown\)/).fill("## Heading\n\nBody text."); await page.getByRole("button", { name: "Create draft" }).click(); await expect(page.getByText("Created as a draft.")).toBeVisible();
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-"); expect((await request.get(`/blog/${slug}`)).status()).toBe(404);
  });
});
