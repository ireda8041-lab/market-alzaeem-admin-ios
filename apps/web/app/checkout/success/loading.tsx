export default function CheckoutSuccessLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50" dir="rtl">
      <div className="text-center">
        <span className="inline-block w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
        <p className="mt-4 text-gray-500 text-sm">جاري تحميل تأكيد الطلب...</p>
      </div>
    </div>
  );
}
