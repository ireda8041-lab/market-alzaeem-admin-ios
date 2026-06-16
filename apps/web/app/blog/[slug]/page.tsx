import Link from "next/link";
import { notFound } from "next/navigation";
import DOMPurify from "dompurify";
import { BreadcrumbSchema } from "@/components/shared/structured-data";
import { ArrowRightIcon, MapPinIcon } from "@/components/ui/icons";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getPost(slug: string) {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/blog/${slug}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    return res.json().then((d) => d.data?.post || null);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "مش موجود" };
  return {
    title: post.seoTitle || post.title,
    description: post.seoDesc || post.excerpt || post.title,
    openGraph: { title: post.seoTitle || post.title, description: post.seoDesc || post.excerpt, type: "article" },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      <BreadcrumbSchema items={[{ name: "الرئيسية", url: "/" }, { name: "المدونة", url: "/blog" }, { name: post.title, url: `/blog/${slug}` }]} />
      <div className="max-w-3xl mx-auto py-12 px-4">
        {post.imageUrl && <img src={post.imageUrl} alt={post.title} loading="lazy" className="w-full h-64 sm:h-96 object-cover rounded-2xl mb-8" />}
        <Link href="/blog" className="inline-flex items-center gap-2 text-sm text-emerald-600 hover:text-emerald-700 mb-4"><ArrowRightIcon size={16} /> رجوع للمدونة</Link>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 leading-tight mb-4">{post.title}</h1>
        <div className="flex items-center gap-4 text-sm text-gray-400 mb-8">
          <span>{new Date(post.createdAt).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" })}</span>
          {post.category && <span className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-xs font-medium">{post.category}</span>}
        </div>
        <div className="prose prose-lg max-w-none text-gray-700 leading-relaxed" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.content) }} />
      </div>
    </div>
  );
}
