"use client";

export default function Testimonials() {
  const testimonials = [
    {
      id: 1,
      name: "أحمد م.",
      text: "منتجات طازجة دائماً وتوصيل سريع جداً. أنصح بهم بشدة!",
      rating: 5,
    },
    {
      id: 2,
      name: "فاطمة أ.",
      text: "أسعار الجملة ممتازة وخدمة العملاء رائعة.",
      rating: 4,
    },
    {
      id: 3,
      name: "محمد س.",
      text: "سهولة التعامل والدفع عند الاستلام مريحة جداً.",
      rating: 5,
    },
  ];

  if (testimonials.length === 0) {
    return (
      <div className="text-center py-8 text-on-surface-variant">
        لا توجد تقييمات حالياً
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {testimonials.map((t) => (
        <div key={t.id} className="card p-6">
          <div className="flex items-center gap-1 mb-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <span
                key={i}
                className={`text-sm ${i < t.rating ? "text-amber-500" : "text-surface-container-highest"}`}
              >
                ★
              </span>
            ))}
          </div>
          <p className="text-on-surface-variant text-sm mb-3">"{t.text}"</p>
          <p className="font-bold text-on-surface text-sm">— {t.name}</p>
        </div>
      ))}
    </div>
  );
}