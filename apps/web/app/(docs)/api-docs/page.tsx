"use client";

import { useEffect, useState } from "react";

interface Endpoint {
  method: string;
  path: string;
  tag: string;
  summary: string;
  auth: boolean;
}

export default function ApiDocsPage() {
  const [spec, setSpec] = useState<any>(null);
  const [filter, setFilter] = useState("");
  const [activeTag, setActiveTag] = useState("");

  useEffect(() => {
    fetch("/docs/openapi.json")
      .then((r) => r.json())
      .then(setSpec)
      .catch(() => {});
  }, []);

  if (!spec) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse text-gray-400">جاري التحميل...</div>
      </div>
    );
  }

  const endpoints: Endpoint[] = Object.entries(spec.paths || {}).flatMap(([path, methods]: [string, any]) =>
    Object.entries(methods).map(([method, meta]: [string, any]) => ({
      method: method.toUpperCase(),
      path: "/api" + path,
      tag: meta.tags?.[0] || "Other",
      summary: meta.summary || "",
      auth: !!meta.security,
    }))
  );

  const tags = [...new Set(endpoints.map((e) => e.tag))].sort();
  const filtered = endpoints.filter(
    (e) =>
      (!activeTag || e.tag === activeTag) &&
      (!filter || e.path.includes(filter) || e.summary.includes(filter) || e.tag.includes(filter))
  );

  const methodColors: Record<string, string> = {
    GET: "bg-emerald-100 text-emerald-800",
    POST: "bg-blue-100 text-blue-800",
    PUT: "bg-amber-100 text-amber-800",
    PATCH: "bg-purple-100 text-purple-800",
    DELETE: "bg-red-100 text-red-800",
  };

  const grouped = filtered.reduce(
    (acc, e) => {
      const t = e.tag;
      if (!acc[t]) acc[t] = [];
      acc[t].push(e);
      return acc;
    },
    {} as Record<string, Endpoint[]>
  );

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <header className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">API Documentation</h1>
            <p className="text-sm text-gray-500">توثيق واجهة برمجة التطبيقات — سوق الزعيم</p>
          </div>
          <a href="/" className="text-sm text-emerald-600 hover:underline">← الرجوع للمتجر</a>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6 flex gap-6">
        <aside className="w-56 shrink-0 hidden lg:block">
          <div className="sticky top-20 space-y-1">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">التصنيفات</h3>
            <button
              onClick={() => setActiveTag("")}
              className={`block w-full text-right px-3 py-1.5 rounded-lg text-sm transition-colors ${!activeTag ? "bg-emerald-50 text-emerald-700 font-medium" : "text-gray-600 hover:bg-gray-100"}`}
            >
              الكل
            </button>
            {tags.map((tag) => (
              <button
                key={tag}
                onClick={() => setActiveTag(tag)}
                className={`block w-full text-right px-3 py-1.5 rounded-lg text-sm transition-colors ${activeTag === tag ? "bg-emerald-50 text-emerald-700 font-medium" : "text-gray-600 hover:bg-gray-100"}`}
              >
                {tag}
              </button>
            ))}
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <div className="mb-6">
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="ابحث في API endpoints..."
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          {Object.entries(grouped).map(([tag, eps]) => (
            <section key={tag} className="mb-8">
              <h2 className="text-lg font-bold text-gray-900 mb-3 px-1">{tag}</h2>
              <div className="space-y-2">
                {eps.map((ep, i) => (
                  <div
                    key={i}
                    className="bg-white rounded-xl border border-gray-100 hover:border-gray-200 transition-colors p-4 flex items-center gap-4"
                  >
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-md text-xs font-bold font-mono ${methodColors[ep.method] || "bg-gray-100 text-gray-700"}`}
                    >
                      {ep.method}
                    </span>
                    <code className="text-sm text-gray-700 font-mono flex-1 direction-ltr text-left" dir="ltr">
                      {ep.path}
                    </code>
                    <span className="text-sm text-gray-500 flex-1">{ep.summary}</span>
                    {ep.auth && (
                      <span className="shrink-0 text-[10px] font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                        Auth
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}

          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-400">مافيش نتائج للبحث</div>
          )}

          <div className="text-center text-xs text-gray-400 py-8">
            <span className="font-semibold">{filtered.length}</span> endpoints out of{" "}
            <span className="font-semibold">{endpoints.length}</span> total
          </div>
        </main>
      </div>
    </div>
  );
}
