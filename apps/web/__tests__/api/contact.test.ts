// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockCreate = vi.hoisted(() => vi.fn());
const mockSendEmail = vi.hoisted(() => vi.fn().mockResolvedValue(true));

vi.mock("@/lib/prisma", () => ({ prisma: { contactMessage: { create: mockCreate } } }));

vi.mock("@/lib/email", () => ({ sendEmail: mockSendEmail }));

import { POST } from "@/app/api/contact/route";

describe("Contact API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreate.mockResolvedValue({ id: 1 });
  });

  function createRequest(body: unknown) {
    return new Request("http://localhost:3000/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("accepts valid contact submission", async () => {
    const req = createRequest({ name: "أحمد", phone: "01001234567", email: "ahmed@test.com", subject: "استفسار", message: "مرحباً، لدي استفسار عن منتجاتكم" });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(mockCreate).toHaveBeenCalledWith({
      data: { name: "أحمد", phone: "01001234567", email: "ahmed@test.com", subject: "استفسار", message: expect.stringContaining("استفسار") },
    });
  });

  it("rejects submission without name", async () => {
    const req = createRequest({ message: "رسالة بدون اسم" });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(422);
    expect(body.success).toBe(false);
    expect(body.errors?.some((e: { field: string }) => e.field === "name")).toBe(true);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("rejects submission without message", async () => {
    const req = createRequest({ name: "أحمد", message: "قصير" });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(422);
    expect(body.success).toBe(false);
    expect(body.errors?.some((e: { field: string }) => e.field === "message")).toBe(true);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("rejects invalid email", async () => {
    const req = createRequest({ name: "أحمد", email: "not-an-email", message: "رسالة اختبار طويلة بما يكفي" });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(422);
    expect(body.success).toBe(false);
    expect(body.errors?.some((e: { field: string }) => e.field === "email")).toBe(true);
  });

  it("rejects invalid phone", async () => {
    const req = createRequest({ name: "أحمد", phone: "abc", message: "رسالة اختبار طويلة بما يكفي" });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(422);
    expect(body.success).toBe(false);
    expect(body.errors?.some((e: { field: string }) => e.field === "phone")).toBe(true);
  });

  it("accepts submission with minimal fields", async () => {
    const req = createRequest({ name: "أحمد", message: "رسالة اختبار طويلة بما يكفي لاجتياز التحقق" });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(mockCreate).toHaveBeenCalled();
  });

  it("handles database errors gracefully", async () => {
    mockCreate.mockRejectedValue(new Error("DB error"));
    const req = createRequest({ name: "أحمد", message: "رسالة اختبار طويلة بما يكفي لاجتياز التحقق" });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.success).toBe(false);
  });
});
