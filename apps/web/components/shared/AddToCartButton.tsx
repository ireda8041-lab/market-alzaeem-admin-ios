"use client";

import { useState } from "react";
import { getAccessToken } from "@/lib/auth-client";
import { addToGuestCart } from "@/lib/guest-cart";
import { analytics } from "@/lib/analytics";

interface AddToCartButtonProps {
  productId: number;
  name: string;
  price: number;
  imageUrl: string | null;
  slug: string;
  className?: string;
  children?: React.ReactNode;
}

export default function AddToCartButton({ productId, name, price, imageUrl, slug, className = "", children }: AddToCartButtonProps) {
  const [adding, setAdding] = useState(false);

  async function handleAdd() {
    if (adding) return;
    setAdding(true);
    try {
      const token = getAccessToken();
      if (token) {
        const res = await fetch("/api/cart/items", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ productId, quantity: 1 }),
        });
        if (!res.ok) throw new Error("فشل الإضافة");
      } else {
        addToGuestCart({ productId, name, price, imageUrl, quantity: 1, slug });
      }
      analytics.addToCart(String(productId), name, price, 1);
      window.location.href = "/cart";
    } catch {
      window.location.href = "/cart";
    }
    setAdding(false);
  }

  return (
    <button onClick={handleAdd} disabled={adding} aria-busy={adding} className={className}>
      {children || "أضف للسلة"}
    </button>
  );
}
