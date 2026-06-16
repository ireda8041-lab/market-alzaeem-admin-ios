"use client";

import { useEffect } from "react";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6" dir="rtl">
      <div className="text-center space-y-4 max-w-md">
        <div className="w-16 h-16 mx-auto rounded-full bg-danger-light flex items-center justify-center">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-danger"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <h2 className="text-xl font-bold text-text-primary">حدث خطأ غير متوقع</h2>
        <p className="text-on-surface-variant text-sm">نأسف لهذا الخطأ. حاول مرة أخرى أو تواصل مع الدعم الفني.</p>
        <button onClick={reset} className="btn btn-primary">إعادة المحاولة</button>
      </div>
    </div>
  );
}
