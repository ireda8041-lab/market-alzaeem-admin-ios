"use client";

import Link from "next/link";
import { getAccessToken, getStoredUser } from "@/lib/auth-client";
import { useState, useEffect } from "react";

interface UserHeaderProps {
  showCart?: boolean;
  showSearch?: boolean;
}

export function UserHeader({ showCart = true }: UserHeaderProps) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    const token = getAccessToken();
    const user = getStoredUser<{ name?: string }>();
    setLoggedIn(!!token);
    setUserName(user?.name || "");
  }, []);

  return (
    <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-40" dir="rtl">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold text-emerald-700 shrink-0">سوق الزعيم</Link>
        <nav className="hidden md:flex gap-5 items-center">
          <Link href="/products" className="text-sm text-gray-600 hover:text-emerald-600 font-medium transition-colors">المنتجات</Link>
          {loggedIn && (
            <>
              <Link href="/cart" className="text-sm text-gray-600 hover:text-emerald-600 font-medium transition-colors">السلة</Link>
              <Link href="/orders" className="text-sm text-gray-600 hover:text-emerald-600 font-medium transition-colors">طلباتي</Link>
              <Link href="/wishlist" className="text-sm text-gray-600 hover:text-emerald-600 font-medium transition-colors">المفضلة</Link>
              <Link href="/wallet" className="text-sm text-gray-600 hover:text-emerald-600 font-medium transition-colors">المحفظة</Link>
              <Link href="/profile" className="text-sm text-gray-600 hover:text-emerald-600 font-medium transition-colors">حسابي</Link>
            </>
          )}
          {!loggedIn && (
            <>
              <Link href="/b2b-apply" className="text-sm text-purple-600 hover:text-purple-700 font-medium transition-colors">سجل كتاجر</Link>
              <Link href="/track-order" className="text-sm text-gray-600 hover:text-emerald-600 font-medium transition-colors">تتبع طلب</Link>
            </>
          )}
        </nav>
        <div className="flex items-center gap-3">
          {loggedIn ? (
            <>
              <span className="hidden sm:inline text-sm text-gray-500">{userName}</span>
              <Link href="/profile" className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm">
                {userName.charAt(0) || "U"}
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden sm:inline px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors">دخول</Link>
              <Link href="/register" className="px-3 py-2 text-sm font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors shadow-sm">تسجيل</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function UserFooter() {
  return (
    <footer className="bg-gray-900 text-gray-400 py-8 mt-auto" dir="rtl">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid sm:grid-cols-3 gap-8 mb-6">
          <div>
            <h4 className="font-bold text-white mb-3">سوق الزعيم</h4>
            <p className="text-sm leading-relaxed">سوقك الموثوق للمنتجات الطازجة والبقالة ومواد الجملة. توصيل لباب بيتك.</p>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3">روابط مهمة</h4>
            <div className="space-y-2">
              <Link href="/products" className="block text-sm hover:text-emerald-400 transition-colors">المنتجات</Link>
              <Link href="/track-order" className="block text-sm hover:text-emerald-400 transition-colors">تتبع الطلب</Link>
              <Link href="/b2b-apply" className="block text-sm hover:text-emerald-400 transition-colors">سجل كتاجر</Link>
              <Link href="/blog" className="block text-sm hover:text-emerald-400 transition-colors">المدونة</Link>
              <Link href="/about" className="block text-sm hover:text-emerald-400 transition-colors">عنّا</Link>
            </div>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3">الدعم</h4>
            <div className="space-y-2">
              <Link href="/terms" className="block text-sm hover:text-emerald-400 transition-colors">الشروط والأحكام</Link>
              <Link href="/privacy" className="block text-sm hover:text-emerald-400 transition-colors">الخصوصية</Link>
              <a href="https://wa.me/20123456789" target="_blank" rel="noopener noreferrer" className="block text-sm hover:text-emerald-400 transition-colors">واتساب: 20123456789</a>
            </div>
          </div>
        </div>
        <div className="border-t border-gray-800 pt-6 text-center text-xs">
          <p>&copy; {new Date().getFullYear()} سوق الزعيم. كل الحقوق محفوظة.</p>
        </div>
      </div>
    </footer>
  );
}