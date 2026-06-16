# Google Stitch - Screen Checklist
# قائمة الشاشات للتصميم

## Dashboard Screens (24 شاشة)

### Main
- [x] Dashboard Home (الرئيسية) — `/dashboard`
- [x] Dashboard Layout (التخطيط العام - Sidebar + Header)

### Sales (المبيعات)
- [x] ~~POS - Point of Sale (نقطة البيع)~~ تم الإزالة بقرار
- [x] Orders List (قائمة الطلبات) — `/dashboard/orders`
- [x] Order Details (تفاصيل الطلب) — `/dashboard/orders/[id]`
- [x] Order Print (طباعة الطلب) — `/dashboard/orders/[id]/print`

### Products (المنتجات)
- [x] Products List (قائمة المنتجات) — `/dashboard/products`
- [x] Product Create (إضافة منتج) — `/dashboard/products/create`
- [x] Product Edit (تعديل منتج) — `/dashboard/products/[id]/edit`
- [x] Categories (التصنيفات) — `/dashboard/categories`

### Customers (العملاء)
- [x] Customers List (قائمة العملاء) — `/dashboard/customers`
- [x] Customer Details (تفاصيل العميل) — `/dashboard/customers/[id]`
- [x] B2B Management (إدارة عملاء الجملة) — `/dashboard/b2b`

### Operations (العمليات)
- [x] Branches (الفروع) — `/dashboard/branches`
- [x] Inventory (المخزون) — `/dashboard/inventory`
- [x] Delivery Zones (مناطق التوصيل) — `/dashboard/delivery-zones`
- [x] Delivery Agents (المندوبين) — `/dashboard/delivery-agents`

### Marketing (التسويق)
- [x] Coupons (الكوبونات) — `/dashboard/coupons`
- [x] Loyalty (الولاء) — `/dashboard/loyalty`
- [x] Notifications (الإشعارات) — `/dashboard/notifications`
- [x] Blog (المدونة) — `/dashboard/blog`
- [x] Reviews (التقييمات) — `/dashboard/reviews`

### Reports (التقارير)
- [x] Reports Dashboard (لوحة التقارير) — `/dashboard/reports`

### System (النظام)
- [x] Users (المستخدمين) — `/dashboard/users`
- [x] Roles & Permissions (الصلاحيات) — `/dashboard/roles`
- [x] Settings (الإعدادات) — `/dashboard/settings`
- [x] Audit Logs (سجل التدقيق) — `/dashboard/audit-logs`
- [x] Vendors (الموردين) — `/dashboard/vendors`, `/dashboard/vendors/[id]`

---

## Web Pages (10 صفحات)

### Public Pages
- [x] Landing Page (الصفحة الرئيسية) — `/`
- [x] Products Page (صفحة المنتجات) — `/products`
- [x] Product Details (صفحة المنتج) — `/products/[slug]`
- [x] Checkout (إتمام الطلب) — `/checkout`
- [x] Order Success (تم الطلب) — `/checkout/success`
- [x] Track Order (تتبع الطلب) — `/track-order`
- [x] About Us (من نحن) — `/about`
- [x] Blog (المدونة) — `/blog`
- [x] Blog Article (مقالة) — `/blog/[slug]`
- [x] Cart (سلة التسوق) — `/cart`
- [x] Orders (طلباتي) — `/orders`
- [x] Wallet (المحفظة) — `/wallet`
- [x] Profile (الملف الشخصي) — `/profile`
- [x] Wishlist (المفضلة) — `/wishlist`
- [x] B2B Apply (تقديم جملة) — `/b2b-apply`

### Auth Pages
- [x] Login (تسجيل الدخول) — `/login`
- [x] Register (إنشاء حساب) — `/register`
- [x] Forgot Password (نسيت كلمة المرور) — `/forgot-password`
- [x] Reset Password (إعادة تعيين كلمة المرور) — `/reset-password`

### Legal Pages
- [x] Privacy Policy (سياسة الخصوصية) — `/privacy`
- [x] Terms (الشروط والأحكام) — `/terms`

---

## Shared Components (15 مكون)

- [x] Button (all variants) — `btn btn-primary`, `btn-secondary`, `btn-ghost`, `btn-danger`, `btn-success`, `btn-sm`, `btn-lg`
- [x] Input (text, email, password, number) — `input` class with `input-error` state
- [x] Select dropdown — `select` class
- [x] Textarea — `textarea` class
- [x] Checkbox — `checkbox` + `checkbox-label`
- [x] Radio button — `radio` class
- [x] Switch toggle — `switch` with `.switch-slider`
- [x] Badge (all status types) — `badge-success`, `badge-warning`, `badge-danger`, `badge-info`, `badge-neutral`, `badge-brand`
- [x] Card (default, elevated, gradient) — `card`, `card-gradient`, `card-bordered`
- [x] Modal (sm, md, lg, xl) — `modal-overlay`, `modal-content` with `.modal-sm/md/lg/xl`
- [x] Table (with all states) — `table-wrap`, `table-head`, `table-body`, hover + alternating rows
- [x] Pagination — `pagination`, `pagination-btn`, `pagination-btn-active`, `pagination-info`
- [x] Tabs — `tabs`, `tab`, `tab-active`, `tabs-pills`
- [x] Toast notification — `.toast`, `.toast-success/warning/error/info`
- [x] Skeleton loading — `skeleton` class with shimmer animation

---

## Design Tokens
# رموز التصميم

### Colors (20) ✅ — implemented in `globals.css` CSS variables
- Brand: 5 shades
- Surface: 2
- Border: 2
- Text: 3
- Status: 4 (success, warning, danger, info)
- ~~Dark mode: 8 overrides~~ تم الإزالة بقرار المشروع

### Typography (3 fonts, 7 sizes) ✅ — Cairo headings, Inter body, JetBrains Mono code
### Border Radius (5 values) ✅ — 0.5rem to 1.5rem via CSS
### Shadows (4 levels) ✅ — sm/md/lg/xl via CSS
### Animations (7 types) ✅ — fade-in, slide-in, scale-in, shimmer, pulse-glow, etc.

---

## Total Screens: 34 screens + 15 components = 49 design assets ✅ ALL COMPLETED
