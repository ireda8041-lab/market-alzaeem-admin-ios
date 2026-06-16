import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

describe("API Integration Tests", () => {
  describe("Products API", () => {
    it("GET /api/products returns paginated products", async () => {
      const res = await fetch(`${BASE_URL}/api/products?limit=5`);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty("products");
      expect(data.data).toHaveProperty("pagination");
      expect(Array.isArray(data.data.products)).toBe(true);
    });

    it("GET /api/products supports search", async () => {
      const res = await fetch(`${BASE_URL}/api/products?search=milk`);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
    });

    it("GET /api/products supports category filter", async () => {
      const res = await fetch(`${BASE_URL}/api/products?categoryId=1`);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
    });

    it("GET /api/products supports featured flag", async () => {
      const res = await fetch(`${BASE_URL}/api/products?featured=true&limit=3`);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  describe("Categories API", () => {
    it("GET /api/categories returns categories", async () => {
      const res = await fetch(`${BASE_URL}/api/categories`);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty("categories");
    });
  });

  describe("Auth API", () => {
    const testPhone = `test-${Date.now()}`;

    it("POST /api/auth/register creates user", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Test User", phone: testPhone, password: "123456" }),
      });
      const data = await res.json();
      expect(res.status).toBe(201);
      expect(data.success).toBe(true);
    });

    it("POST /api/auth/register rejects duplicate phone", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Test User", phone: testPhone, password: "123456" }),
      });
      const data = await res.json();
      expect(data.success).toBe(false);
    });

    it("POST /api/auth/login with valid credentials", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: testPhone, password: "123456" }),
      });
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty("accessToken");
      expect(data.data).toHaveProperty("user");
    });

    it("POST /api/auth/login rejects wrong password", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: testPhone, password: "wrongpassword" }),
      });
      const data = await res.json();
      expect(data.success).toBe(false);
    });

    it("POST /api/auth/forgot-password returns success", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: testPhone }),
      });
      const data = await res.json();
      expect(data.success).toBe(true);
    });
  });

  describe("Orders API", () => {
    it("POST /api/orders requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addressId: 1, paymentMethod: "CASH_ON_DELIVERY" }),
      });
      expect(res.status).toBe(401);
    });

    it("GET /api/orders/track with non-existent order", async () => {
      const res = await fetch(`${BASE_URL}/api/orders/track?orderNumber=NONEXISTENT&phone=01000000000`);
      const data = await res.json();
      expect(res.status).toBe(404);
      expect(data.success).toBe(false);
    });
  });

  describe("Settings API", () => {
    it("GET /api/settings?group=landing returns settings", async () => {
      const res = await fetch(`${BASE_URL}/api/settings?group=landing`);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  describe("Branches API", () => {
    it("GET /api/branches returns branches", async () => {
      const res = await fetch(`${BASE_URL}/api/branches`);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  describe("Blog API", () => {
    it("GET /api/blog returns blog posts", async () => {
      const res = await fetch(`${BASE_URL}/api/blog`);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty("posts");
      expect(data.data).toHaveProperty("pagination");
    });
  });

  describe("B2B API", () => {
    it("GET /api/b2b requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/b2b`);
      expect(res.status).toBe(401);
    });

    it("POST /api/b2b/quotation requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/b2b/quotation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [{ productId: 1, quantity: 10 }] }),
      });
      expect(res.status).toBe(401);
    });
  });

  describe("Wallet API", () => {
    it("GET /api/wallet requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/wallet`);
      expect(res.status).toBe(401);
    });

    it("GET /api/wallet/transactions requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/wallet/transactions`);
      expect(res.status).toBe(401);
    });
  });

  describe("Referral API", () => {
    it("GET /api/referral requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/referral`);
      expect(res.status).toBe(401);
    });

    it("POST /api/referral/apply with invalid code", async () => {
      const res = await fetch(`${BASE_URL}/api/referral/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "INVALID" }),
      });
      const data = await res.json();
      expect(data.success).toBe(false);
    });
  });

  describe("Notifications API", () => {
    it("GET /api/notifications/my requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/notifications/my`);
      expect(res.status).toBe(401);
    });
  });

  describe("Wishlist API", () => {
    it("GET /api/wishlist requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/wishlist`);
      expect(res.status).toBe(401);
    });
  });

  describe("Health API", () => {
    it("GET /api/health returns healthy", async () => {
      const res = await fetch(`${BASE_URL}/api/health`);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.status).toBe("healthy");
    });
  });

  describe("Admin Reports API", () => {
    it("GET /api/admin/reports requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/admin/reports`);
      expect(res.status).toBe(401);
    });
  });

  describe("Admin B2B API", () => {
    it("GET /api/admin/b2b requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/admin/b2b`);
      expect(res.status).toBe(401);
    });
  });

  describe("Delivery Agents API", () => {
    it("GET /api/admin/delivery-agents requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/admin/delivery-agents`);
      expect(res.status).toBe(401);
    });

    it("POST /api/admin/delivery-agents requires auth", async () => {
      const res = await fetch(`${BASE_URL}/api/admin/delivery-agents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Test Agent", phone: `test-agent-${Date.now()}`, password: "123456" }),
      });
      expect(res.status).toBe(401);
    });

    it("GET /api/admin/delivery-agents with valid auth returns agents", async () => {
      const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: "01000000000", password: "admin123" }),
      });
      const loginData = await loginRes.json();
      expect(loginData.success).toBe(true);
      const token = loginData.data.accessToken;

      const res = await fetch(`${BASE_URL}/api/admin/delivery-agents`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty("agents");
      expect(data.data).toHaveProperty("stats");
      expect(Array.isArray(data.data.agents)).toBe(true);
    });
  });
});
