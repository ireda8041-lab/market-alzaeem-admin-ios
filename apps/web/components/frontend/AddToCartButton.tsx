"use client";
import { useState } from "react";

export default function AddToCartButton({ productId, stock }: { productId: number; stock: number }) {
  const [loading, setLoading] = useState(false);

  const addToCart = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      
      if (res.ok) {
        alert("تمت الإضافة للسلة");
      } else {
        alert("فشل الإضافة للسلة");
      }
    } catch (e) {
      alert("حدث خطأ");
    }
    setLoading(false);
  };

  return (
    <button
      onClick={addToCart}
      disabled={loading || stock <= 0}
      className="w-full py-3 rounded-xl bg-primary text-on-primary font-bold hover:opacity-90 disabled:opacity-50"
    >
      {stock <= 0 ? "غير متوفر" : loading ? "جاري الإضافة..." : "أضف للسلة"}
    </button>
  );
}