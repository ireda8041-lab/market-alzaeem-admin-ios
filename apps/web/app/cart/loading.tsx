export default function CartLoading() {
  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="h-8 bg-gray-200 rounded-lg animate-pulse w-36 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex items-center gap-4">
                <div className="w-20 h-20 bg-gray-100 rounded-xl animate-pulse shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3" />
                  <div className="h-3 bg-gray-100 rounded animate-pulse w-1/3" />
                </div>
                <div className="h-8 bg-gray-200 rounded-lg animate-pulse w-24" />
                <div className="h-5 bg-gray-200 rounded animate-pulse w-16" />
              </div>
            ))}
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 h-fit">
            <div className="h-6 bg-gray-200 rounded animate-pulse w-28 mb-4" />
            <div className="space-y-3">
              <div className="flex justify-between">
                <div className="h-4 bg-gray-200 rounded animate-pulse w-16" />
                <div className="h-4 bg-gray-200 rounded animate-pulse w-20" />
              </div>
              <div className="flex justify-between">
                <div className="h-4 bg-gray-200 rounded animate-pulse w-20" />
                <div className="h-4 bg-gray-200 rounded animate-pulse w-16" />
              </div>
              <div className="border-t border-gray-100 pt-3 flex justify-between">
                <div className="h-5 bg-gray-200 rounded animate-pulse w-20" />
                <div className="h-5 bg-gray-200 rounded animate-pulse w-24" />
              </div>
              <div className="h-12 bg-gray-200 rounded-xl animate-pulse mt-4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
