import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

describe("export utilities", () => {
  beforeEach(() => {
    vi.spyOn(document, "createElement").mockImplementation((tag) => {
      const el = { href: "", download: "", click: vi.fn() };
      if (tag === "a") return el as any;
      return document.createElement(tag);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("exportToCSV handles empty data gracefully", async () => {
    const { exportToCSV } = await import("@/lib/export");
    expect(() => exportToCSV([], "test")).not.toThrow();
  });

  it("exportToCSV creates link and clicks it", async () => {
    const createSpy = vi.spyOn(document, "createElement");
    const clickSpy = vi.fn();
    createSpy.mockReturnValue({ href: "", download: "", click: clickSpy } as any);

    const { exportToCSV } = await import("@/lib/export");
    exportToCSV([{ name: "test", val: "123" }], "export");
    expect(clickSpy).toHaveBeenCalled();
  });
});

describe("printInvoice", () => {
  const mockWin = { document: { write: vi.fn(), close: vi.fn() } };

  beforeEach(() => {
    vi.spyOn(window, "open").mockReturnValue(mockWin as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens print window with order data", async () => {
    const { printInvoice } = await import("@/lib/export");
    const order = {
      orderNumber: "ALZ-1001",
      createdAt: new Date().toISOString(),
      status: "PENDING" as const,
      paymentMethod: "CASH_ON_DELIVERY" as const,
      subtotal: 500,
      discountAmount: 50,
      deliveryFee: 30,
      totalAmount: 480,
      addressToShip: "Test Address",
      customerName: "Test Customer",
      customerPhone: "01000000000",
      customerNote: "Test note",
      items: [{ name: "Product 1", quantity: 2, price: 250, total: 500 }],
    };
    printInvoice(order);
    expect(window.open).toHaveBeenCalledWith("", "_blank", "width=800,height=600");
    expect(mockWin.document.write).toHaveBeenCalledWith(expect.stringContaining("ALZ-1001"));
    expect(mockWin.document.write).toHaveBeenCalledWith(expect.stringContaining("سوق الزعيم"));
  });

  it("handles null window gracefully", async () => {
    vi.spyOn(window, "open").mockReturnValue(null);
    const { printInvoice } = await import("@/lib/export");
    const order = {
      orderNumber: "ALZ-1002",
      createdAt: new Date().toISOString(),
      status: "DELIVERED" as const,
      paymentMethod: "CARD" as const,
      subtotal: 100,
      discountAmount: 0,
      deliveryFee: 20,
      totalAmount: 120,
      addressToShip: "Address",
      customerName: "Name",
      customerPhone: "01111111111",
      items: [{ name: "Item", quantity: 1, price: 100, total: 100 }],
    };
    expect(() => printInvoice(order)).not.toThrow();
  });
});
