"use client";

import { useEffect } from "react";
import { analytics } from "@/lib/analytics";

export default function SearchTracker({ query, count }: { query: string; count: number }) {
  useEffect(() => {
    if (query) analytics.search(query, count);
  }, [query, count]);
  return null;
}
