export default function ProfileLoading() {
  return (
    <div className="min-h-screen bg-[#faf5ee] p-4 md:p-8" dir="rtl">
      <div className="max-w-4xl mx-auto">
        <div className="card p-8 mb-8">
          <div className="flex items-center gap-6 mb-8">
            <div className="skeleton w-20 h-20 rounded-full" />
            <div className="space-y-3">
              <div className="skeleton h-6 w-48" />
              <div className="skeleton h-4 w-32" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i}>
                <div className="skeleton h-4 w-20 mb-2" />
                <div className="skeleton h-10 w-full rounded" />
              </div>
            ))}
          </div>
        </div>
        <div className="card p-8">
          <div className="skeleton h-6 w-36 mb-6" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-4 mb-4 p-4 border border-outline-variant/20 rounded-lg">
              <div className="skeleton w-4 h-4 rounded" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-40" />
                <div className="skeleton h-3 w-64" />
              </div>
              <div className="skeleton h-8 w-16 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
