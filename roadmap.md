Master Project Context & Execution Plan
Market Al Zaeem — B2C & B2B E-Commerce + Retail Management System

You are an expert full-stack software architect, senior Next.js engineer, senior Flutter engineer, database architect, DevOps engineer, and product strategist.

Your task is to build a complete professional production-ready system called Market Al Zaeem.

The system must support:

Customer mobile e-commerce app.
Admin mobile app for branch/order managers.
Web landing page optimized for SEO.
Web super-admin dashboard.
B2C customer ordering.
B2B wholesale ordering.
Branch-based order handling.
Inventory management.
Financial reporting.
Real-time order alerts with loud ringtone.
Role-based access control.
Hostinger VPS deployment with PM2, Nginx, PostgreSQL, and secure production configuration.

No timeline is required. Focus only on architecture, features, implementation details, database, APIs, UI/UX, logic, security, deployment, and future scalability.

1. Project Name

Market Al Zaeem

A complete digital commerce and retail management platform for selling products to normal customers and wholesale/business clients through mobile apps and web dashboard.

The system must be designed to work as a real production business platform, not just a simple demo.

2. Core Business Model

The platform supports two main customer types:

2.1 B2C Customers

Normal users who browse products, add items to cart, place orders, receive notifications, and track order status.

2.2 B2B Customers

Business clients, wholesalers, shops, restaurants, companies, distributors, or bulk buyers.

B2B customers may have:

Special wholesale prices.
Minimum order quantity.
Custom discounts.
Credit limit.
Approved business account.
Tax/commercial details.
Bulk ordering.
Reorder previous invoices.
Request quotation.
Assigned sales representative.
Separate invoice format.
3. Main System Nodes

The system consists of four main interfaces connected to one centralized backend.

3.1 Customer Mobile App

Built with Flutter.

Used by normal customers and B2B clients.

Main purpose:

Browse products.
Search and filter products.
Add to cart.
Place order.
Track order status.
Receive notifications.
Manage profile and addresses.
View offers.
View previous orders.
Use coupons.
Contact support.
3.2 Admin Mobile App

Built with Flutter.

Used by branch managers, order managers, delivery coordinators, and admins.

Main purpose:

Receive real-time new order alerts.
Play loud custom ringtone when a new order arrives.
View pending orders.
Accept or reject orders.
Change order status.
Mark products as available/unavailable.
Update stock quickly.
View branch orders.
Assign delivery.
See customer details.
Call customer directly.
View order notes.
Receive urgent notifications.
3.3 Web Landing Page

Built with Next.js App Router.

Main purpose:

Public website for the brand.
SEO landing page.
Product/category showcase.
App download links.
B2B registration CTA.
Contact information.
Branch information.
Structured data.
Fast loading.
Mobile-first design.
3.4 Web Super Admin Dashboard

Built with Next.js App Router.

Main purpose:

Full system control.
Product management.
Category management.
Branch management.
Inventory management.
User management.
Order management.
Finance reports.
RBAC permissions.
Coupons/offers.
Notifications.
B2B clients.
Delivery settings.
Website content management.
System settings.
4. Technology Stack
4.1 Backend & Web
Next.js App Router.
TypeScript.
Tailwind CSS.
Prisma ORM.
PostgreSQL.
Zod for validation.
JWT authentication.
bcrypt for password hashing.
Firebase Admin SDK for FCM.
PM2 for process management.
Nginx as reverse proxy.
Hostinger VPS as deployment environment.
4.2 Mobile
Flutter.
Dart.
Riverpod for state management.
Dio for API requests.
Firebase Messaging.
Flutter Local Notifications.
Secure Storage.
Melos monorepo.
Shared core package.
4.3 Database
PostgreSQL.
Prisma schema.
Relational structure.
Migration-based development.
Indexes for performance.
Soft delete where needed.
Audit logs for sensitive actions.
4.4 Optional Production Enhancements
Redis for caching and queue handling.
Cloudflare R2 or S3-compatible storage for images.
BullMQ for background jobs.
Sentry for error tracking.
Uptime monitoring.
Daily database backups.
CDN for static assets.
Cloudflare proxy/firewall.
5. Hosting Architecture — Hostinger VPS

The project must be deployed on Hostinger VPS, not Vercel.

5.1 Next.js Deployment

Next.js must run as a standalone Node.js app.

Recommended production setup:

npm run build
pm2 start npm --name market-alzaeem -- start
pm2 save
pm2 startup

Nginx reverse proxy should forward traffic to the internal Next.js port.

Example:

server {
    listen 80;
    server_name marketalzaeem.com www.marketalzaeem.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}

SSL must be added using Let’s Encrypt Certbot.

5.2 PostgreSQL

PostgreSQL can be:

Installed directly on the VPS.
Or managed through Hostinger database tools if available.
Or Dockerized for isolated deployment.

Recommended for full control: PostgreSQL installed on VPS or Dockerized.

5.3 Environment Variables

The system must use .env for sensitive values.

Example:

DATABASE_URL="postgresql://user:password@localhost:5432/market_alzaeem"

JWT_ACCESS_SECRET="strong_access_secret"
JWT_REFRESH_SECRET="strong_refresh_secret"

ACCESS_TOKEN_EXPIRES_IN="15m"
REFRESH_TOKEN_EXPIRES_IN="30d"

NEXT_PUBLIC_APP_URL="https://marketalzaeem.com"

FIREBASE_PROJECT_ID=""
FIREBASE_CLIENT_EMAIL=""
FIREBASE_PRIVATE_KEY=""

UPLOAD_PROVIDER="local"
UPLOAD_DIR="/var/www/market-alzaeem/uploads"

NODE_ENV="production"

Secrets must never be hardcoded.

6. Monorepo Structure

Recommended full project structure:

market-alzaeem/
├── apps/
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── lib/
│   │   ├── prisma/
│   │   ├── public/
│   │   ├── middleware.ts
│   │   ├── next.config.js
│   │   └── package.json
│   │
│   └── mobile_workspace/
│       ├── melos.yaml
│       ├── core_package/
│       ├── customer_app/
│       └── admin_app/
│
├── docs/
│   ├── api.md
│   ├── database.md
│   ├── deployment.md
│   ├── permissions.md
│   └── features.md
│
├── scripts/
│   ├── backup-db.sh
│   ├── deploy.sh
│   └── seed.ts
│
└── README.md
7. Flutter Mobile Monorepo

Mobile apps must be managed with melos.

mobile_workspace/
├── melos.yaml
├── core_package/
│   ├── lib/
│   │   ├── models/
│   │   ├── services/
│   │   ├── providers/
│   │   ├── network/
│   │   ├── storage/
│   │   ├── theme/
│   │   ├── widgets/
│   │   └── utils/
│
├── customer_app/
│   ├── lib/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── home/
│   │   │   ├── products/
│   │   │   ├── cart/
│   │   │   ├── checkout/
│   │   │   ├── orders/
│   │   │   ├── profile/
│   │   │   └── notifications/
│
└── admin_app/
    ├── lib/
    │   ├── features/
    │   │   ├── auth/
    │   │   ├── orders/
    │   │   ├── products/
    │   │   ├── inventory/
    │   │   ├── notifications/
    │   │   └── settings/

melos.yaml:

name: market_zaeem_mobile

packages:
  - "core_package"
  - "customer_app"
  - "admin_app"

scripts:
  get:
    run: melos exec -- flutter pub get

  analyze:
    run: melos exec -- flutter analyze

  build_runner:
    run: melos exec --depends-on="build_runner" -- dart run build_runner build --delete-conflicting-outputs
8. Authentication System

Authentication must be custom JWT-based.

8.1 Token Pattern

Use double-token pattern:

Access Token
Short-lived.
Used for API authorization.
Stored in memory on web where possible.
Sent with requests as Bearer token.
Refresh Token
Long-lived.
Web: HttpOnly Secure Cookie.
Mobile: Secure Storage.
Rotated on refresh.
Can be revoked.
8.2 Login Methods

Supported login methods:

Phone + password.
Optional future OTP login.
Admin login.
B2B account login.
Super admin login.
8.3 Password Handling
Hash passwords with bcrypt.
Never store plain passwords.
Add password reset flow.
Add account lock or rate limit after repeated failed attempts.
8.4 Auth APIs

Required endpoints:

POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout
POST /api/auth/change-password
POST /api/auth/forgot-password
POST /api/auth/reset-password
GET  /api/auth/me
POST /api/auth/fcm-token
DELETE /api/auth/fcm-token
9. RBAC — Roles & Permissions

The system must include role-based access control.

9.1 Roles
SUPER_ADMIN
ADMIN
MANAGER
BRANCH_MANAGER
ACCOUNTANT
INVENTORY_MANAGER
DELIVERY_MANAGER
DELIVERY_AGENT
SALES_REP
CUSTOMER
B2B_CUSTOMER
9.2 Permission Examples
products.view
products.create
products.update
products.delete
products.toggle_availability

orders.view
orders.update_status
orders.cancel
orders.assign_delivery
orders.refund

users.view
users.create
users.update
users.delete

finance.view
finance.export
finance.manage_expenses

inventory.view
inventory.adjust
inventory.transfer

branches.view
branches.create
branches.update

coupons.create
coupons.update
coupons.delete

settings.update
9.3 Permission Logic

Do not rely only on frontend protection.

Every API endpoint must verify:

User is authenticated.
User role is allowed.
User has required permission.
User belongs to the correct branch if branch-scoped.
Action is logged if sensitive.
10. Complete Database Schema — Enhanced Prisma Design

The basic schema must be expanded to support real production use.

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  SUPER_ADMIN
  ADMIN
  MANAGER
  BRANCH_MANAGER
  ACCOUNTANT
  INVENTORY_MANAGER
  DELIVERY_MANAGER
  DELIVERY_AGENT
  SALES_REP
  CUSTOMER
  B2B_CUSTOMER
}

enum CustomerType {
  B2C
  B2B
}

enum OrderStatus {
  PENDING
  ACCEPTED
  PREPARING
  READY
  OUT_FOR_DELIVERY
  DELIVERED
  CANCELLED
  REJECTED
  RETURNED
}

enum PaymentStatus {
  UNPAID
  PAID
  PARTIALLY_PAID
  REFUNDED
  FAILED
}

enum PaymentMethod {
  CASH_ON_DELIVERY
  CARD
  WALLET
  BANK_TRANSFER
  CREDIT
}

enum DiscountType {
  PERCENTAGE
  FIXED
}

enum NotificationType {
  ORDER_CREATED
  ORDER_STATUS_CHANGED
  PROMOTION
  SYSTEM
  LOW_STOCK
}

model User {
  id             Int          @id @default(autoincrement())
  name           String
  phone          String       @unique
  email          String?      @unique
  password       String
  role           Role         @default(CUSTOMER)
  customerType   CustomerType @default(B2C)
  isActive       Boolean      @default(true)
  isApprovedB2B  Boolean      @default(false)

  branchId       Int?
  branch         Branch?      @relation(fields: [branchId], references: [id])

  addresses      Address[]
  orders         Order[]
  cart           Cart?
  fcmTokens      FcmToken[]
  auditLogs      AuditLog[]

  b2bProfile     B2BProfile?

  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt
}

model B2BProfile {
  id                  Int      @id @default(autoincrement())
  userId              Int      @unique
  user                User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  companyName         String
  commercialRegister  String?
  taxNumber           String?
  businessType        String?
  creditLimit         Float    @default(0)
  currentCreditUsed   Float    @default(0)
  customDiscount      Float    @default(0)
  minOrderAmount      Float    @default(0)
  assignedSalesRepId  Int?

  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt
}

model Branch {
  id          Int       @id @default(autoincrement())
  name        String
  phone       String?
  address     String?
  city        String?
  isActive    Boolean   @default(true)

  users       User[]
  orders      Order[]
  inventory   InventoryItem[]

  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}

model Address {
  id          Int      @id @default(autoincrement())
  title       String?
  fullAddress String
  city        String?
  area        String?
  latitude    Float?
  longitude   Float?
  isDefault   Boolean  @default(false)

  userId      Int
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Category {
  id          Int       @id @default(autoincrement())
  name        String
  slug        String    @unique
  description String?
  imageUrl    String?
  isActive    Boolean   @default(true)
  sortOrder   Int       @default(0)

  products    Product[]

  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}

model Product {
  id              Int          @id @default(autoincrement())
  name            String
  slug            String       @unique
  sku             String?      @unique
  barcode         String?
  description     String?
  shortDescription String?

  price           Float
  wholesalePrice  Float?
  costPrice       Float?

  stock           Int          @default(0)
  minStockAlert   Int          @default(5)

  isActive        Boolean      @default(true)
  isFeatured      Boolean      @default(false)

  imageUrl        String?
  images          ProductImage[]

  categoryId      Int
  category        Category     @relation(fields: [categoryId], references: [id])

  inventory       InventoryItem[]
  orderItems      OrderItem[]
  cartItems       CartItem[]

  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt
}

model ProductImage {
  id        Int      @id @default(autoincrement())
  url       String
  alt       String?
  sortOrder Int      @default(0)

  productId Int
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
}

model InventoryItem {
  id          Int      @id @default(autoincrement())
  productId   Int
  product     Product  @relation(fields: [productId], references: [id])

  branchId    Int
  branch      Branch   @relation(fields: [branchId], references: [id])

  quantity    Int      @default(0)
  reservedQty Int      @default(0)

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@unique([productId, branchId])
}

model Cart {
  id        Int        @id @default(autoincrement())

  userId    Int        @unique
  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)

  items     CartItem[]

  createdAt DateTime   @default(now())
  updatedAt DateTime   @updatedAt
}

model CartItem {
  id        Int      @id @default(autoincrement())
  quantity  Int      @default(1)

  cartId    Int
  cart      Cart     @relation(fields: [cartId], references: [id], onDelete: Cascade)

  productId Int
  product   Product  @relation(fields: [productId], references: [id])

  @@unique([cartId, productId])
}

model Order {
  id              Int           @id @default(autoincrement())
  orderNumber     String        @unique

  totalAmount     Float
  subtotal        Float
  discountAmount  Float         @default(0)
  deliveryFee     Float         @default(0)

  status          OrderStatus   @default(PENDING)
  paymentStatus   PaymentStatus @default(UNPAID)
  paymentMethod   PaymentMethod @default(CASH_ON_DELIVERY)

  addressToShip   String
  customerNote    String?
  adminNote       String?

  userId          Int
  user            User          @relation(fields: [userId], references: [id])

  branchId        Int?
  branch          Branch?       @relation(fields: [branchId], references: [id])

  couponId        Int?
  coupon          Coupon?       @relation(fields: [couponId], references: [id])

  deliveryAgentId Int?

  items           OrderItem[]
  statusHistory   OrderStatusHistory[]
  payments        Payment[]

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt
}

model OrderItem {
  id        Int     @id @default(autoincrement())
  quantity  Int
  price     Float
  total     Float

  orderId   Int
  order     Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)

  productId Int
  product   Product @relation(fields: [productId], references: [id])
}

model OrderStatusHistory {
  id          Int         @id @default(autoincrement())
  status      OrderStatus
  note        String?

  orderId     Int
  order       Order       @relation(fields: [orderId], references: [id], onDelete: Cascade)

  changedById Int?
  createdAt   DateTime    @default(now())
}

model Coupon {
  id              Int          @id @default(autoincrement())
  code            String       @unique
  discountType    DiscountType
  discountValue   Float
  maxDiscount     Float?
  minOrderAmount  Float?
  usageLimit      Int?
  usedCount       Int          @default(0)
  isActive        Boolean      @default(true)

  orders          Order[]

  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt
}

model Payment {
  id            Int           @id @default(autoincrement())
  amount        Float
  method        PaymentMethod
  status        PaymentStatus
  transactionId String?
  note          String?

  orderId       Int
  order         Order         @relation(fields: [orderId], references: [id], onDelete: Cascade)

  createdAt     DateTime      @default(now())
}

model FcmToken {
  id        Int      @id @default(autoincrement())
  token     String   @unique
  deviceId  String?
  platform  String?
  appType   String?

  userId    Int
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Notification {
  id        Int              @id @default(autoincrement())
  title     String
  body      String
  type      NotificationType
  data      Json?
  isRead    Boolean          @default(false)

  userId    Int?
  createdAt DateTime         @default(now())
}

model AuditLog {
  id          Int      @id @default(autoincrement())
  action      String
  entity      String
  entityId    String?
  oldValue    Json?
  newValue    Json?
  ipAddress   String?

  userId      Int?
  user        User?    @relation(fields: [userId], references: [id])

  createdAt   DateTime @default(now())
}

model Setting {
  id        Int      @id @default(autoincrement())
  key       String   @unique
  value     Json
  group     String?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
11. Customer App Features
11.1 Authentication

Customer app must support:

Register with name, phone, password.
Login with phone and password.
Save token securely.
Auto-refresh token.
Logout.
Edit profile.
Change password.
Save FCM token.
Handle expired sessions.
11.2 Home Screen

Home screen should include:

Brand header.
Search bar.
Category carousel.
Promotional banners.
Featured products.
Best sellers.
Latest offers.
Quick reorder.
B2B CTA if user is normal customer.
Cart shortcut.
Notification shortcut.
11.3 Products

Product module must support:

Product listing.
Category filtering.
Search by name.
Sort by price/latest/popular.
Product details page.
Product images gallery.
Product price.
Wholesale price if B2B approved.
Stock availability.
Add to cart.
Quantity selector.
Related products.
Product description.
Product SKU/barcode if needed.
11.4 Cart

Cart must support:

Add item.
Remove item.
Increase quantity.
Decrease quantity.
Clear cart.
Validate stock before checkout.
Show subtotal.
Show discount.
Show delivery fee.
Show total.
Apply coupon.
Handle unavailable products.
Handle changed prices.
11.5 Checkout

Checkout must support:

Select address.
Add new address.
Select payment method.
Add customer notes.
Review order.
Place order.
Validate stock.
Calculate price based on customer type.
Create order.
Clear cart after order.
Send notification to admins.
Show confirmation screen.
11.6 Orders

Orders module must support:

Current orders.
Previous orders.
Order details.
Order status tracking.
Cancel order if allowed.
Reorder.
View invoice summary.
Receive notification when status changes.
11.7 B2B Customer Features

B2B customer must support:

Apply for business account.
Submit company name.
Submit tax number.
Submit commercial register.
View approval status.
See wholesale prices after approval.
Place bulk orders.
Minimum order amount.
Request quotation.
Reorder previous wholesale order.
See credit limit if enabled.
View unpaid invoices if credit is enabled.
11.8 Notifications

Customer receives notifications for:

Order created.
Order accepted.
Order preparing.
Order out for delivery.
Order delivered.
Order cancelled.
Promotions.
Coupons.
System announcements.
12. Admin Mobile App Features
12.1 Admin Login

Admin app must allow only authorized roles:

SUPER_ADMIN
ADMIN
MANAGER
BRANCH_MANAGER
DELIVERY_MANAGER
INVENTORY_MANAGER

Unauthorized customers must not access admin app.

12.2 New Order Ringing System

This is a critical feature.

When a new order is created:

Backend saves order.
Backend finds admins/managers/branch managers.
Backend gets FCM tokens.
Backend sends high-priority FCM data message.
Admin app receives the message.
Admin app triggers local notification.
Admin app plays custom ringtone.
Ringtone continues or repeats until admin opens/acknowledges order.
Admin can stop sound by accepting/rejecting/viewing order.
12.3 Notification Payload

Backend must send FCM Data Message, not only notification message.

Example:

{
  "type": "ORDER_CREATED",
  "orderId": "123",
  "orderNumber": "ORD-000123",
  "title": "New Order",
  "body": "A new order has been placed",
  "sound": "cash_register",
  "priority": "high"
}
12.4 Admin Order Screen

Admin order screen must include:

New orders.
Pending orders.
Preparing orders.
Out for delivery orders.
Delivered orders.
Cancelled orders.
Filter by branch.
Filter by status.
Search by order number/customer phone.
Order details.
Customer phone.
Customer address.
Items list.
Total amount.
Payment method.
Notes.
Status update buttons.
12.5 Order Actions

Admin can:

Accept order.
Reject order.
Start preparing.
Mark as ready.
Mark as out for delivery.
Mark as delivered.
Cancel order.
Add admin note.
Assign delivery agent.
Call customer.
View map location if coordinates exist.
12.6 Product Quick Controls

Admin app must support:

View product list.
Search products.
Toggle product availability.
Update stock.
Mark item out of stock.
View low-stock products.
Quick edit price if permission allows.
13. Web Dashboard Features
13.1 Dashboard Home

Dashboard home must show:

Total sales.
Today sales.
Pending orders.
Active orders.
Delivered orders.
Cancelled orders.
Top products.
Low stock alerts.
New customers.
B2B pending approvals.
Branch performance.
Payment summary.
Recent activity log.
13.2 Product Management

Admin can:

Add product.
Edit product.
Delete or soft-delete product.
Upload images.
Set category.
Set price.
Set wholesale price.
Set cost price.
Set stock.
Set SKU.
Set barcode.
Toggle active/inactive.
Set featured product.
Manage gallery.
View product performance.
13.3 Category Management

Admin can:

Add category.
Edit category.
Upload category image.
Set slug.
Set SEO title.
Set SEO description.
Reorder categories.
Activate/deactivate category.
13.4 Order Management

Dashboard must include:

Full order table.
Order filters.
Search.
Export orders.
View order details.
Update status.
Assign branch.
Assign delivery.
Add payment.
Print invoice.
Cancel order.
Add internal note.
View status history.
View customer details.
13.5 Branch Management

Admin can:

Add branch.
Edit branch.
Set branch phone.
Set branch address.
Assign users to branch.
View branch inventory.
View branch orders.
View branch sales.
Enable/disable branch.
13.6 Inventory Management

Inventory module must support:

Global inventory view.
Branch inventory view.
Stock adjustment.
Stock transfer between branches.
Low stock alerts.
Reserved stock.
Stock movement history.
Product availability.
Inventory export.
13.7 B2B Management

Dashboard must support:

View B2B registration requests.
Approve B2B account.
Reject B2B account.
Set wholesale discount.
Set credit limit.
Set minimum order amount.
Assign sales representative.
View B2B orders.
View unpaid credit.
View B2B invoices.
Add custom notes.
13.8 Customer Management

Admin can:

View customers.
Search customers.
View customer orders.
View customer addresses.
Activate/deactivate account.
Change role.
Convert customer to B2B.
View customer lifetime value.
View last order.
13.9 Finance Module

Finance module must show:

Total revenue.
Revenue by branch.
Revenue by payment method.
Revenue by customer type.
B2C sales.
B2B sales.
Cash on delivery totals.
Paid/unpaid orders.
Refunds.
Delivery fees.
Discounts.
Gross profit if cost price exists.
Export financial reports.
13.10 Coupons & Offers

Admin can:

Create coupon.
Set fixed discount.
Set percentage discount.
Set minimum order.
Set maximum discount.
Set usage limit.
Activate/deactivate coupon.
Track coupon usage.
13.11 Notifications Center

Admin can:

Send notification to all customers.
Send notification to B2B customers.
Send notification to specific user.
Send promotional push.
View sent notifications.
View failed FCM tokens.
Remove invalid tokens.
13.12 Website CMS Settings

Dashboard should allow editing:

Landing page hero title.
Hero subtitle.
Banners.
Contact phone.
WhatsApp number.
Social links.
About content.
Branches displayed on website.
SEO meta title.
SEO meta description.
OpenGraph image.
13.13 System Settings

System settings should include:

Store name.
Currency.
Tax percentage.
Delivery fee.
Minimum order amount.
B2B minimum order amount.
Order cancellation rules.
Notification sound settings.
Maintenance mode.
App version control.
Support contacts.
14. Landing Page Features

The landing page must be professional, fast, SEO-friendly, and conversion-focused.

Sections:

Hero section.
About Market Al Zaeem.
Product categories.
Featured products.
B2C benefits.
B2B wholesale benefits.
App download CTA.
Branches.
Contact section.
WhatsApp CTA.
FAQ.
Footer.

SEO requirements:

Dynamic metadata.
Arabic-friendly URLs if needed.
OpenGraph tags.
Twitter cards.
JSON-LD structured data.
Sitemap.
robots.txt.
Fast image optimization.
Semantic HTML.
Server-side rendering for public pages.
15. API Structure

Recommended API structure:

/api/auth/*
/api/users/*
/api/customers/*
/api/b2b/*
/api/products/*
/api/categories/*
/api/cart/*
/api/orders/*
/api/admin/orders/*
/api/admin/products/*
/api/admin/inventory/*
/api/admin/branches/*
/api/admin/reports/*
/api/admin/coupons/*
/api/admin/notifications/*
/api/settings/*
/api/uploads/*
15.1 Product APIs
GET    /api/products
GET    /api/products/:id
POST   /api/admin/products
PATCH  /api/admin/products/:id
DELETE /api/admin/products/:id
PATCH  /api/admin/products/:id/toggle
15.2 Cart APIs
GET    /api/cart
POST   /api/cart/items
PATCH  /api/cart/items/:id
DELETE /api/cart/items/:id
DELETE /api/cart
15.3 Order APIs
POST   /api/orders
GET    /api/orders/my
GET    /api/orders/:id
PATCH  /api/orders/:id/cancel

GET    /api/admin/orders
GET    /api/admin/orders/:id
PATCH  /api/admin/orders/:id/status
PATCH  /api/admin/orders/:id/assign-branch
PATCH  /api/admin/orders/:id/assign-delivery
15.4 B2B APIs
POST  /api/b2b/apply
GET   /api/b2b/profile
GET   /api/admin/b2b/requests
PATCH /api/admin/b2b/:userId/approve
PATCH /api/admin/b2b/:userId/reject
PATCH /api/admin/b2b/:userId/settings
16. Order Creation Logic

When customer places an order:

Validate user authentication.
Get cart.
Validate cart is not empty.
Validate all products are active.
Validate stock.
Detect customer type.
Apply correct prices:
B2C price for normal customers.
Wholesale price/custom discount for B2B.
Apply coupon if valid.
Calculate subtotal.
Calculate delivery fee.
Calculate total.
Create order.
Create order items with historical prices.
Reduce or reserve stock.
Clear cart.
Create status history.
Send FCM data message to admins.
Create notification record.
Return order confirmation.
17. Order Status Flow

Recommended order status flow:

PENDING
→ ACCEPTED
→ PREPARING
→ READY
→ OUT_FOR_DELIVERY
→ DELIVERED

Alternative flows:

PENDING → REJECTED
PENDING → CANCELLED
ACCEPTED → CANCELLED
DELIVERED → RETURNED

Each status change must:

Be permission-protected.
Create status history.
Notify customer.
Update dashboard.
Optionally trigger financial logic.
18. Real-Time Notification Logic
18.1 Backend

Use Firebase Admin SDK.

Function:

sendNewOrderNotification(orderId: number)

Logic:

Get order.
Get branch if assigned.
Get admins/managers/branch managers.
Get valid FCM tokens.
Send high-priority data message.
Remove invalid tokens if Firebase returns token errors.
Save notification record.
18.2 Flutter Admin App

Must handle:

Foreground message.
Background message.
Terminated app message.
Local notification.
Custom ringtone.
Open order details when tapping notification.
Stop ringtone after action.

Important:

Android supports more reliable background ringing.
iOS has stricter limitations, so the app should still show critical notification behavior as much as allowed.
19. Uploads & Media

Product/category images must be handled professionally.

19.1 Development Option

Store locally in:

/public/uploads
19.2 Production Recommended Option

Use external object storage:

Cloudflare R2.
AWS S3.
DigitalOcean Spaces.
Any S3-compatible provider.

Reason:

Better performance.
Easier backup.
Safer deployment.
Avoid losing files during redeploy.
19.3 Upload Security

Uploads must validate:

File type.
File size.
Image dimensions.
Allowed extensions.
Random file names.
No executable files.
No unsafe SVG unless sanitized.
20. UI/UX Direction

The whole platform must look premium, modern, clean, and easy.

20.1 Visual Style
Arabic-first design.
RTL support.
Clean dashboard.
Large readable tables.
Clear order statuses.
Strong contrast.
Mobile-first.
Modern cards.
Smooth loading states.
Empty states.
Error states.
Skeleton loaders.
Toast notifications.
20.2 Customer App UI

Must feel like:

Fast grocery/retail app.
Simple cart.
Big product images.
Clear price.
Easy reorder.
Fast checkout.
20.3 Admin App UI

Must feel like:

Operations control room.
Orders are priority.
New orders must be impossible to miss.
Big action buttons.
Loud alert.
Clear status colors.
Minimal taps.
20.4 Dashboard UI

Must feel like:

Professional ERP-lite dashboard.
Clear sidebar.
Strong filters.
Export buttons.
Charts.
Financial cards.
Data tables.
Role-based menu visibility.
21. Security Requirements

The system must include:

Password hashing.
JWT secrets.
Refresh token rotation.
Secure cookies.
CORS control.
Rate limiting.
Input validation using Zod.
SQL injection protection through Prisma.
RBAC on backend.
File upload validation.
Audit logs.
Error handling without leaking secrets.
Environment variables.
HTTPS only.
Secure headers.
Admin route protection.
Branch-level access control.
API response normalization.
22. Performance Requirements

The system must be optimized for:

Fast product listing.
Pagination.
Search indexes.
Lazy loading images.
Optimized mobile API responses.
Avoiding N+1 queries.
Prisma select/include optimization.
Caching public data.
Database indexes on:
phone
role
product slug
category slug
orderNumber
order status
createdAt
branchId
23. Error Handling Standard

All APIs must return consistent responses.

Success:

{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}

Error:

{
  "success": false,
  "message": "Something went wrong",
  "errorCode": "VALIDATION_ERROR",
  "errors": []
}

Never expose raw server errors to users.

24. Admin Dashboard Pages

Required dashboard routes:

/dashboard
/dashboard/orders
/dashboard/orders/[id]
/dashboard/products
/dashboard/products/create
/dashboard/products/[id]/edit
/dashboard/categories
/dashboard/customers
/dashboard/b2b
/dashboard/branches
/dashboard/inventory
/dashboard/coupons
/dashboard/reports
/dashboard/notifications
/dashboard/users
/dashboard/roles
/dashboard/settings
/dashboard/audit-logs
25. Customer App Screens

Required customer app screens:

SplashScreen
OnboardingScreen
LoginScreen
RegisterScreen
HomeScreen
CategoriesScreen
ProductListScreen
ProductDetailsScreen
CartScreen
CheckoutScreen
AddressScreen
OrderSuccessScreen
OrdersScreen
OrderDetailsScreen
ProfileScreen
NotificationsScreen
B2BApplicationScreen
SupportScreen
26. Admin App Screens

Required admin app screens:

AdminSplashScreen
AdminLoginScreen
AdminHomeScreen
NewOrdersScreen
OrderDetailsScreen
ActiveOrdersScreen
CompletedOrdersScreen
ProductsQuickControlScreen
InventoryScreen
NotificationsScreen
SettingsScreen
27. Reports & Analytics

Reports must include:

Sales by day.
Sales by branch.
Sales by category.
Sales by product.
Sales by customer type.
B2C vs B2B.
Payment method report.
Coupon usage report.
Cancelled orders report.
Low stock report.
Top customers.
Top B2B clients.
Delivery performance.
Gross profit if cost price exists.

Reports should support:

Date range filter.
Branch filter.
Export CSV.
Export Excel.
Print view.
28. Future Features

The architecture must be ready for future expansion.

28.1 Payment Gateway

Future support for:

Online card payments.
Mobile wallets.
Bank transfer confirmation.
Payment webhook handling.
Refunds.
Partial payments.
B2B credit payments.
28.2 Delivery System

Future support for:

Delivery agent app.
Live location tracking.
Delivery zones.
Delivery fees by area.
Delivery assignment algorithm.
Proof of delivery.
Failed delivery reason.
28.3 Loyalty System

Future support for:

Points.
Wallet balance.
Cashback.
Referral codes.
VIP customers.
B2B tier pricing.
28.4 AI Features

Future support for:

AI product description generator.
AI sales insights.
AI low stock prediction.
AI customer segmentation.
AI recommended products.
AI demand forecasting.
AI chatbot for support.
28.5 Multi-Vendor / Multi-Branch Expansion

Future support for:

Multiple stores.
Multiple vendors.
Vendor dashboard.
Commission system.
Store-specific products.
Branch-specific pricing.
28.6 POS Integration

Future support for:

In-store sales.
Barcode scanner.
Receipt printing.
Cashier users.
Daily shift closing.
POS inventory sync.
29. Development Rules for AI Agent

The AI agent must follow these rules:

Write clean production-ready TypeScript.
Use reusable components.
Use strict validation.
Never hardcode secrets.
Use Prisma singleton client.
Protect all admin APIs.
Use RBAC properly.
Use pagination for large lists.
Use consistent API responses.
Add clear error handling.
Keep mobile shared logic inside core_package.
Keep customer and admin app separate.
Make UI RTL-ready.
Avoid messy code.
Write scalable folder structure.
Add seed data.
Add deployment documentation.
Add environment variable examples.
Add database indexes.
Make every critical action auditable.
30. Immediate Build Order for AI Agent

Start implementation in this order:

Initialize Next.js App Router project.
Configure TypeScript, Tailwind, ESLint.
Configure Prisma.
Create enhanced Prisma schema.
Create PostgreSQL migration.
Create Prisma singleton.
Create shared API response helper.
Create Zod validation helpers.
Create auth utilities.
Create register/login/refresh/logout APIs.
Create RBAC middleware/helper.
Create dashboard layout.
Create product/category APIs.
Create cart APIs.
Create order creation API.
Create Firebase Admin notification service.
Create admin order management APIs.
Create dashboard order pages.
Create product management pages.
Initialize Flutter melos workspace.
Build core_package network/auth/storage.
Build customer app auth/home/products/cart/checkout.
Build admin app auth/orders/notification ringing.
Add deployment config for Hostinger.
Add documentation.
31. Critical Acceptance Criteria

The project is not complete unless:

Customer can register and login.
Customer can browse products.
Customer can add to cart.
Customer can place order.
Admin receives loud notification for new order.
Admin can update order status.
Customer receives order status notification.
Super admin can manage products.
Super admin can manage categories.
Super admin can view orders.
Super admin can manage users.
B2B customer flow exists.
Dashboard is protected.
APIs are protected.
PostgreSQL works correctly.
Prisma migrations work.
PM2 deployment works.
Nginx reverse proxy works.
Environment variables are documented.
System supports RTL Arabic UI.
Code is clean and scalable.
32. Final Instruction to AI Agent

Build this system as a real production-grade platform, not a simple prototype.

Always think about:

Scalability.
Security.
Clean architecture.
Real business operations.
Admin usability.
Mobile performance.
Hostinger deployment.
Future expansion.
B2C and B2B logic.
Real-time order handling.
Professional UI/UX.

Every feature must be implemented in a way that can grow later without rewriting the whole project.