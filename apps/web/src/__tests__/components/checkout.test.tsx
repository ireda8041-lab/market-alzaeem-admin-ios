import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

vi.mock("@/lib/auth-client", () => ({
  getAccessToken: vi.fn(() => "mock-token"),
  authFetch: vi.fn(),
  refreshAccessToken: vi.fn(),
  getStoredUser: vi.fn(() => null),
  getAuthHeaders: vi.fn(() => ({})),
  setSession: vi.fn(),
  clearLocalSession: vi.fn(),
  isAdminRole: vi.fn(() => false),
  logoutSession: vi.fn(),
}));

describe("CheckoutPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("redirects to login when no token", async () => {
    const { getAccessToken } = await import("@/lib/auth-client");
    vi.mocked(getAccessToken).mockReturnValue(null);
    const push = vi.fn();
    vi.mocked(await import("next/navigation")).useRouter.mockReturnValue({ push, replace: vi.fn(), back: vi.fn(), prefetch: vi.fn(), refresh: vi.fn() } as any);

    const CheckoutPage = (await import("@/app/checkout/page")).default;
    render(<CheckoutPage />);
    await waitFor(() => expect(push).toHaveBeenCalledWith("/login?redirect=/checkout"));
  });

  it("shows empty cart message", async () => {
    const { authFetch } = await import("@/lib/auth-client");
    vi.mocked(authFetch).mockImplementation(async (input: any) => {
      const url = String(input);
      if (url.includes("/api/cart")) return { json: () => Promise.resolve({ success: true, data: { items: [], subtotal: 0, total: 0, itemCount: 0 } }) } as Response;
      if (url.includes("/api/addresses")) return { json: () => Promise.resolve({ success: true, data: { addresses: [] } }) } as Response;
      return { json: () => Promise.resolve({ success: false }) } as Response;
    });
    const CheckoutPage = (await import("@/app/checkout/page")).default;
    render(<CheckoutPage />);
    await waitFor(() => expect(screen.getByText("السلة فاضية")).toBeInTheDocument());
  });

  it("shows checkout form with cart items", async () => {
    const { authFetch } = await import("@/lib/auth-client");
    vi.mocked(authFetch).mockImplementation(async (input: any) => {
      const url = String(input);
      if (url.includes("/api/cart")) {
        return { json: () => Promise.resolve({ success: true, data: { items: [{ id: 1, productId: 1, quantity: 2, total: 20, product: { name: "Milk", price: 10, imageUrl: null } }], subtotal: 20, total: 25, discount: 0, deliveryFee: 5, itemCount: 2 } }) } as Response;
      }
      if (url.includes("/api/addresses")) {
        return { json: () => Promise.resolve({ success: true, data: { addresses: [{ id: 1, title: "Home", fullAddress: "Riyadh, Saudi Arabia", city: "Riyadh", area: "Al Olaya", isDefault: true }] } }) } as Response;
      }
      return { json: () => Promise.resolve({ success: false }) } as Response;
    });
    const CheckoutPage = (await import("@/app/checkout/page")).default;
    render(<CheckoutPage />);
    await waitFor(() => {
      expect(screen.getByText("إتمام الشراء")).toBeInTheDocument();
      expect(screen.getByText("Milk")).toBeInTheDocument();
      expect(screen.getAllByText(/25\.00|٢٥٫٠٠/).length).toBeGreaterThan(0);
    });
  });
});
