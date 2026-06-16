# Market Al Zaeem - Design Specifications
# مواصفات التصميم - سوق الزعيم

---

## 1. Brand Identity
# الهوية التجارية

- **Brand Name:** سوق الزعيم / Market Al Zaeem
- **Tagline:** متجرك الإلكتروني الموثوق
- **Industry:** B2C & B2B E-Commerce + Retail Management
- **Language:** Arabic (RTL) - Primary
- **Currency:** Egyptian Pound (ج.م / EGP)

---

## 2. Design System
# نظام التصميم

### 2.1 Color Palette
# لوحة الألوان

#### Primary Brand Colors
| Color Name | Hex | Usage |
|------------|-----|-------|
| Brand Primary | #0f766e | Main CTA, headers, active states |
| Brand Light | #14b8a6 | Hover states, secondary elements |
| Brand Lighter | #5eead4 | Light backgrounds, accents |
| Brand Dark | #115e59 | Dark hover states |
| Brand Darker | #134e4a | Darkest shade |

#### Background Colors
| Color Name | Hex | Usage |
|------------|-----|-------|
| Surface | #ffffff | Cards, modals, main background |
| Surface Secondary | #f8fafc | Page background, subtle areas |

#### Border Colors
| Color Name | Hex | Usage |
|------------|-----|-------|
| Border | #e8ecf1 | Default borders |
| Border Light | #f1f5f9 | Subtle dividers |

#### Text Colors
| Color Name | Hex | Usage |
|------------|-----|-------|
| Text Primary | #0f172a | Headings, important text |
| Text Secondary | #475569 | Body text |
| Text Muted | #94a3b8 | Labels, hints |

#### Status Colors
| Color Name | Hex | Usage |
|------------|-----|-------|
| Success | #10b981 | Active, completed, positive |
| Warning | #f59e0b | Pending, caution |
| Danger | #ef4444 | Error, delete, negative |
| Info | #3b82f6 | Information, links |

### 2.2 Typography
# الخطوط

- **Primary Font:** Cairo (Arabic support)
- **Secondary Font:** Inter (Latin)
- **Mono Font:** JetBrains Mono

| Element | Size | Weight | Usage |
|---------|------|--------|-------|
| Page Title | 26px (1.625rem) | 800 | Screen headers |
| Card Title | 18px (1.125rem) | 700 | Card headers |
| Body Text | 15px (0.9375rem) | 400 | Default text |
| Small Text | 14px (0.875rem) | 400 | Table cells, forms |
| Tiny Text | 12px (0.75rem) | 500 | Labels, badges |
| Micro Text | 11px (0.6875rem) | 600 | Badges, timestamps |

### 2.3 Border Radius
# نصف قطر الحدود

| Name | Value | Usage |
|------|-------|-------|
| Small | 8px (0.5rem) | Badges, small buttons |
| Medium | 12px (0.75rem) | Inputs, buttons |
| Large | 16px (1rem) | Cards |
| XL | 20px (1.25rem) | Modals |
| 2XL | 24px (1.5rem) | Modal corners |

### 2.4 Shadows
# الظلال

| Name | Value | Usage |
|------|-------|-------|
| Small | 0 1px 2px rgba(0,0,0,0.04) | Cards default |
| Medium | 0 4px 12px rgba(0,0,0,0.06) | Cards hover |
| Large | 0 8px 30px rgba(0,0,0,0.08) | Dropdowns |
| XL | 0 20px 60px rgba(0,0,0,0.1) | Modals |

---

## 3. Layout Structure
# هيكل التخطيط

### 3.1 Dashboard Layout
# تخطيط لوحة التحكم

```
+--------------------------------------------------+
|                    HEADER (64px)                   |
|  [Page Title]              [Notifications] [User] |
+--------------------------------------------------+
|         |                                        |
| SIDEBAR |           MAIN CONTENT                |
| (256px) |                                        |
|         |                                        |
| Logo    |  +----------------------------------+  |
|         |  | Page Header (Title + Actions)    |  |
| Nav     |  +----------------------------------+  |
| Items   |  |                                  |  |
|         |  | Content Area                     |  |
|         |  |                                  |  |
|         |  +----------------------------------+  |
|         |                                        |
+--------------------------------------------------+
```

#### Sidebar Details
- **Width:** 256px (expanded) / 80px (collapsed)
- **Background:** White (#ffffff)
- **Border:** Left border (1px solid #e8ecf1)
- **Logo:** "سوق الزعيم" text + role badge
- **Navigation Groups:**
  1. الرئيسية (Main)
  2. المبيعات (Sales)
  3. المنتجات (Products)
  4. العملاء (Customers)
  5. العمليات (Operations)
  6. التسويق (Marketing)
  7. التقارير (Reports)
  8. النظام (System)

#### Header Details
- **Height:** 64px
- **Sticky:** Yes
- **Elements:**
  - Page title (left in RTL)
  - Notification bell with badge count
  - User avatar (circle, green gradient)

---

## 4. Dashboard Screens
# شاشات لوحة التحكم

### 4.1 Dashboard Home (الرئيسية)
# /

#### Layout
- **Top:** Header bar with clock + last update time + refresh button
- **Alert:** Low stock warning banner (if applicable)
- **Stats Grid:** 8 stat cards in 2 rows (4 columns each)

#### Stat Cards
| Card | Icon | Color | Value | Trend |
|------|------|-------|-------|-------|
| مبيعات اليوم | Dollar | Green | Today's sales | vs yesterday |
|طلبات معلقة | Clock | Amber | Pending orders | - |
|طلبات نشطة | Truck | Blue | Active orders | - |
|تم التوصيل | Check | Green | Delivered this month | - |
|إجمالي الإيرادات | TrendingUp | Purple | Total revenue | vs last month |
|عملاء جدد | User | Rose | New customers | - |
|متوسط الطلب | ShoppingCart | Cyan | Avg order value | vs last month |
|إجمالي الطلبات | RefreshCw | Orange | Total orders | vs last month |

#### Charts Section
- **Row 1:** 2 columns
  - Doughnut chart: Orders by status
  - Bar chart: Revenue by payment method
- **Row 2:** Full width
  - Line chart: Daily sales trend (30 days)

#### Bottom Section (3 columns)
- **Column 1:**
  - Quick Actions card (4 buttons)
  - Branch Performance card (progress bars)
- **Column 2:**
  - Top Products card (ranked list)
- **Column 3:**
  - Recent Activity card (audit logs)
  - AI Insights card (generate button)
  - Payment Summary card (progress bars)

---

### 4.2 Orders Management (إدارة الطلبات)
# /dashboard/orders

#### Page Header
- Title: "الطلبات"
- Actions: Export buttons (XLSX, CSV)

#### Toolbar
- Search input (رقم الطلب / الهاتف)
- Status filter dropdown
- Payment method filter
- Payment status filter
- Customer type filter (B2C/B2B)
- Branch filter
- Date range (From/To)

#### Table Columns
| Column | Width | Content |
|--------|-------|---------|
| رقم الطلب | 120px | Order number (link) |
| العميل | 150px | Name, phone, type badge |
| العناصر | 80px | Item count |
| الإجمالي | 120px | Amount + discount note |
| الدفع | 100px | Payment status badge |
| الفرع | 100px | Branch name |
| الحالة | 100px | Status badge |
| التاريخ | 120px | Date + time |
| إجراءات | 200px | Status dropdown + view + call |

#### Status Badges Colors
| Status | Arabic | Color |
|--------|--------|-------|
| PENDING | قيد الانتظار | Amber |
| ACCEPTED | مقبول | Blue |
| PREPARING | قيد التحضير | Indigo |
| READY | جاهز | Cyan |
| OUT_FOR_DELIVERY | قيد التوصيل | Purple |
| DELIVERED | تم التوصيل | Green |
| CANCELLED | ملغي | Red |
| REJECTED | مرفض | Red |
| RETURNED | مرتجع | Gray |

---

### 4.3 Order Details (تفاصيل الطلب)
# /dashboard/orders/[id]

#### Layout (2 columns)
- **Left Column (60%):**
  - Order items list (image, name, qty, price, total)
  - Order notes (customer + admin)
  - Status history timeline
- **Right Column (40%):**
  - Customer info card
  - Payment info card
  - Shipping address card
  - Actions card (status update, assign branch/delivery)

---

### 4.4 Products Management (المنتجات)
# /dashboard/products

#### Page Header
- Title: "المنتجات" + count
- Actions: Import, Export CSV, Add Product button

#### Toolbar
- Search input
- Category filter
- Status filter (نشط/غير نشط/مخزون منخفض/غير متوفر)

#### Table Columns
| Column | Content |
|--------|---------|
| المنتج | Image + name + SKU |
| الفئة | Category name |
| السعر | Retail + wholesale price |
| المخزون | Stock bar + number |
| الحالة | Active/Inactive badge |
| مميز | Star icon |
| إجراءات | Edit, Copy, Toggle, Featured, Delete |

#### Bulk Actions (when items selected)
- Activate/Deactivate
- Mark Featured
- Delete
- Bulk Price Update (modal)

---

### 4.5 Product Create/Edit (إضافة/تعديل منتج)
# /dashboard/products/create
# /dashboard/products/[id]/edit

#### Form Layout (2 columns)
- **Left Column:**
  - Product name (required)
  - Slug (auto-generated)
  - Description (rich text editor)
  - Short description
- **Right Column:**
  - Main image upload
  - Gallery images
  - Category select
  - SKU, Barcode

#### Pricing Section
- Retail price (required)
- Wholesale price
- Cost price

#### Inventory Section
- Stock quantity
- Min stock alert

#### Status Section
- Active toggle
- Featured toggle

---

### 4.6 Categories (التصنيفات)
# /dashboard/categories

#### Table Columns
| Column | Content |
|--------|---------|
| الصورة | Category image |
| الاسم | Name + slug |
| الوصف | Description |
| المنتجات | Product count |
| الترتيب | Sort order |
| SEO | Title + description |
| الحالة | Active badge |
| إجراءات | Edit, Delete |

#### Form Modal
- Name (required)
- Slug (auto-generated)
- Description
- Image upload
- SEO title
- SEO description
- Sort order
- Active toggle

---

### 4.7 Customers (العملاء)
# /dashboard/customers

#### Table Columns
| Column | Content |
|--------|---------|
| الاسم | Customer name |
| الهاتف | Phone number |
| النوع | B2C/B2B badge |
| حالة B2B | Approved/Pending badge |
| الطلبات | Order count |
| إجمالي الإنفاق | Total spent |
| آخر طلب | Last order date |
| الحالة | Active/Inactive badge |
| تاريخ الانضمام | Registration date |
| إجراءات | View, Convert to B2B, Delete |

---

### 4.8 B2B Management (عملاء الجملة)
# /dashboard/b2b

#### Tabs
1. بانتظار الموافقة (Pending)
2. مقبول (Approved)

#### Table Columns
| Column | Content |
|--------|---------|
| الشركة | Company name |
| الهاتف | Phone |
| النشاط | Business type |
| الحد الائتماني | Credit limit |
| الخصم | Custom discount |
| الطلبات | Order count |
| الحالة | Approval status |
| إجراءات | Approve/Reject, Settings, Delete |

---

### 4.9 Branches (الفروع)
# /dashboard/branches

#### Table Columns
| Column | Content |
|--------|---------|
| الاسم | Branch name |
| الهاتف | Phone |
| المدينة | City |
| المستخدمون | User count (clickable) |
| الطلبات | Order count |
| المخزون | Inventory count |
| الحالة | Active badge |
| إجراءات | Assign users, Edit, Delete |

#### Assign Users Modal
- List of users with checkboxes
- Filter by role
- Save button

---

### 4.10 Inventory (المخزون)
# /dashboard/inventory

#### Page Header
- Branch selector
- Search input
- Export CSV button
- Refresh button

#### Table Columns
| Column | Content |
|--------|---------|
| المنتج | Image + name + SKU |
| الفرع | Branch name |
| السعر | Product price |
| المخزون | Stock bar + number |
| متاح | Available (stock - reserved) |
| الحالة | Active badge |
| إجراءات | +5, -5, Transfer, History |

#### Transfer Modal
- Product info
- Quantity input
- Target branch selector
- Transfer button

---

### 4.11 Delivery Zones (مناطق التوصيل)
# /dashboard/delivery-zones

#### Table Columns
| Column | Content |
|--------|---------|
| الاسم | Zone name |
| المدينة | City |
| المناطق | Areas count |
| الرسوم | Delivery fee |
| الحد الأدنى | Min order |
| الفروع | Branches (linked) |
| الطلبات | Order count |
| الحالة | Active badge |
| إجراءات | Edit, Delete |

#### Form Modal
- Name (required)
- City
- Areas (comma-separated)
- Delivery fee
- Min order
- Estimated days
- Branches (multi-select toggle)
- Active checkbox

---

### 4.12 Delivery Agents (المندوبين)
# /dashboard/delivery-agents

#### Stats Cards
- إجمالي المندوبين
- المندوبين النشطين
- في التوصيل الآن
- تم التوصيل اليوم

#### Table Columns
| Column | Content |
|--------|---------|
| الاسم | Agent name |
| الهاتف | Phone |
| الطلبات | Order count |
| التوصيل | Delivery count |
| الحالة | Active badge |
| إجراءات | Edit, Delete |

---

### 4.13 Coupons (الكوبونات)
# /dashboard/coupons

#### Table Columns
| Column | Content |
|--------|---------|
| الكود | Coupon code (mono) |
| النوع | Percentage/Fixed |
| القيمة | Discount value |
| مستخدم | Usage count/limit |
| ينتهي | Expiry date |
| الحالة | Active badge |
| إجراءات | Edit, Usage, Toggle, Delete |

#### Form Modal
- Code (uppercase, required)
- Type (Percentage/Fixed)
- Value
- Max discount
- Min order amount
- Usage limit
- Max uses per user
- Expiry date
- Active toggle

---

### 4.14 Notifications (الإشعارات)
# /dashboard/notifications

#### Tabs
1. إرسال (Send)
2. السجل (History)
3. الأجهزة (Devices)

#### Send Tab
- Type selector (Order/Promotion/System)
- Target (All/B2B/Specific user)
- Title
- Body
- Send button

#### History Tab
- Table with: Title, Body, Type, User, Date, Read status
- Clear all button

#### Devices Tab
- Table with: Token, Platform, App type, Date
- Delete button

---

### 4.15 Reports (التقارير)
# /dashboard/reports

#### Stats Cards (8)
- إجمالي المبيعات
- مبيعات التجزئة
- مبيعات الجملة
- عدد الطلبات
- الخصومات
- رسوم التوصيل
- المرتجعات
- متوسط الطلب

#### Profit Cards (4)
- الربح التقديري
- الطلبات الملغاة
- العملاء الجدد
- المنتجات المنخفضة

#### Charts (6)
- Orders by status (doughnut)
- Revenue by payment (bar)
- Daily sales trend (line)
- Paid vs unpaid (bar)
- B2C vs B2B (bar)
- Sales by category (bar)

#### Lists
- Branch performance (progress bars)
- Top products (ranked)
- Top customers (ranked)
- Top B2B clients (ranked)
- Coupon usage (ranked)

---

### 4.16 Users (المستخدمين)
# /dashboard/users

#### Table Columns
| Column | Content |
|--------|---------|
| الاسم | User name |
| الهاتف | Phone |
| الدور | Role dropdown |
| الفرع | Branch name |
| الحالة | Active badge |
| تاريخ الانضمام | Registration date |
| إجراءات | Edit, Delete |

#### Create User Modal
- Name (required)
- Phone (required)
- Email
- Password (required)
- Role (dropdown)
- Branch ID

#### Edit User Modal
- Name (required)
- Phone (required)
- Email
- Role (dropdown)
- Branch ID
- Status (Active/Inactive radio)

---

### 4.17 Roles & Permissions (الصلاحيات)
# /dashboard/roles

#### Layout
- List of roles as expandable cards
- Each card shows: Role name + permission count
- Click to expand and see permissions

#### Permissions Grid
- Grouped by module (Products, Orders, Users, etc.)
- Checkbox for each permission
- Select all / Deselect all per group
- Save button

---

### 4.18 Settings (الإعدادات)
# /dashboard/settings

#### Tabs
1. إدارة محتوى الموقع (CMS)
2. إعدادات المتجر

#### CMS Tab Sections
- القسم الرئيسي (Hero)
- العلامة التجارية (Brand)
- المميزات (Features)
- الفئات (Categories)
- الجملة (B2B)
- الأسئلة الشائعة (FAQ)
- الفروع (Branches)
- دعوة للإجراء (CTA)
- البنرات (Banners)
- SEO ووسائل التواصل

#### Store Settings Tab Sections
- عام (General)
- التسعير والطلبات (Pricing & Orders)
- إعدادات الجملة (B2B Settings)
- بوابات الدفع (Payment Gateways)
- الدعم (Support)
- السياسات (Policies)
- النظام (System)

---

### 4.19 Audit Logs (سجل التدقيق)
# /dashboard/audit-logs

#### Toolbar Filters
- Entity filter
- Action filter
- User filter
- Date range

#### Table Columns
| Column | Content |
|--------|---------|
| التاريخ | Date + time |
| المستخدم | User name |
| الإجراء | Action badge |
| الكيان | Entity type |
| الرقم | Entity ID |
| التفاصيل | Expand JSON (old/new values) |

---

### 4.20 POS (نقطة البيع)
# /dashboard/pos

#### Layout (3 columns)
- **Left (50%):** Product grid/search
- **Center (30%):** Cart
- **Right (20%):** Checkout summary

#### Product Search
- Search by name/barcode/SKU
- Product grid with images + prices

#### Cart
- Product list with quantity +/- controls
- Remove button
- Subtotal, discount, total

#### Checkout
- Customer info (name, phone)
- Payment method (5 options)
- Discount (fixed/percentage)
- Notes
- Print receipt toggle
- Complete sale button

#### Shift Management
- Open shift button
- Opening balance input
- Close shift button
- Shift summary (expected vs actual)

---

### 4.21 Blog (المدونة)
# /dashboard/blog

#### Table Columns
| Column | Content |
|--------|---------|
| العنوان | Title + slug |
| الفئة | Category |
| الحالة | Published/Draft badge |
| المشاهدات | View count |
| التاريخ | Created date |
| إجراءات | Edit, Delete |

#### Form Modal
- Title (required)
- Slug (auto-generated)
- Content (rich text editor)
- Excerpt
- Category
- Tags
- Image URL
- SEO title
- SEO description
- External link
- Published toggle

---

### 4.22 Reviews (التقييمات)
# /dashboard/reviews

#### Tabs
1. الكل
2. بانتظار الموافقة
3. مقبول

#### Table Columns
| Column | Content |
|--------|---------|
| المنتج | Product image + name |
| العميل | Customer name |
| التقييم | Star rating |
| التعليق | Review text |
| التاريخ | Date |
| إجراءات | Approve, Reject, Delete |

---

### 4.23 Loyalty (الولاء)
# /dashboard/loyalty

#### Stats Cards
- إجمالي المحافظ
- إجمالي النقاط
- الكاش باك الموزع
- الإحالات المستخدمة

#### Settings Section
- Tier thresholds (BRONZE, SILVER, GOLD, PLATINUM)
- Cashback percentages
- Points per EGP
- Referral reward

#### Manual Adjustment Section
- User ID input
- Balance adjust (+/-)
- Points adjust (+/-)
- Reason input
- Apply button

---

### 4.24 Customer Details (تفاصيل العميل)
# /dashboard/customers/[id]

#### Layout (2 columns)
- **Left:** Customer info, addresses, wallet
- **Right:** Order history, stats

---

## 5. Web Pages (Public)
# الصفحات العامة

### 5.1 Landing Page (الصفحة الرئيسية)
# /

#### Sections (top to bottom)
1. **Hero:** Big headline, subtitle, CTA buttons, app download
2. **About:** Brand story, mission
3. **Categories:** Category grid with images
4. **Featured Products:** Product carousel
5. **B2C Benefits:** 3-4 benefit cards
6. **B2B Benefits:** Wholesale advantages
7. **App Download:** Download CTA with QR
8. **Branches:** Branch list with map
9. **Contact:** Phone, WhatsApp, social links
10. **FAQ:** Accordion
11. **Footer:** Links, copyright, social

### 5.2 Products Page (المنتجات)
# /products

#### Layout
- Sidebar: Category filter
- Main: Product grid with pagination
- Top: Search, sort, view toggle

### 5.3 Product Details (تفاصيل المنتج)
# /products/[slug]

#### Layout
- Image gallery (left)
- Product info (right)
- Description tabs
- Related products

### 5.4 Checkout (إتمام الطلب)
# /checkout

#### Steps
1. Cart review
2. Address selection
3. Payment method
4. Order confirmation

### 5.5 Auth Pages (صفحات تسجيل الدخول)
# /login, /register, /forgot-password

#### Design
- Clean, centered card
- Brand colors
- Social login options (future)

---

## 6. Component Library
# مكتبة المكونات

### 6.1 Buttons
| Type | Style | Usage |
|------|-------|-------|
| Primary | Green gradient + shadow | Main actions |
| Secondary | White + border | Secondary actions |
| Success | Green gradient | Positive actions |
| Danger | Red background | Delete, negative |
| Warning | Amber background | Caution |
| Ghost | Transparent | Text actions |

### 6.2 Form Elements
| Element | Style |
|---------|-------|
| Input | Border, rounded, focus ring |
| Select | Custom arrow, border |
| Textarea | Resizable, min-height |
| Checkbox | Accent color |
| Radio | Accent color |
| Switch | Toggle slider |

### 6.3 Badges
| Type | Color |
|------|-------|
| Success | Green bg + dark text |
| Warning | Amber bg + dark text |
| Danger | Red bg + dark text |
| Info | Blue bg + dark text |
| Neutral | Gray bg |

### 6.4 Cards
| Type | Style |
|------|-------|
| Default | White, border, shadow |
| Elevated | More shadow, hover lift |
| Gradient | Brand gradient bg |

### 6.5 Tables
| Element | Style |
|---------|-------|
| Header | Gradient bg, uppercase |
| Row | Hover effect, alternating |
| Cell | Border bottom |

### 6.6 Modals
| Element | Style |
|---------|-------|
| Overlay | Blur backdrop |
| Content | White, rounded-2xl |
| Header | Sticky, border bottom |
| Footer | Sticky, border top |

---

## 7. Responsive Breakpoints
# نقاط التوقف المتجاوبة

| Breakpoint | Width | Layout |
|------------|-------|--------|
| Mobile | < 640px | Single column, stacked |
| Tablet | 640-1024px | 2 columns |
| Desktop | > 1024px | Full sidebar + content |

---

## 8. Dark Mode
# الوضع الداكن

- Toggle in sidebar
- Surface: #1e293b
- Background: #0f172a
- Text: #f1f5f9
- Borders: #334155
- Brand: #14b8a6 (lighter for contrast)

---

## 9. Animations
# الحركات

| Name | Effect | Duration |
|------|--------|----------|
| slide-in | Fade + slide up | 0.4s |
| fade-in | Opacity | 0.3s |
| scale-in | Scale from 0.95 | 0.25s |
| shimmer | Skeleton loading | 1.5s |
| pulse-glow | Ring pulse | 2s |

---

## 10. Icon Set
# مجموعة الأيقونات

- SVG icons (inline)
- Size: 18px default, 16px small, 24px large
- Stroke-based style
- Consistent with Lucide icons

---

## File Structure Summary
# ملخص هيكل الملفات

```
Dashboard Screens: 24 screens
Web Pages: 10+ pages
Components: 15+ reusable
API Routes: 30+ endpoints
Total Design Elements: 100+ unique screens/states
```

---

*Last Updated: 2026-05-28*
*Project: Market Al Zaeem - سوق الزعيم*
