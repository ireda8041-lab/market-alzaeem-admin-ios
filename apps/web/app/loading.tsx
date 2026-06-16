export default function RootLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#faf5ee]">
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-amber-300 border-t-amber-600" />
        <p className="text-lg text-gray-600">جاري التحميل...</p>
      </div>
    </div>
  );
}
