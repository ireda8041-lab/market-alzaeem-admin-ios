"use client";

const GUEST_CART_KEY = "guest_cart";

export interface GuestCartItem {
  productId: number;
  name: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
  slug: string;
}

export function getGuestCart(): GuestCartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveGuestCart(items: GuestCartItem[]) {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
}

export function addToGuestCart(item: GuestCartItem) {
  const cart = getGuestCart();
  const existing = cart.find((i) => i.productId === item.productId);
  if (existing) {
    existing.quantity += item.quantity;
  } else {
    cart.push(item);
  }
  saveGuestCart(cart);
  return cart.length;
}

export function removeFromGuestCart(productId: number) {
  const cart = getGuestCart().filter((i) => i.productId !== productId);
  saveGuestCart(cart);
  return cart;
}

export function updateGuestCartQuantity(productId: number, quantity: number) {
  const cart = getGuestCart();
  const item = cart.find((i) => i.productId === productId);
  if (item) {
    if (quantity <= 0) return removeFromGuestCart(productId);
    item.quantity = quantity;
  }
  saveGuestCart(cart);
  return cart;
}

export function clearGuestCart() {
  localStorage.removeItem(GUEST_CART_KEY);
}

export function getGuestCartCount(): number {
  return getGuestCart().reduce((sum, i) => sum + i.quantity, 0);
}
