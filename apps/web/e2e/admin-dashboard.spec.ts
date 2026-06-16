import { test, expect } from "@playwright/test";

const TOKEN = "e2e-test-admin-token";
const ADMIN_USER = { id: 1, name: "مدير النظام", phone: "01000000000", role: "SUPER_ADMIN" };

test.describe("Admin Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(
      ({ token, user }) => {
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
      },
      { token: TOKEN, user: ADMIN_USER },
    );
  });

  test("1. Admin login page renders correctly with form elements in RTL", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator("text=تسجيل الدخول").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=رقم الجوال")).toBeVisible();
    await expect(page.locator("text=كلمة المرور")).toBeVisible();
    await expect(page.locator("button[type='submit']")).toContainText("تسجيل الدخول");
    const htmlDir = await page.locator("html").getAttribute("dir");
    expect(htmlDir).toBe("rtl");
  });

  test("2. Admin can log in and redirects to dashboard", async ({ page }) => {
    await page.route("**/api/auth/login", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { accessToken: TOKEN, user: ADMIN_USER } }),
      });
    });
    await page.route("**/api/auth/refresh", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: { accessToken: TOKEN } }) });
    });
    await page.route("**/api/admin/dashboard", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            summary: { todaySales: 12500, yesterdaySales: 10200, totalOrders: 156, totalRevenue: 450000, pending: 12, delivering: 8, delivered: 45, newCustomers: 23, lastMonthOrders: 140, lastMonthRevenue: 420000, lastMonthDelivered: 40, lastMonthAvgOrder: 3000 },
            dailySales: [], ordersByStatus: [], ordersByPayment: [], lowStockProducts: [],
          },
        }),
      });
    });

    await page.goto("/login");
    await page.waitForLoadState("networkidle");

    await page.locator("input[type='tel']").fill("01000000000");
    await page.locator("input[type='password']").fill("123456");
    await page.locator("button[type='submit']").click();

    await page.waitForURL("**/dashboard", { timeout: 15000 });
    await expect(page.locator("text=نظرة عامة على المتجر").or(page.locator("text=لوحة التحكم")).first()).toBeVisible({ timeout: 10000 });
  });

  test("3. Dashboard page renders stats cards after login", async ({ page }) => {
    await page.route("**/api/admin/dashboard", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            summary: { todaySales: 12500, yesterdaySales: 10200, totalOrders: 156, totalRevenue: 450000, pending: 12, delivering: 8, delivered: 45, newCustomers: 23, lastMonthOrders: 140, lastMonthRevenue: 420000, lastMonthDelivered: 40, lastMonthAvgOrder: 3000 },
            dailySales: [], ordersByStatus: [], ordersByPayment: [], lowStockProducts: [],
          },
        }),
      });
    });

    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");

    await expect(page.locator("text=نظرة عامة على المتجر").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=مبيعات اليوم").first()).toBeVisible();
    await expect(page.locator("text=طلبات قيد الانتظار").first()).toBeVisible();
    await expect(page.locator("text=طلبات نشطة").first()).toBeVisible();
    await expect(page.locator("text=تم التوصيل").first()).toBeVisible();
    await expect(page.locator("text=إجمالي الإيرادات").first()).toBeVisible();
    await expect(page.locator("text=عملاء جدد").first()).toBeVisible();
    await expect(page.locator("text=متوسط الطلب").first()).toBeVisible();
    await expect(page.locator("text=إجمالي الطلبات").first()).toBeVisible();
  });

  test("4. Navigate to Orders page shows order management", async ({ page }) => {
    await page.route("**/api/admin/orders*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { orders: [], pagination: { totalPages: 1, total: 0 } } }),
      });
    });

    await page.goto("/dashboard/orders");
    await page.waitForLoadState("networkidle");

    await expect(page.locator("text=إدارة المبيعات").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=حالة الطلب").first()).toBeVisible();
    await expect(page.locator("text=طريقة الدفع").first()).toBeVisible();
  });

  test("5. Navigate to Products page shows product management", async ({ page }) => {
    await page.route("**/api/admin/products*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { products: [], pagination: { totalPages: 1, total: 0 } } }),
      });
    });

    await page.goto("/dashboard/products");
    await page.waitForLoadState("networkidle");

    await expect(page.locator("text=إدارة المنتجات").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=إضافة منتج").first()).toBeVisible();
  });

  test("6. Navigate to Categories page shows categories management", async ({ page }) => {
    await page.route("**/api/admin/categories*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { categories: [], pagination: { totalPages: 1, total: 0 } } }),
      });
    });

    await page.goto("/dashboard/categories");
    await page.waitForLoadState("networkidle");

    await expect(page.locator("text=التصنيفات").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=إضافة تصنيف جديد").first()).toBeVisible();
  });

  test("7. Navigate to Users page shows users management", async ({ page }) => {
    await page.route("**/api/admin/users*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { users: [], pagination: { totalPages: 1, total: 0 } } }),
      });
    });

    await page.goto("/dashboard/users");
    await page.waitForLoadState("networkidle");

    await expect(page.locator("text=إدارة المستخدمين").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=إضافة مستخدم جديد").first()).toBeVisible();
  });

  test("8. Logout works correctly and redirects to login", async ({ page }) => {
    await page.route("**/api/admin/dashboard", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            summary: { todaySales: 0, yesterdaySales: 0, totalOrders: 0, totalRevenue: 0, pending: 0, delivering: 0, delivered: 0, newCustomers: 0 },
            dailySales: [], ordersByStatus: [], ordersByPayment: [], lowStockProducts: [],
          },
        }),
      });
    });

    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");

    const logoutBtn = page.locator("button[title='تسجيل الخروج']").first();
    await expect(logoutBtn).toBeVisible({ timeout: 10000 });

    await logoutBtn.click();
    await page.waitForURL("**/login", { timeout: 10000 });

    const token = await page.evaluate(() => localStorage.getItem("token"));
    expect(token).toBeNull();
  });
});
