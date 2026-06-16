"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  getAccessToken,
  getStoredUser,
  logoutSession,
  refreshAccessToken,
} from "@/lib/auth-client";
import { ToastProvider } from "@/components/ui/toast";
import MicroInteractions from "@/components/MicroInteractions";
import { NotificationProvider, useNotifications } from "@/lib/notification-context";
import NotificationPanel from "@/components/dashboard/notification-panel";

interface MenuItem {
  href: string;
  label: string;
  icon: string;
  permission?: string;
}

const menuGroups: { group: string; icon: string; items: MenuItem[] }[] = [
  { group: "الرئيسية", icon: "dashboard", items: [
    { href: "/dashboard", label: "لوحة التحكم", icon: "dashboard" },
  ]},
  { group: "المبيعات", icon: "shopping_cart", items: [
    { href: "/dashboard/orders", label: "الطلبات", icon: "inventory_2" },
    { href: "/dashboard/returns", label: "المرتجعات", icon: "assignment_return" },
  ]},
  { group: "المشتريات", icon: "receipt_long", items: [
    { href: "/dashboard/purchase-orders", label: "أوامر الشراء", icon: "receipt_long" },
    { href: "/dashboard/goods-received-notes", label: "إذن الاستلام", icon: "assignment_turned_in" },
    { href: "/dashboard/suppliers", label: "الموردين", icon: "storefront" },
  ]},
  { group: "المنتجات", icon: "inventory_2", items: [
    { href: "/dashboard/products", label: "المنتجات", icon: "inventory_2" },
    { href: "/dashboard/categories", label: "التصنيفات", icon: "category" },
  ]},
  { group: "العملاء", icon: "groups", items: [
    { href: "/dashboard/customers", label: "العملاء", icon: "groups" },
    { href: "/dashboard/b2b", label: "عملاء الجملة", icon: "business" },
  ]},
  { group: "العمليات", icon: "settings_accessibility", items: [
    { href: "/dashboard/branches", label: "الفروع", icon: "settings_accessibility" },
    { href: "/dashboard/inventory", label: "المخزون", icon: "inventory" },
    { href: "/dashboard/inventory/batches", label: "الصلاحية", icon: "calendar_month" },
    { href: "/dashboard/delivery-zones", label: "مناطق التوصيل", icon: "map" },
    { href: "/dashboard/delivery-agents", label: "المندوبين", icon: "local_shipping" },
  ]},
  { group: "التسويق", icon: "campaign", items: [
    { href: "/dashboard/coupons", label: "الكوبونات", icon: "confirmation_number" },
    { href: "/dashboard/loyalty", label: "الولاء", icon: "card_membership" },
    { href: "/dashboard/notifications", label: "الإشعارات", icon: "campaign" },
    { href: "/dashboard/blog", label: "المدونة", icon: "article" },
    { href: "/dashboard/reviews", label: "التقييمات", icon: "star" },
  ]},
  { group: "التقارير", icon: "analytics", items: [
    { href: "/dashboard/reports", label: "التقارير", icon: "analytics" },
  ]},
  { group: "النظام", icon: "settings", items: [
    { href: "/dashboard/users", label: "المستخدمين", icon: "manage_accounts" },
    { href: "/dashboard/vendors", label: "موردو العمولات", icon: "payments" },
    { href: "/dashboard/roles", label: "الصلاحيات", icon: "lock" },
    { href: "/dashboard/settings", label: "الإعدادات", icon: "settings" },
    { href: "/dashboard/audit-logs", label: "سجل التدقيق", icon: "description" },
  ]},
];

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

const userPermissions: Record<string, string[]> = {
  SUPER_ADMIN: ["*"],
  ADMIN: ["products.view", "orders.view", "users.view", "finance.view", "inventory.view", "branches.view", "coupons.view", "notifications.send", "b2b.view", "categories.view", "settings.update"],
  MANAGER: ["products.view", "orders.view", "users.view", "finance.view", "inventory.view", "branches.view", "coupons.view", "categories.view"],
  BRANCH_MANAGER: ["products.view", "orders.view", "users.view", "inventory.view", "branches.view"],
  ACCOUNTANT: ["finance.view", "orders.view", "inventory.view"],
  INVENTORY_MANAGER: ["products.view", "inventory.view"],
  DELIVERY_MANAGER: ["orders.view", "users.view"],
  DELIVERY_AGENT: ["orders.view"],
  SALES_REP: ["products.view", "orders.view", "users.view", "b2b.view"],
};

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: "مدير النظام", ADMIN: "مدير", MANAGER: "مشرف", BRANCH_MANAGER: "مدير فرع",
  ACCOUNTANT: "محاسب", INVENTORY_MANAGER: "مدير مخزون", DELIVERY_MANAGER: "مدير توصيل",
  DELIVERY_AGENT: "مندوب توصيل", SALES_REP: "مندوب مبيعات", CUSTOMER: "عميل", B2B_CUSTOMER: "عميل جملة",
};

function hasPermission(role: string, permission?: string): boolean {
  if (!permission) return true;
  const perms = userPermissions[role];
  if (!perms) return false;
  if (perms.includes("*")) return true;
  return perms.includes(permission);
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <NotificationProvider>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </NotificationProvider>
  );
}

function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userRole, setUserRole] = useState("SUPER_ADMIN");
  const [userName, setUserName] = useState("مدير النظام");
  const [userEmail, setUserEmail] = useState("");
  const [ready, setReady] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [notifOpen, setNotifOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");

const searchRoutes: Record<string, string> = {
  "الطلبات": "/dashboard/orders", "طلب": "/dashboard/orders", "orders": "/dashboard/orders",
  "المنتجات": "/dashboard/products", "منتج": "/dashboard/products", "products": "/dashboard/products",
  "التصنيفات": "/dashboard/categories", "تصنيف": "/dashboard/categories",
  "العملاء": "/dashboard/customers", "عميل": "/dashboard/customers",
  "الجملة": "/dashboard/b2b", "b2b": "/dashboard/b2b",
  "المندوبين": "/dashboard/delivery-agents", "مندوب": "/dashboard/delivery-agents",
  "الكوبونات": "/dashboard/coupons", "كوبون": "/dashboard/coupons",
  "الإشعارات": "/dashboard/notifications", "إشعار": "/dashboard/notifications",
  "المخزون": "/dashboard/inventory",
  "التقارير": "/dashboard/reports", "تقرير": "/dashboard/reports",
  "المستخدمين": "/dashboard/users", "مستخدم": "/dashboard/users",
  "الصلاحيات": "/dashboard/roles",
  "الإعدادات": "/dashboard/settings", "اعداد": "/dashboard/settings",
  "المدونة": "/dashboard/blog", "مقال": "/dashboard/blog",
  "التقييمات": "/dashboard/reviews", "تقييم": "/dashboard/reviews",
  "سجل": "/dashboard/audit-logs", "تدقيق": "/dashboard/audit-logs",
  "الفروع": "/dashboard/branches", "فرع": "/dashboard/branches",
  "الولاء": "/dashboard/loyalty",
  "شراء": "/dashboard/purchase-orders", "أمر شراء": "/dashboard/purchase-orders",
  "استلام": "/dashboard/goods-received-notes", "إذن استلام": "/dashboard/goods-received-notes",
  "مورد": "/dashboard/suppliers", "موردين": "/dashboard/suppliers",
};

  const loadUser = useCallback(() => {
    const user = getStoredUser<{ name?: string; role?: string; email?: string }>();
    if (user) {
      setUserRole(user.role || "ADMIN");
      setUserName(user.name || "مدير النظام");
      setUserEmail(user.email || "");
    }
  }, []);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      window.location.href = "/login";
      return;
    }
    loadUser();
    setReady(true);
    const refreshInterval = setInterval(() => refreshAccessToken(), 12 * 60 * 1000);
    return () => clearInterval(refreshInterval);
  }, [loadUser]);

  useEffect(() => {
    const clock = setInterval(() => {
      const el = document.getElementById("live-clock");
      if (el) el.textContent = new Date().toLocaleTimeString("ar-EG");
    }, 1000);
    return () => clearInterval(clock);
  }, []);

  // Auto-expand group that contains active item
  useEffect(() => {
    for (const group of menuGroups) {
      for (const item of group.items) {
        const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
        if (isActive) {
          setExpandedGroups(prev => ({ ...prev, [group.group]: true }));
          break;
        }
      }
    }
  }, [pathname]);

  const { unreadCount } = useNotifications();

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center" dir="rtl" style={{ background: "var(--background)" }}>
        <p style={{ color: "var(--on-surface-variant)" }}>جاري التحميل...</p>
      </div>
    );
  }

  const initials = userName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "سز";

  const toggleGroup = (groupName: string) => {
    setExpandedGroups(prev => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  // Find current page label
  let currentLabel = "لوحة التحكم";
  for (const group of menuGroups) {
    for (const item of group.items) {
      if (pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))) {
        currentLabel = item.label;
        break;
      }
    }
  }

  return (
    <div className="flex h-screen overflow-hidden" dir="rtl" style={{ background: "var(--background)" }}>
      {/* Sidebar */}
      <aside className={`fixed right-0 top-0 h-full ${sidebarOpen ? "w-72" : "w-20"} bg-surface-container-low border-l border-outline-variant/60 shadow-sm flex flex-col z-50 transition-all duration-300`}>
        {/* Brand */}
        <div className={`${sidebarOpen ? "p-8 pb-6" : "p-4 pb-2"}`}>
          <div className={`flex items-center ${sidebarOpen ? "gap-4 mb-8" : "gap-2 mb-4 justify-center"}`}>
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-on-primary shrink-0">
              <MaterialIcon icon="storefront" />
            </div>
            {sidebarOpen && (
              <div>
                <h1 className="font-headline text-2xl font-bold text-primary leading-tight">سوق الزعيم</h1>
                <p className="text-on-surface-variant text-sm font-body mt-0.5">{roleLabels[userRole] || "لوحة الإدارة"}</p>
              </div>
            )}
          </div>
          {sidebarOpen && (
            <Link href="/dashboard/products/create" className="w-full bg-primary text-on-primary py-3 px-4 rounded-lg font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-sm">
              <MaterialIcon icon="add" />
              <span>إضافة منتج جديد</span>
            </Link>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-4 space-y-1 custom-scrollbar">
          {menuGroups.map((group, gIdx) => {
            const filteredItems = group.items.filter(item => hasPermission(userRole, item.permission));
            if (filteredItems.length === 0) return null;
            const isExpanded = expandedGroups[group.group];
            const hasActive = filteredItems.some(item =>
              pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
            );

            return (
              <div key={gIdx} className="mb-1">
                {/* Group Header */}
                {sidebarOpen ? (
                  <button
                    onClick={() => toggleGroup(group.group)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                      hasActive
                        ? "text-primary bg-primary-container/30"
                        : "text-on-surface-variant hover:text-primary hover:bg-surface-container-high"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <MaterialIcon icon={group.icon} />
                      <span>{group.group}</span>
                    </div>
                    <MaterialIcon icon={isExpanded ? "expand_less" : "expand_more"} className="text-on-surface-variant/60" />
                  </button>
                ) : (
                  <div className="flex justify-center py-2">
                    <MaterialIcon icon={group.icon} className={hasActive ? "text-primary" : "text-on-surface-variant"} />
                  </div>
                )}

                {/* Items */}
                {(isExpanded || hasActive || !sidebarOpen) && sidebarOpen && (
                  <div className="mr-2 space-y-0.5 mt-0.5">
                    {filteredItems.map((item) => {
                      const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 ${
                            isActive
                              ? "bg-primary-container text-on-primary-container font-bold shadow-sm"
                              : "text-on-surface-variant hover:text-primary hover:bg-surface-container-high"
                          }`}
                        >
                          <MaterialIcon icon={item.icon} className="text-base" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
                {!sidebarOpen && hasActive && (
                  <div className="flex justify-center">
                    <div className="w-1 h-6 bg-primary rounded-full"></div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom User */}
        <div className="p-6 border-t border-outline-variant/30">
          <div className={`flex items-center ${sidebarOpen ? "gap-3" : "justify-center"}`}>
            <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center text-primary font-bold shrink-0">
              {initials}
            </div>
            {sidebarOpen && (
              <>
                <div className="flex-1 overflow-hidden">
                  <p className="text-sm font-bold truncate text-on-surface">{userName}</p>
                  {userEmail && <p className="text-xs text-on-surface-variant truncate">{userEmail}</p>}
                </div>
                <button onClick={() => logoutSession()} className="text-on-surface-variant hover:text-primary transition-colors" title="تسجيل الخروج">
                  <MaterialIcon icon="logout" />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 ${sidebarOpen ? "mr-72" : "mr-20"} flex flex-col min-h-screen transition-all duration-300`}>
        {/* Header */}
        <header className="sticky top-0 w-full z-40 bg-surface/90 backdrop-blur-md border-b border-outline-variant/60 h-16 flex justify-between items-center px-8">
          <div className="flex items-center gap-6">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="hover:bg-surface-container-highest/50 rounded-lg p-1.5 transition-all text-on-surface-variant">
              <MaterialIcon icon={sidebarOpen ? "menu_open" : "menu"} />
            </button>
            <h2 className="font-headline text-xl font-bold text-primary">{currentLabel}</h2>
            <nav className="hidden md:flex items-center gap-6 text-sm mr-6 pr-6 border-r border-outline-variant/40">
              <Link href="/dashboard" className={`transition-colors ${pathname === "/dashboard" ? "text-primary border-b-2 border-primary pb-1 font-bold" : "text-on-surface-variant hover:text-primary"}`}>الرئيسية</Link>
              <Link href="/dashboard/orders" className={`transition-colors ${pathname.startsWith("/dashboard/orders") ? "text-primary border-b-2 border-primary pb-1 font-bold" : "text-on-surface-variant hover:text-primary"}`}>الطلبات</Link>
              <Link href="/dashboard/settings" className={`transition-colors ${pathname.startsWith("/dashboard/settings") ? "text-primary border-b-2 border-primary pb-1 font-bold" : "text-on-surface-variant hover:text-primary"}`}>الإعدادات</Link>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-on-surface-variant ml-4">
              <MaterialIcon icon="schedule" />
              <span className="text-sm font-medium" style={{ direction: "ltr" }} id="live-clock" suppressHydrationWarning>{new Date().toLocaleTimeString("ar-EG")}</span>
            </div>
            {sidebarOpen && (
              <div className="relative hidden lg:block">
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant" style={{ fontSize: "1.125rem" }}>search</span>
                <input className="bg-surface-container-low border-none rounded-full pr-10 pl-4 py-1.5 text-sm w-64 focus:ring-2 focus:ring-primary/20 transition-all" placeholder="ابحث هنا..." type="text" value={globalSearch} onChange={(e) => setGlobalSearch(e.target.value)} onKeyDown={(e) => {
                  if (e.key === "Enter" && globalSearch.trim()) {
                    const q = globalSearch.trim().toLowerCase();
                    const route = searchRoutes[q] || Object.entries(searchRoutes).find(([k]) => k.includes(q))?.[1];
                    if (route) { router.push(route); setGlobalSearch(""); }
                  }
                }} />
              </div>
            )}
            <div className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)} className="hover:bg-surface-container-highest/50 rounded-full p-2 transition-all relative">
                <MaterialIcon icon="notifications" className="text-on-surface-variant" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-tertiary text-on-primary text-[10px] font-bold rounded-full px-1 leading-none">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
              <NotificationPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
            </div>
            <div className="h-8 w-px bg-outline-variant mx-1"></div>
            <div className="w-8 h-8 rounded-full bg-surface-container-highest flex items-center justify-center text-primary text-xs font-bold">
              {initials}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-8">
            <ToastProvider>
              <div className="animate-page-enter">{children}</div>
            </ToastProvider>
          </div>
        </div>
      </main>

      <MicroInteractions />
    </div>
  );
}
