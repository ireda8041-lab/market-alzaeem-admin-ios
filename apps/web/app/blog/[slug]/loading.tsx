export default function BlogPostLoading() {
  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="h-4 bg-gray-200 rounded animate-pulse w-24 mb-6" />
        <div className="h-10 bg-gray-200 rounded-lg animate-pulse w-3/4 mb-4" />
        <div className="h-4 bg-gray-100 rounded animate-pulse w-1/3 mb-8" />
        <div className="aspect-video bg-gray-200 rounded-2xl animate-pulse mb-8" />
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={`h-3 bg-gray-100 rounded animate-pulse ${i === 4 ? "w-3/4" : i === 6 ? "w-5/6" : "w-full"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
