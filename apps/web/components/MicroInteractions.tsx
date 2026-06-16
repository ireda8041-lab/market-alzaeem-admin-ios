"use client";

import { useEffect } from "react";

export default function MicroInteractions() {
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest?.("a, button, .btn, [role=button]");
      if (!target) return;
      const el = target as HTMLElement;
      el.style.transition = "transform 0.15s cubic-bezier(0.4, 0, 0.2, 1)";
      el.style.transform = "scale(0.97)";
      const upHandler = () => {
        el.style.transform = "scale(1)";
        el.removeEventListener("mouseup", upHandler);
        el.removeEventListener("mouseleave", upHandler);
      };
      el.addEventListener("mouseup", upHandler);
      el.addEventListener("mouseleave", upHandler);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return null;
}
