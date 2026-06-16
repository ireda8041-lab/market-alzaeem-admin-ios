# Market Al Zaeem - Database Schema

## Entity-Relationship Overview

The database consists of 20 tables designed for a production B2C/B2B e-commerce platform.

### Core Entities

```
User ─── B2BProfile (1:1)
User ─── Address (1:N)
User ─── Order (1:N)
User ─── Cart (1:1)
User ─── FcmToken (1:N)
User ─── AuditLog (1:N)
Branch ─── User (1:N)
Branch ─── Order (1:N)
Branch ─── InventoryItem (1:N)
Category ─── Product (1:N)
Product ─── ProductImage (1:N)
Product ─── InventoryItem (1:N)
Product ─── OrderItem (1:N)
Product ─── CartItem (1:N)
Cart ─── CartItem (1:N)
Order ─── OrderItem (1:N)
Order ─── OrderStatusHistory (1:N)
Order ─── Payment (1:N)
Order ─── Coupon (N:1)
```

### Key Indexes

| Table | Index | Purpose |
|-------|-------|---------|
| User | phone | Login lookup |
| User | role | Role-based queries |
| User | branchId | Branch user list |
| Product | slug | Product URL lookup |
| Product | categoryId | Category filter |
| Product | isActive, isFeatured | Listing filters |
| Order | orderNumber | Order search |
| Order | status | Status filter |
| Order | userId, branchId | Relationship queries |
| Order | createdAt | Date range reports |
| Category | slug | Category URL lookup |
| InventoryItem | branchId | Branch inventory |
| InventoryItem | [productId, branchId] | Unique per-branch stock |

### Enums

- **Role**: SUPER_ADMIN, ADMIN, MANAGER, BRANCH_MANAGER, ACCOUNTANT, INVENTORY_MANAGER, DELIVERY_MANAGER, DELIVERY_AGENT, SALES_REP, CUSTOMER, B2B_CUSTOMER
- **CustomerType**: B2C, B2B
- **OrderStatus**: PENDING, ACCEPTED, PREPARING, READY, OUT_FOR_DELIVERY, DELIVERED, CANCELLED, REJECTED, RETURNED
- **PaymentStatus**: UNPAID, PAID, PARTIALLY_PAID, REFUNDED, FAILED
- **PaymentMethod**: CASH_ON_DELIVERY, CARD, WALLET, BANK_TRANSFER, CREDIT
- **DiscountType**: PERCENTAGE, FIXED
- **NotificationType**: ORDER_CREATED, ORDER_STATUS_CHANGED, PROMOTION, SYSTEM, LOW_STOCK

### Soft Delete Strategy

Products and Categories use soft-delete via `isActive` flag instead of permanent deletion. This preserves order history and analytics.

### Audit Trail

All sensitive actions are logged in the `AuditLog` table with:
- Action type
- Entity affected
- Old/new values (JSON)
- User who performed the action
- IP address
- Timestamp
