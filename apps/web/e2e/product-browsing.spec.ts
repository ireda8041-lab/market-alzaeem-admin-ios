import { test, expect } from "@playwright/test";

test.describe("Product Browsing", () => {
  test("1. Products page loads and shows product list", async ({ page }) => {
    await page.goto("/products");
    await page.waitForLoadState("networkidle");

    await expect(page.locator("h1").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=كل المنتجات").or(page.locator("text=منتج")).first()).toBeVisible();
    await expect(page.locator("input[type='search']")).toBeVisible();
  });

  test("2. Category filtering works via category tabs", async ({ page }) => {
    await page.goto("/products");
    await page.waitForLoadState("networkidle");

    const categoryTabs = page.locator("a[role='tab']");
    const tabCount = await categoryTabs.count();
    expect(tabCount).toBeGreaterThanOrEqual(1);

    const firstCategory = categoryTabs.nth(1);
    if ((await firstCategory.count()) > 0) {
      const href = await firstCategory.getAttribute("href");
      await firstCategory.click();
      await page.waitForURL("**/products?**");
      expect(page.url()).toContain("category=");
    }
  });

  test("3. Search functionality finds products", async ({ page }) => {
    await page.goto("/products");
    await page.waitForLoadState("networkidle");

    const searchInput = page.locator("input[type='search']").first();
    await expect(searchInput).toBeVisible({ timeout: 10000 });

    await searchInput.fill("طماطم");
    await searchInput.press("Enter");

    await page.waitForLoadState("networkidle");
    expect(page.url()).toContain("search=");
  });

  test("4. Product detail page shows product info and add-to-cart button", async ({ page }) => {
    await page.goto("/products");
    await page.waitForLoadState("networkidle");

    const productLink = page.locator("a[href^='/products/']").first();
    await expect(productLink).toBeVisible({ timeout: 15000 });
    const href = await productLink.getAttribute("href");
    expect(href).toBeTruthy();

    await productLink.click();
    await page.waitForURL(`**${href}`);

    await expect(page.locator("h1")).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=أضف للسلة").first()).toBeVisible();
    await expect(page.locator("text=الرئيسية").first()).toBeVisible();
  });

  test("5. Sort by price changes URL parameter", async ({ page }) => {
    await page.goto("/products");
    await page.waitForLoadState("networkidle");

    const sortSelect = page.locator("select").first();
    await expect(sortSelect).toBeVisible({ timeout: 10000 });

    await sortSelect.selectOption("price_asc");
    await page.waitForLoadState("networkidle");
    expect(page.url()).toContain("sort=price_asc");

    await sortSelect.selectOption("price_desc");
    await page.waitForLoadState("networkidle");
    expect(page.url()).toContain("sort=price_desc");
  });

  test("6. Breadcrumb navigation exists on product detail page", async ({ page }) => {
    await page.goto("/products");
    await page.waitForLoadState("networkidle");

    const productLink = page.locator("a[href^='/products/']").first();
    await expect(productLink).toBeVisible({ timeout: 15000 });
    const href = await productLink.getAttribute("href");
    await productLink.click();
    await page.waitForURL(`**${href}`);

    await expect(page.locator("text=الرئيسية").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=المنتجات").first()).toBeVisible();
  });

  test("7. Empty search shows appropriate message", async ({ page }) => {
    await page.goto("/");
    await page.goto("/products?search=xxxxxxnonexistentxxxxxx");
    await page.waitForLoadState("networkidle");

    await expect(page.locator("text=لا توجد منتجات تطابق بحثك").or(page.locator("text=لا توجد"))).toBeVisible({ timeout: 10000 });
  });

  test("8. Price filter form is present on products page", async ({ page }) => {
    await page.goto("/products");
    await page.waitForLoadState("networkidle");

    const minPriceInput = page.locator("input[name='minPrice']").first();
    const maxPriceInput = page.locator("input[name='maxPrice']").first();
    const filterButton = page.locator("button[type='submit']").filter({ hasText: "تصفية" }).first();

    await expect(minPriceInput).toBeVisible({ timeout: 10000 });
    await expect(maxPriceInput).toBeVisible();
    await expect(filterButton).toBeVisible();
  });
});
