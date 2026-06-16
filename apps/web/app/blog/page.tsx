import Link from "next/link";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getPosts() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/blog`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return { posts: [], pagination: { total: 0 } };
    return res.json().then((d) => d.data || { posts: [], pagination: { total: 0 } });
  } catch {
    return { posts: [], pagination: { total: 0 } };
  }
}

export const metadata = {
  title: "المدونة - سوق الزعيم",
  description: "أخبار، نصائح، ومواضيع من سوق الزعيم",
};

export default async function BlogPage() {
  const { posts } = await getPosts();

  return (
    <div className="min-h-screen bg-gray-50 py-16 px-4" dir="rtl">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-4xl font-extrabold text-gray-900 text-center mb-4">المدونة</h1>
        <p className="text-gray-500 text-center mb-12">أحدث الأخبار والنصائح من سوق الزعيم</p>
        {posts.length === 0 ? (
          <p className="text-center text-gray-400 py-20">لا توجد مواضيع لحد دلوقتي. تابعنا قريباً!</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post: any) => (
              <Link key={post.id} href={`/blog/${post.slug}`} className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all hover:-translate-y-1">
                {post.imageUrl && <img src={post.imageUrl} alt={post.title} loading="lazy" className="w-full h-48 object-cover" />}
                <div className="p-5">
                  {post.category && <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">{post.category}</span>}
                  <h2 className="text-lg font-bold text-gray-800 mt-2 group-hover:text-emerald-600 transition-colors line-clamp-2">{post.title}</h2>
                  {post.excerpt && <p className="text-sm text-gray-500 mt-2 line-clamp-2">{post.excerpt}</p>}
                  <div className="flex items-center justify-between mt-4 text-xs text-gray-400">
                    <span>{new Date(post.createdAt).toLocaleDateString("ar-EG")}</span>
                    <span>{post.views} مشاهدة</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
