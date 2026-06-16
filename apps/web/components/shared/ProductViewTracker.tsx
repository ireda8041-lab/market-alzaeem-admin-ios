"use client";

import { useEffect } from "react";
import { analytics } from "@/lib/analytics";

export default function ProductViewTracker({ productId, productName, price }: { productId: number; productName: string; price: number }) {
  useEffect(() => {
    analytics.viewProduct(String(productId), productName, price);
  }, [productId, productName, price]);
  return null;
}
