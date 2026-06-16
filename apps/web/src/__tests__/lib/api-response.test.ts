import { describe, it, expect } from "vitest";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
  validationErrorResponse,
  serverErrorResponse,
} from "@/lib/api-response";

describe("api-response helpers", () => {
  it("successResponse returns 200 with correct structure", async () => {
    const res = successResponse({ id: 1 }, "Created");
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json).toEqual({ success: true, message: "Created", data: { id: 1 } });
  });

  it("successResponse accepts custom status code", async () => {
    const res = successResponse({ id: 1 }, "Created", 201);
    expect(res.status).toBe(201);
  });

  it("successResponse defaults message", async () => {
    const res = successResponse({ id: 1 });
    const json = await res.json();
    expect(json.message).toBe("Operation completed successfully");
  });

  it("errorResponse returns 400 with correct structure", async () => {
    const res = errorResponse("Something broke");
    const json = await res.json();
    expect(res.status).toBe(400);
    expect(json).toEqual({ success: false, message: "Something broke", errorCode: "INTERNAL_ERROR" });
  });

  it("errorResponse accepts custom code and status", async () => {
    const res = errorResponse("Not found", "NOT_FOUND", 404);
    const json = await res.json();
    expect(res.status).toBe(404);
    expect(json.errorCode).toBe("NOT_FOUND");
  });

  it("unauthorizedResponse returns 401", async () => {
    const res = unauthorizedResponse();
    const json = await res.json();
    expect(res.status).toBe(401);
    expect(json.success).toBe(false);
  });

  it("unauthorizedResponse accepts custom message", async () => {
    const res = unauthorizedResponse("Token expired");
    const json = await res.json();
    expect(json.message).toBe("Token expired");
  });

  it("forbiddenResponse returns 403", async () => {
    const res = forbiddenResponse();
    expect(res.status).toBe(403);
  });

  it("notFoundResponse returns 404", async () => {
    const res = notFoundResponse("Product not found");
    const json = await res.json();
    expect(res.status).toBe(404);
    expect(json.message).toBe("Product not found");
  });

  it("validationErrorResponse returns 422", async () => {
    const issues = [{ message: "Required", path: ["name"] }];
    const res = validationErrorResponse("Invalid input", issues);
    const json = await res.json();
    expect(res.status).toBe(422);
    expect(json.errorCode).toBe("VALIDATION_ERROR");
    expect(json.errors).toEqual(issues);
  });

  it("serverErrorResponse returns 500", async () => {
    const res = serverErrorResponse();
    const json = await res.json();
    expect(res.status).toBe(500);
    expect(json.message).toBe("Internal server error");
  });
});
