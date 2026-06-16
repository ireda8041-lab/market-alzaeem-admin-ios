// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  product: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
  },
  $queryRawUnsafe: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

import { GET as listProducts } from "@/app/api/products/route";
import { GET as getProduct } from "@/app/api/products/[id]/route";

function createRequest(url: string) {
  return new NextRequest(url);
}

describe("Products API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/products", () => {
    it("returns paginated products", async () => {
      mockPrisma.product.findMany.mockResolvedValue([
        {
          id: 1,
          name: "Product A",
          slug: "product-a",
          sku: "SKU001",
          price: 100,
          wholesalePrice: 90,
          imageUrl: "/img/product-a.jpg",
          shortDescription: "A product",
          stock: 50,
          isFeatured: false,
          categoryId: 1,
          category: { id: 1, name: "Category 1", slug: "category-1" },
          images: [],
          createdAt: new Date().toISOString(),
        },
        {
          id: 2,
          name: "Product B",
          slug: "product-b",
          sku: "SKU002",
          price: 200,
          wholesalePrice: 180,
          imageUrl: "/img/product-b.jpg",
          shortDescription: "B product",
          stock: 30,
          isFeatured: true,
          categoryId: 2,
          category: { id: 2, name: "Category 2", slug: "category-2" },
          images: [],
          createdAt: new Date().toISOString(),
        },
      ]);
      mockPrisma.product.count.mockResolvedValue(10);

      const req = createRequest("http://localhost:3000/api/products?limit=2&page=1");
      const res = await listProducts(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.products).toHaveLength(2);
      expect(data.data.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 10,
        totalPages: 5,
      });
    });

    it("supports pagination params", async () => {
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      const req = createRequest("http://localhost:3000/api/products?page=3&limit=10");
      const res = await listProducts(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.data.pagination.page).toBe(3);
      expect(data.data.pagination.limit).toBe(10);
    });

    it("returns empty array when no products exist", async () => {
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      const req = createRequest("http://localhost:3000/api/products");
      const res = await listProducts(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.data.products).toEqual([]);
      expect(data.data.pagination.total).toBe(0);
    });

    it("filters by search query", async () => {
      mockPrisma.$queryRawUnsafe
        .mockResolvedValueOnce([{ count: 2n }])
        .mockResolvedValueOnce([]);

      const req = createRequest("http://localhost:3000/api/products?search=milk");
      const res = await listProducts(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.data.products).toBeDefined();
      expect(mockPrisma.$queryRawUnsafe).toHaveBeenCalled();
    });

    it("filters by category", async () => {
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      const req = createRequest("http://localhost:3000/api/products?categoryId=5");
      await listProducts(req);

      const callArgs = mockPrisma.product.findMany.mock.calls[0][0];
      expect(callArgs.where.categoryId).toBe(5);
    });
  });

  describe("GET /api/products/[id]", () => {
    it("returns a product by numeric id", async () => {
      mockPrisma.product.findUnique.mockResolvedValue({
        id: 1,
        name: "Product A",
        slug: "product-a",
        price: 100,
        stock: 50,
        description: "Full description",
        category: { id: 1, name: "Cat", slug: "cat" },
        images: [],
      });
      mockPrisma.product.findMany.mockResolvedValue([]);

      const req = createRequest("http://localhost:3000/api/products/1");
      const res = await getProduct(req, { params: Promise.resolve({ id: "1" }) });
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.product.name).toBe("Product A");
      expect(data.data.related).toEqual([]);
    });

    it("looks up by slug for non-numeric id", async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      const req = createRequest("http://localhost:3000/api/products/some-slug");
      const res = await getProduct(req, { params: Promise.resolve({ id: "some-slug" }) });
      const data = await res.json();

      expect(res.status).toBe(404);
      expect(data.success).toBe(false);
    });

    it("returns 404 for non-existent product", async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      const req = createRequest("http://localhost:3000/api/products/999");
      const res = await getProduct(req, { params: Promise.resolve({ id: "999" }) });
      const data = await res.json();

      expect(res.status).toBe(404);
      expect(data.success).toBe(false);
      expect(data.errorCode).toBe("NOT_FOUND");
    });
  });
});
