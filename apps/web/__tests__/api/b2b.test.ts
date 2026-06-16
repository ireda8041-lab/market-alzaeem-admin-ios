// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockB2BProfileFindUnique = vi.hoisted(() => vi.fn());
const mockB2BProfileUpsert = vi.hoisted(() => vi.fn());
const mockUserFindUnique = vi.hoisted(() => vi.fn());
const mockUserUpdate = vi.hoisted(() => vi.fn());
const mockGetAuthUser = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({
  prisma: {
    b2BProfile: { findUnique: mockB2BProfileFindUnique, upsert: mockB2BProfileUpsert },
    user: { findUnique: mockUserFindUnique, update: mockUserUpdate },
  },
}));
vi.mock("@/lib/auth", () => ({ getAuthUser: mockGetAuthUser }));
vi.mock("@/lib/api-response", () => ({
  successResponse: (data: unknown, msg?: string, status = 200) =>
    new Response(JSON.stringify({ success: true, data, message: msg }), { status, headers: { "Content-Type": "application/json" } }),
  errorResponse: (msg: string) =>
    new Response(JSON.stringify({ success: false, error: msg }), { status: 400, headers: { "Content-Type": "application/json" } }),
  unauthorizedResponse: () =>
    new Response(JSON.stringify({ success: false, error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } }),
  validationErrorResponse: (msg: string) =>
    new Response(JSON.stringify({ success: false, error: msg }), { status: 422, headers: { "Content-Type": "application/json" } }),
}));
vi.mock("@/lib/validations", () => ({
  b2bApplicationSchema: {
    safeParse: (data: unknown) => {
      if (data && typeof data === "object" && "companyName" in (data as Record<string, unknown>)) {
        return { success: true, data };
      }
      return { success: false, error: { issues: [{ message: "Company name is required" }] } };
    },
  },
}));

import { GET, POST } from "@/app/api/b2b/route";

function createRequest(url: string, init?: RequestInit) {
  return new Request(url, init);
}

describe("B2B API", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  describe("GET", () => {
    it("returns existing profile", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockB2BProfileFindUnique.mockResolvedValueOnce({
        id: 1,
        userId: 1,
        companyName: "شركة النور",
        commercialRegister: "12345",
        taxNumber: "67890",
        businessType: "retail",
        status: "PENDING",
      });
      mockUserFindUnique.mockResolvedValueOnce({
        isApprovedB2B: false,
        customerType: "B2C",
      });

      const res = await GET(createRequest("http://localhost:3000/api/b2b"));
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.profile.companyName).toBe("شركة النور");
      expect(body.data.isApprovedB2B).toBe(false);
      expect(mockB2BProfileFindUnique).toHaveBeenCalledWith({ where: { userId: 1 } });
    });

    it("handles no profile", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockB2BProfileFindUnique.mockResolvedValueOnce(null);
      mockUserFindUnique.mockResolvedValueOnce({
        isApprovedB2B: false,
        customerType: "B2C",
      });

      const res = await GET(createRequest("http://localhost:3000/api/b2b"));
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.data.profile).toBeNull();
    });

    it("returns unauthorized without auth", async () => {
      mockGetAuthUser.mockResolvedValueOnce(null);

      const res = await GET(createRequest("http://localhost:3000/api/b2b"));

      expect(res.status).toBe(401);
    });

    it("handles database errors", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockB2BProfileFindUnique.mockRejectedValueOnce(new Error("DB error"));

      const res = await GET(createRequest("http://localhost:3000/api/b2b"));

      expect(res.status).toBe(400);
    });
  });

  describe("POST", () => {
    const validApplication = {
      companyName: "شركة النور",
      commercialRegister: "123456",
      taxNumber: "654321",
      businessType: "retail",
    };

    it("creates new B2B application", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockUserUpdate.mockResolvedValueOnce({ id: 1, customerType: "B2B" });
      mockB2BProfileUpsert.mockResolvedValueOnce({
        id: 1,
        userId: 1,
        ...validApplication,
      });

      const res = await POST(
        createRequest("http://localhost:3000/api/b2b", {
          method: "POST",
          body: JSON.stringify(validApplication),
          headers: { "Content-Type": "application/json" },
        }),
      );
      const body = await res.json();

      expect(res.status).toBe(201);
      expect(body.success).toBe(true);
      expect(mockUserUpdate).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 1 }, data: { customerType: "B2B" } }),
      );
      expect(mockB2BProfileUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 1 },
          create: expect.objectContaining({ companyName: "شركة النور" }),
          update: expect.objectContaining({ companyName: "شركة النور" }),
        }),
      );
    });

    it("updates existing profile on resubmit", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockUserUpdate.mockResolvedValueOnce({ id: 1, customerType: "B2B" });
      mockB2BProfileUpsert.mockResolvedValueOnce({
        id: 1,
        userId: 1,
        companyName: "شركة النور المحدودة",
        commercialRegister: "123456",
        taxNumber: "654321",
        businessType: "wholesale",
      });

      const res = await POST(
        createRequest("http://localhost:3000/api/b2b", {
          method: "POST",
          body: JSON.stringify({ ...validApplication, companyName: "شركة النور المحدودة", businessType: "wholesale" }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(201);
      expect(mockB2BProfileUpsert).toHaveBeenCalled();
    });

    it("validates input - missing companyName", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });

      const res = await POST(
        createRequest("http://localhost:3000/api/b2b", {
          method: "POST",
          body: JSON.stringify({ commercialRegister: "123456" }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(422);
    });

    it("returns unauthorized without auth", async () => {
      mockGetAuthUser.mockResolvedValueOnce(null);

      const res = await POST(
        createRequest("http://localhost:3000/api/b2b", {
          method: "POST",
          body: JSON.stringify(validApplication),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(401);
    });

    it("handles database errors", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockUserUpdate.mockRejectedValueOnce(new Error("DB error"));

      const res = await POST(
        createRequest("http://localhost:3000/api/b2b", {
          method: "POST",
          body: JSON.stringify(validApplication),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
    });
  });
});
