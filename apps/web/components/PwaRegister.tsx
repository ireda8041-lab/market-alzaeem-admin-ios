"use client";

import { useEffect, useState } from "react";

export default function PwaRegister() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstall, setShowInstall] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstall(true);
    };

    window.addEventListener("beforeinstallprompt", handler);

    window.addEventListener("appinstalled", () => {
      setShowInstall(false);
      setDeferredPrompt(null);
    });

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  async function handleInstall() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;
    if (result.outcome === "accepted") setShowInstall(false);
    setDeferredPrompt(null);
  }

  if (!showInstall) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 animate-slide-up">
      <div className="bg-white rounded-2xl shadow-xl border p-4 flex items-center gap-3 max-w-sm" style={{ borderColor: "var(--border)" }}>
        <div className="w-10 h-10 rounded-xl bg-brand/10 flex items-center justify-center text-lg shrink-0">📲</div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">ثبّت تطبيق سوق الزعيم</p>
          <p className="text-xs text-text-muted">حمّله على جهازك لتصفح أسرع</p>
        </div>
        <button onClick={handleInstall} className="btn btn-primary btn-sm shrink-0">تثبيت</button>
        <button onClick={() => setShowInstall(false)} className="text-text-muted hover:text-text-secondary text-sm shrink-0">✕</button>
      </div>
    </div>
  );
}
