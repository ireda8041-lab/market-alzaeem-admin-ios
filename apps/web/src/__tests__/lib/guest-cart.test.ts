import { describe, it, expect, beforeEach } from "vitest";
import {
  getGuestCart,
  addToGuestCart,
  removeFromGuestCart,
  updateGuestCartQuantity,
  clearGuestCart,
  getGuestCartCount,
} from "@/lib/guest-cart";

const mockItem = { productId: 1, name: "منتج اختبار", price: 100, imageUrl: null, quantity: 1, slug: "test-product" };

describe("guest-cart", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns empty array for new cart", () => {
    expect(getGuestCart()).toEqual([]);
  });

  it("returns 0 count for empty cart", () => {
    expect(getGuestCartCount()).toBe(0);
  });

  it("adds item to cart", () => {
    addToGuestCart(mockItem);
    const cart = getGuestCart();
    expect(cart).toHaveLength(1);
    expect(cart[0]).toMatchObject({ productId: 1, quantity: 1 });
  });

  it("increments quantity for existing item", () => {
    addToGuestCart(mockItem);
    addToGuestCart({ ...mockItem, quantity: 2 });
    const cart = getGuestCart();
    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(3);
  });

  it("adds different products separately", () => {
    addToGuestCart(mockItem);
    addToGuestCart({ ...mockItem, productId: 2, name: "منتج آخر" });
    expect(getGuestCart()).toHaveLength(2);
  });

  it("removes item from cart", () => {
    addToGuestCart(mockItem);
    addToGuestCart({ ...mockItem, productId: 2 });
    removeFromGuestCart(1);
    const cart = getGuestCart();
    expect(cart).toHaveLength(1);
    expect(cart[0].productId).toBe(2);
  });

  it("updates quantity", () => {
    addToGuestCart(mockItem);
    updateGuestCartQuantity(1, 5);
    expect(getGuestCart()[0].quantity).toBe(5);
  });

  it("removes item when quantity set to 0", () => {
    addToGuestCart(mockItem);
    updateGuestCartQuantity(1, 0);
    expect(getGuestCart()).toHaveLength(0);
  });

  it("clears entire cart", () => {
    addToGuestCart(mockItem);
    clearGuestCart();
    expect(getGuestCart()).toEqual([]);
  });

  it("returns correct count", () => {
    addToGuestCart(mockItem);
    addToGuestCart({ ...mockItem, productId: 2, quantity: 3 });
    expect(getGuestCartCount()).toBe(4);
  });

  it("handles corrupted localStorage gracefully", () => {
    localStorage.setItem("guest_cart", "{invalid json}");
    expect(getGuestCart()).toEqual([]);
  });
});
