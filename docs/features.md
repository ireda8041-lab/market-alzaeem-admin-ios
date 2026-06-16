# Market Al Zaeem - Features Documentation

## Core Features

### 1. Multi-Customer Type Support
- **B2C**: Regular retail customers with standard pricing
- **B2B**: Wholesale customers with special pricing, credit limits, custom discounts

### 2. Authentication System
- JWT-based (Access + Refresh tokens)
- Phone number + password login
- Password hashing with bcrypt
- Refresh token rotation
- HttpOnly secure cookies (web) / Secure storage (mobile)
- Account lockout protection (rate limiting)
- Password reset flow

### 3. Product Management
- Full CRUD with soft-delete
- Multi-image gallery support
- SKU & Barcode fields
- Category assignment
- Wholesale & cost price tracking
- Featured product highlighting
- Stock management with alerts
- Product availability toggle

### 4. Order Management
- Complete order lifecycle (PENDING → DELIVERED)
- Branch assignment
- Delivery agent assignment
- Coupon/discount application
- B2B pricing logic
- Payment tracking
- Status history audit trail
- Admin notes

### 5. Real-Time Notifications
- Firebase Cloud Messaging (FCM)
- High-priority data messages for new orders
- Customer order status updates
- Low stock alerts
- Promotional broadcasts
- Invalid FCM token cleanup

### 6. Inventory Management
- Per-branch stock tracking
- Stock adjustment
- Inter-branch stock transfers
- Low stock alerts
- Reserved quantity tracking

### 7. Financial Reporting
- Revenue by day/branch/category/payment method
- B2C vs B2B segmentation
- Coupon usage tracking
- Gross profit calculation
- Export-ready data

### 8. B2B Management
- Business account application & approval
- Company profile (tax number, commercial register)
- Credit limit management
- Custom discount rates
- Minimum order amounts
- Sales representative assignment

### 9. RBAC (Role-Based Access Control)
- 11 predefined roles
- 30+ granular permissions
- Branch-level access scoping
- Audit logging for sensitive actions

### 10. SEO & Marketing
- Server-side rendered landing page
- JSON-LD structured data
- OpenGraph & Twitter cards
- Arabic-first RTL design
- Dynamic sitemap
- robots.txt configuration
