export default function CustomersLoading() {
  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div className="h-8 w-48 bg-surface-container-high rounded-lg animate-pulse" />
        <div className="h-8 w-32 bg-surface-container-high rounded-lg animate-pulse" />
      </div>
      <div className="flex gap-3">
        <div className="h-10 w-full max-w-md bg-surface-container-high rounded-xl animate-pulse" />
        <div className="h-10 w-28 bg-surface-container-high rounded-xl animate-pulse" />
      </div>
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 overflow-hidden">
        <div className="divide-y divide-outline-variant/20">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 bg-surface-container-high rounded-full animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 bg-surface-container-high rounded animate-pulse" />
                <div className="h-3 w-56 bg-surface-container-high rounded animate-pulse" />
              </div>
              <div className="h-5 w-24 bg-surface-container-high rounded animate-pulse" />
              <div className="h-8 w-8 bg-surface-container-high rounded-lg animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
