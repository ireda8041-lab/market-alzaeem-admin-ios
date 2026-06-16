"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function OrderSuccessError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4" dir="rtl">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 rounded-3xl bg-red-100 flex items-center justify-center mx-auto mb-6">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">حدث خطأ غير متوقع</h1>
        <p className="text-gray-500 mb-2">تمت معالجة طلبك بنجاح على الأرجح.</p>
        <p className="text-gray-400 mb-8 text-sm">إذا استمرت المشكلة، تواصل مع الدعم الفني لتأكيد حالة الطلب.</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button onClick={reset} className="px-8 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-colors shadow-sm">إعادة المحاولة</button>
          <Link href="/orders" className="px-8 py-3 bg-white text-gray-700 rounded-xl font-semibold border border-gray-300 hover:border-emerald-500 transition-colors">طلباتي</Link>
          <Link href="/" className="px-8 py-3 bg-white text-gray-700 rounded-xl font-semibold border border-gray-300 hover:border-emerald-500 transition-colors">الرئيسية</Link>
        </div>
      </div>
    </div>
  );
}
