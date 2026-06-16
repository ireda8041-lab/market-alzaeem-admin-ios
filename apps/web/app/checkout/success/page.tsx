"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckIcon, PackageIcon } from "@/components/ui/icons";
import { analytics } from "@/lib/analytics";

function OrderSuccessContent() {
  const params = useSearchParams();
  const orderNumber = params.get("order") || "";

  useEffect(() => {
    if (orderNumber) analytics.purchase(orderNumber, 0, 0);
  }, [orderNumber]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4" dir="rtl">
      <div className="max-w-md w-full text-center">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckIcon size={40} className="text-emerald-600" />
        </div>
        <h1 className="text-3xl font-extrabold text-gray-900 mb-3">تم تأكيد الطلب!</h1>
        <p className="text-gray-500 text-lg mb-2">طلبك اتسجل بنجاح</p>
        {orderNumber && (
          <p className="text-xl font-bold text-emerald-700 mb-8 font-mono" dir="ltr">#{orderNumber}</p>
        )}
        <p className="text-sm text-gray-400 mb-8">هتصلك إشعارات بحالة طلبك</p>
        <div className="space-y-3">
          <Link href="/track-order" className="flex items-center justify-center gap-2 w-full py-3 bg-white border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:border-emerald-300 transition-colors">
            <PackageIcon size={20} /> تتبع الطلب
          </Link>
          <Link href="/" className="block w-full py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-colors">
            استمرار التسوق
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-gray-50"><p className="text-gray-400">جاري التحميل...</p></div>}>
      <OrderSuccessContent />
    </Suspense>
  );
}
