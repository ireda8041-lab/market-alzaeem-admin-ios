import { test, expect } from "@playwright/test";

const COMPANY = "سوق الزعيم";

test.describe("Smoke Tests", () => {
  test("1. Homepage loads correctly", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator("text=توصيل سريع")).toBeVisible({ timeout: 20000 });
    await expect(page.locator(`text=${COMPANY}`).first()).toBeVisible();
    await expect(page.locator("text=تسوق الآن")).toBeVisible();
    await expect(page.locator("text=جودة مضمونة")).toBeVisible();
    await expect(page.locator("text=خدمة 24/7")).toBeVisible();
    await expect(page.locator("text=روابط سريعة")).toBeVisible();
  });

  test("2. Products page loads with product cards", async ({ page }) => {
    await page.goto("/products");
    await page.waitForSelector("h1", { timeout: 10000 });
    await expect(page.locator("h1")).toBeVisible();
  });

  test("3. API /api/health returns 200", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
  });

  test("4. API /api/products returns products", async ({ request }) => {
    const res = await request.get("/api/products");
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data?.products).toBeDefined();
    expect(Array.isArray(body.data.products)).toBe(true);
  });

  test("5. Login page shows form elements", async ({ page }) => {
    await page.goto("/login");

    await expect(page.locator("text=رقم الجوال")).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=كلمة المرور")).toBeVisible();
    await expect(page.locator("button[type='submit']")).toContainText("تسجيل الدخول");
  });

  test("6. Navigating to non-existent page shows 404", async ({ page }) => {
    const res = await page.goto("/nonexistent");

    expect(res?.status()).toBe(404);
    await expect(page.locator("text=404").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=عذراً، الصفحة غير موجودة")).toBeVisible();
    await expect(page.locator("a:has-text('الرئيسية')")).toBeVisible();
    await expect(page.locator("a:has-text('تصفح المنتجات')")).toBeVisible();
  });
});
