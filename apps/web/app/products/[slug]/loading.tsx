export default function ProductDetailLoading() {
  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="aspect-square bg-gray-200 rounded-2xl animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 bg-gray-200 rounded-lg animate-pulse w-3/4" />
            <div className="h-4 bg-gray-100 rounded animate-pulse w-1/4" />
            <div className="h-6 bg-gray-200 rounded-lg animate-pulse w-1/3 mt-4" />
            <div className="space-y-2 mt-6">
              <div className="h-3 bg-gray-100 rounded animate-pulse" />
              <div className="h-3 bg-gray-100 rounded animate-pulse" />
              <div className="h-3 bg-gray-100 rounded animate-pulse w-2/3" />
            </div>
            <div className="h-12 bg-gray-200 rounded-xl animate-pulse mt-6" />
          </div>
        </div>
      </div>
    </div>
  );
}
