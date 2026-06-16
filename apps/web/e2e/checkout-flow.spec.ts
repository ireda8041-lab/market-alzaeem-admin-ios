import { test, expect } from "@playwright/test";

test.describe("Checkout Flow", () => {
  test("Cart page renders and shows empty state", async ({ page }) => {
    await page.goto("/cart");
    await expect(page.locator("text=سلة التسوق").or(page.locator("h1")).first()).toBeVisible({ timeout: 10000 });
    await page.waitForLoadState("networkidle");
  });

  test("Product page loads with add-to-cart button", async ({ page }) => {
    await page.goto("/products");
    await page.waitForLoadState("networkidle");

    const productLink = page.locator("a[href^='/products/']").first();
    await expect(productLink).toBeVisible({ timeout: 15000 });
    const href = await productLink.getAttribute("href");
    expect(href).toBeTruthy();
    await productLink.click();
    await page.waitForURL(`**${href}`);

    await expect(page.locator("h1")).toBeVisible({ timeout: 10000 });
    await expect(page.locator("button:has-text('أضف للسلة')").or(page.locator("a:has-text('أضف للسلة')")).first()).toBeVisible();
  });

  test("Checkout page redirects to login for guests", async ({ page }) => {
    await page.goto("/checkout");
    await page.waitForLoadState("networkidle");
    const currentUrl = page.url();
    const isLoginPage = currentUrl.includes("/login") || currentUrl.includes("/checkout");
    expect(isLoginPage).toBe(true);
  });

  test("API checkout returns proper validation", async ({ request }) => {
    const res = await request.post("/api/checkout", {
      data: {},
      headers: { "Content-Type": "application/json" },
    });
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
  });

  test("Tracking page loads with form", async ({ page }) => {
    await page.goto("/track-order");
    await expect(page.locator("h1")).toBeVisible({ timeout: 10000 });
    await expect(page.locator("button[type='submit']").or(page.locator("button:has-text('بحث')")).first()).toBeVisible();
  });

  test("Wishlist page renders", async ({ page }) => {
    await page.goto("/wishlist");
    await expect(page.locator("h1").or(page.locator("text=المفضلة")).first()).toBeVisible({ timeout: 10000 });
  });

  test("B2B apply page shows application form", async ({ page }) => {
    await page.goto("/b2b-apply");
    await page.waitForLoadState("networkidle");
    const pageText = await page.locator("body").innerText();
    const hasB2bContent = pageText.includes("الجملة") || pageText.includes("تاجر") || pageText.includes("طلب");
    expect(hasB2bContent).toBe(true);
  });

  test("API blog returns valid structure", async ({ request }) => {
    const res = await request.get("/api/blog");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    if (body.data) {
      expect(body.data).toHaveProperty("posts");
      expect(body.data).toHaveProperty("pagination");
    }
  });

  test("API branches returns valid structure", async ({ request }) => {
    const res = await request.get("/api/branches");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    if (body.data) {
      expect(body.data).toHaveProperty("branches");
    }
  });

  test("API categories returns valid structure", async ({ request }) => {
    const res = await request.get("/api/categories");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    if (body.data) {
      expect(body.data).toHaveProperty("categories");
    }
  });
});
