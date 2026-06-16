// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  product: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
  productImage: {
    deleteMany: vi.fn(),
    createMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ getAuthUser: mockAuthUser }));

const mockCacheDelPattern = vi.hoisted(() => vi.fn());
const mockCacheDel = vi.hoisted(() => vi.fn());
vi.mock("@/lib/cache", () => ({
  cacheDelPattern: mockCacheDelPattern,
  cacheDel: mockCacheDel,
  CACHE_KEYS: { categories: "categories" },
}));

vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));

vi.mock("@/lib/rbac", () => ({
  hasPermission: vi.fn((role: string) => role.includes("ADMIN") || role === "INVENTORY_MANAGER"),
}));

vi.mock("@/lib/notifications", () => ({
  sendLowStockNotification: vi.fn(),
}));

import { GET as listProducts, POST as createProduct } from "@/app/api/admin/products/route";
import { GET as getProduct, PATCH as updateProduct, DELETE as deleteProduct } from "@/app/api/admin/products/[id]/route";

function createRequest(method: string, url: string, body?: unknown, headers?: Record<string, string>) {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
}

const adminUser = {
  id: 1, name: "Admin", phone: "01000000000", role: "ADMIN",
  email: null, customerType: "B2C", isActive: true,
  isApprovedB2B: false, branchId: null,
};

const productFixture = {
  id: 1,
  name: "منتج تجريبي",
  slug: "product-1",
  sku: "SKU-001",
  price: 100,
  stock: 50,
  isActive: true,
  categoryId: 1,
  category: { id: 1, name: "مواد غذائية" },
  images: [],
  inventory: [],
  _count: { orderItems: 5 },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("Admin Products API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/products", () => {
    it("returns paginated products list", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.findMany.mockResolvedValue([productFixture]);
      mockPrisma.product.count.mockResolvedValue(1);

      const res = await listProducts(createRequest("GET", "http://localhost:3000/api/admin/products?page=1&limit=20"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.products).toHaveLength(1);
      expect(json.data.pagination.total).toBe(1);
    });

    it("filters products by search query", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      await listProducts(createRequest("GET", "http://localhost:3000/api/admin/products?search=test"));

      const callArgs = mockPrisma.product.findMany.mock.calls[0][0];
      expect(callArgs.where.OR).toBeDefined();
    });

    it("filters by category", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      await listProducts(createRequest("GET", "http://localhost:3000/api/admin/products?categoryId=1"));

      const callArgs = mockPrisma.product.findMany.mock.calls[0][0];
      expect(callArgs.where.categoryId).toBe(1);
    });

    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await listProducts(createRequest("GET", "http://localhost:3000/api/admin/products"));
      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/admin/products", () => {
    it("creates a product successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.create.mockResolvedValue(productFixture);

      const res = await createProduct(
        createRequest("POST", "http://localhost:3000/api/admin/products", {
          name: "منتج جديد",
          sku: "SKU-002",
          price: 150,
          categoryId: 1,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
      expect(mockCacheDelPattern).toHaveBeenCalledWith("products:*");
    });

    it("returns 401 for non-admin role", async () => {
      mockAuthUser.mockResolvedValue({ ...adminUser, role: "CUSTOMER" });
      const res = await createProduct(
        createRequest("POST", "http://localhost:3000/api/admin/products", {
          name: "منتج", sku: "SKU", price: 100, categoryId: 1,
        })
      );
      expect(res.status).toBe(401);
    });

    it("handles duplicate slug/sku error", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const error = new Error("Unique constraint");
      (error as any).code = "P2002";
      mockPrisma.product.create.mockRejectedValue(error);

      const res = await createProduct(
        createRequest("POST", "http://localhost:3000/api/admin/products", {
          name: "منتج", sku: "SKU-001", price: 100, categoryId: 1,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.errorCode).toBe("DUPLICATE");
    });
  });

  describe("GET /api/admin/products/[id]", () => {
    it("returns product by id", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.findUnique.mockResolvedValue(productFixture);

      const req = createRequest("GET", "http://localhost:3000/api/admin/products/1");
      const res = await getProduct(req, { params: Promise.resolve({ id: "1" }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.product.name).toBe("منتج تجريبي");
    });

    it("returns 404 for non-existent product", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.findUnique.mockResolvedValue(null);

      const req = createRequest("GET", "http://localhost:3000/api/admin/products/999");
      const res = await getProduct(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });
  });

  describe("PATCH /api/admin/products/[id]", () => {
    it("updates product successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.findUnique.mockResolvedValueOnce(productFixture);
      mockPrisma.product.update.mockResolvedValue({ ...productFixture, name: "اسم محدث" });
      mockPrisma.product.findUnique.mockResolvedValueOnce({ ...productFixture, name: "اسم محدث" });

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/products/1", { name: "اسم محدث" });
      const res = await updateProduct(req, { params: Promise.resolve({ id: "1" }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("replaces product images", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.findUnique.mockResolvedValueOnce(productFixture);
      mockPrisma.productImage.deleteMany.mockResolvedValue({ count: 0 });
      mockPrisma.productImage.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.product.update.mockResolvedValue(productFixture);
      mockPrisma.product.findUnique.mockResolvedValueOnce(productFixture);

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/products/1", {
        images: [{ url: "/img1.jpg" }, { url: "/img2.jpg" }],
      });
      const res = await updateProduct(req, { params: Promise.resolve({ id: "1" }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockPrisma.productImage.deleteMany).toHaveBeenCalledWith({ where: { productId: 1 } });
      expect(mockPrisma.productImage.createMany).toHaveBeenCalled();
    });

    it("returns 401 for unauthenticated request", async () => {
      mockAuthUser.mockResolvedValue(null);
      const req = createRequest("PATCH", "http://localhost:3000/api/admin/products/1", { name: "test" });
      const res = await updateProduct(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(401);
    });
  });

  describe("DELETE /api/admin/products/[id]", () => {
    it("soft deletes product by setting isActive to false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.findUnique.mockResolvedValue(productFixture);
      mockPrisma.product.update.mockResolvedValue({ ...productFixture, isActive: false });

      const req = createRequest("DELETE", "http://localhost:3000/api/admin/products/1");
      const res = await deleteProduct(req, { params: Promise.resolve({ id: "1" }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockPrisma.product.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { isActive: false } })
      );
    });

    it("returns 404 for non-existent product", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.findUnique.mockResolvedValue(null);

      const req = createRequest("DELETE", "http://localhost:3000/api/admin/products/999");
      const res = await deleteProduct(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });
  });

  describe("Database error handling", () => {
    it("returns error when product fetch fails", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.findMany.mockRejectedValue(new Error("DB error"));

      const res = await listProducts(createRequest("GET", "http://localhost:3000/api/admin/products"));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });

    it("returns error when product create fails", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.product.create.mockRejectedValue(new Error("DB error"));

      const res = await createProduct(
        createRequest("POST", "http://localhost:3000/api/admin/products", {
          name: "منتج", sku: "SKU", price: 100, categoryId: 1,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });
});
