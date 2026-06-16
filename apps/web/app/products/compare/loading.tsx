export default function CompareLoading() {
  return (
    <div className="min-h-screen bg-[#faf5ee] p-4 md:p-8" dir="rtl">
      <div className="max-w-6xl mx-auto">
        <div className="skeleton h-8 w-64 mb-8" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card p-6 animate-fade-in">
              <div className="skeleton aspect-square rounded-lg mb-4" />
              <div className="skeleton h-5 w-full mb-2" />
              <div className="skeleton h-4 w-3/4 mb-1" />
              <div className="skeleton h-4 w-1/2 mb-1" />
              <div className="skeleton h-4 w-2/3 mb-1" />
              <div className="skeleton h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
