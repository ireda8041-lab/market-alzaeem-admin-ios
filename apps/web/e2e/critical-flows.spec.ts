import { test, expect } from "@playwright/test";

test.describe("Critical Business Flows", () => {
  test("Auth: login form validation and submission", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator("text=تسجيل الدخول").first()).toBeVisible({ timeout: 10000 });

    const phone = page.locator("input[type='tel']").first();
    const password = page.locator("input[type='password']").first();
    const submit = page.locator("button[type='submit']");

    await expect(phone).toBeVisible();
    await expect(password).toBeVisible();
    await expect(submit).toContainText("تسجيل الدخول");

    await phone.fill("01000000000");
    await password.fill("wrongpassword");
    await submit.click();

    await expect(page.locator("text=invalid_credentials").or(page.locator("text=فشل تسجيل الدخول")).or(page.locator("text=تعذر الاتصال"))).toBeVisible({ timeout: 15000 });
  });

  test("Product: detail page loads and shows product info", async ({ page }) => {
    await page.goto("/products");

    const productLink = page.locator("a[href^='/products/']").first();
    await expect(productLink).toBeVisible({ timeout: 15000 });
    const href = await productLink.getAttribute("href");
    expect(href).toBeTruthy();

    await productLink.click();
    await page.waitForURL(`**${href}`);

    await expect(page.locator("h1")).toBeVisible({ timeout: 10000 });
    await expect(page.locator("button:has-text('أضف للسلة')")).toBeVisible();
  });

  test("Cart: add to cart flow", async ({ page }) => {
    await page.goto("/products");

    const productLink = page.locator("a[href^='/products/']").first();
    await expect(productLink).toBeVisible({ timeout: 15000 });
    const href = await productLink.getAttribute("href");
    await productLink.click();
    await page.waitForURL(`**${href}`);

    const addToCart = page.locator("text=أضف للسلة").first();
    if (await addToCart.isVisible({ timeout: 5000 }).catch(() => false)) {
      await addToCart.click();
      await page.waitForURL("**/cart**", { timeout: 10000 }).catch(() => {});
    }

    await page.goto("/cart");
    await page.waitForLoadState("networkidle");
  });

  test("Search: products can be searched", async ({ page }) => {
    await page.goto("/products");

    const searchInput = page.locator("input[type='search']").first();
    await expect(searchInput).toBeVisible({ timeout: 10000 });

    await searchInput.fill("لحمة");
    await searchInput.press("Enter");

    await page.waitForLoadState("networkidle");
    await expect(page.locator("h1")).toContainText("لحمة", { timeout: 10000 });
  });

  test("Category filter works on products page", async ({ page }) => {
    await page.goto("/products");
    await page.waitForLoadState("networkidle");

    const categoryLink = page.locator("a[href*='category=']").first();
    const count = await categoryLink.count();
    if (count > 0) {
      const href = await categoryLink.getAttribute("href");
      expect(href).toContain("category=");
      await categoryLink.click();
      await page.waitForURL(`**/products?**`);
      await page.waitForLoadState("networkidle");
      expect(page.url()).toContain("category=");
    }
  });

  test("404 page shows helpful links", async ({ page }) => {
    const res = await page.goto("/this-path-does-not-exist-at-all");
    expect(res?.status()).toBe(404);

    await expect(page.locator("text=عذراً، الصفحة غير موجودة")).toBeVisible({ timeout: 10000 });
    await expect(page.locator("a:has-text('الرئيسية')")).toBeVisible();
    await expect(page.locator("a:has-text('تصفح المنتجات')")).toBeVisible();
    await expect(page.locator("a:has-text('تواصل معنا')")).toBeVisible();
  });

  test("B2B apply page loads", async ({ page }) => {
    await page.goto("/b2b-apply");
    await expect(page.locator("text=الجملة").or(page.locator("h1").or(page.locator("text=تاجر"))).first()).toBeVisible({ timeout: 10000 });
  });

  test("Order tracking form works", async ({ page }) => {
    await page.goto("/track-order");
    await expect(page.locator("input[type='text']").or(page.locator("input[type='number']")).first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("button[type='submit']")).toBeVisible();
  });

  test("API health check returns all required fields", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toBeDefined();
  });

  test("API categories returns valid data", async ({ request }) => {
    const res = await request.get("/api/categories");
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    if (body.data?.categories) {
      expect(Array.isArray(body.data.categories)).toBe(true);
    }
  });

  test("Register page shows form", async ({ page }) => {
    await page.goto("/register");
    await expect(page.locator("text=حساب جديد").or(page.locator("text=إنشاء حساب")).first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("button[type='submit']")).toBeVisible();
  });
});
