import { test, expect } from "@playwright/test";

test.describe("public website", () => {
  test("homepage has the headline, primary calls to action and working navigation", async ({ page }) => {
    await page.goto("/"); await expect(page.getByRole("heading", { level: 1 })).toContainText("Your Website Deserves to Be Found");
    await expect(page.getByRole("button", { name: /Start Free Website Audit/ }).first()).toBeVisible(); await page.getByRole("link", { name: "Explore Our Tools" }).click(); await expect(page).toHaveURL(/\/services$/);
  });
  test("every service page loads with its own heading", async ({ page }) => {
    for (const slug of ["technical-seo", "on-page-seo", "off-page-seo", "local-seo", "geo-aeo", "website-development", "vps-hosting", "website-management"]) { const r = await page.goto(`/services/${slug}`); expect(r?.status(), slug).toBe(200); await expect(page.getByRole("heading", { level: 1 })).toBeVisible(); }
  });
  test("an unknown page shows the 404 page", async ({ page }) => { const r = await page.goto("/definitely-not-a-page"); expect(r?.status()).toBe(404); await expect(page.getByRole("heading", { name: /page not found/i })).toBeVisible(); });
  test("the free audit form validates, then creates a lead and shows a reference", async ({ page }) => {
    await page.goto("/free-seo-audit"); await page.getByRole("button", { name: /request my free audit/i }).click();
    await expect(page.getByText("Enter your full name")).toBeVisible(); await expect(page.getByText(/agree to be contacted/i)).toBeVisible();
    await page.getByLabel("Full name").fill("Pat Playwright"); await page.getByLabel("Business email").fill(`pat+${Date.now()}@example.com`); await page.getByLabel("Country").selectOption("Canada"); await page.getByLabel("Main service required").selectOption("technical-seo");
    await page.getByLabel(/i agree/i).check(); await page.getByRole("button", { name: /request my free audit/i }).click(); await expect(page.getByText(/WV-\d{4}-[A-Z0-9]{6}/)).toBeVisible();
  });
  test("the mobile menu opens and navigates", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile project only"); await page.goto("/"); await page.getByRole("button", { name: "Open menu" }).click(); await page.getByRole("link", { name: "Pricing" }).click(); await expect(page).toHaveURL(/\/pricing$/);
  });
  test("robots.txt blocks private areas and the sitemap lists the pages", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text(); expect(robots).toMatch(/Disallow: \/admin/); expect(robots).toMatch(/Disallow: \/dashboard/); expect(robots).toMatch(/Sitemap:/);
    expect(await (await request.get("/sitemap.xml")).text()).toContain("/services/technical-seo");
  });
  test("private areas are marked noindex", async ({ page }) => { await page.goto("/login"); await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/); });
});
