export default function OrdersLoading() {
  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="h-8 bg-gray-200 rounded-lg animate-pulse w-36 mb-6" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="space-y-2">
                  <div className="h-5 bg-gray-200 rounded animate-pulse w-32" />
                  <div className="h-3 bg-gray-100 rounded animate-pulse w-24" />
                </div>
                <div className="h-6 bg-gray-200 rounded-full animate-pulse w-20" />
              </div>
              <div className="flex gap-4">
                {[1, 2, 3].map((j) => (
                  <div key={j} className="w-12 h-12 bg-gray-100 rounded-lg animate-pulse" />
                ))}
              </div>
              <div className="flex justify-between mt-4 pt-4 border-t border-gray-100">
                <div className="h-4 bg-gray-200 rounded animate-pulse w-24" />
                <div className="h-4 bg-gray-200 rounded animate-pulse w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
