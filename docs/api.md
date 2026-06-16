# Market Al Zaeem - API Documentation

## Base URL
```
https://marketalzaeem.com/api
```

## Authentication
All protected endpoints require `Authorization: Bearer <access_token>` header.

### Endpoints

#### POST /api/auth/register
Register new customer account.

#### POST /api/auth/login
Login with phone and password. Returns access + refresh tokens.

#### POST /api/auth/refresh
Refresh access token using refresh token.

#### POST /api/auth/logout
Invalidate refresh token and clear session.

#### GET /api/auth/me
Get current authenticated user profile.

#### POST /api/auth/change-password
Change password (requires current password).

#### POST /api/auth/fcm-token
Save FCM token for push notifications.

## Products

### GET /api/products
Public. List products with pagination, filtering, search.

Query params:
- `page` (default: 1)
- `limit` (default: 20)
- `categoryId`
- `search`
- `sort` (price, name, createdAt)
- `order` (asc, desc)
- `featured` (true/false)
- `minPrice`, `maxPrice`

### GET /api/products/:id
Public. Get product details by ID or slug.

## Cart

### GET /api/cart
Get current user's cart.

### POST /api/cart/items
Add item to cart. Body: `{ productId, quantity }`

### PATCH /api/cart/items/:id
Update cart item quantity.

### DELETE /api/cart/items/:id
Remove item from cart.

## Orders

### POST /api/orders
Place new order. Body: `{ addressId, paymentMethod, customerNote?, couponCode?, branchId? }`

### GET /api/orders/my
Get current user's orders.

### GET /api/orders/:id
Get order details.

### PATCH /api/orders/:id/cancel
Cancel order (only pending orders).

## Admin Endpoints

All admin endpoints require admin role authentication.

### GET /api/admin/orders
List all orders with filtering.

### PATCH /api/admin/orders/:id
Update order status, assign branch, add notes.

### GET/POST /api/admin/products
List/create products.

### GET/PATCH/DELETE /api/admin/products/:id
Manage individual product.

### GET/POST/PATCH/DELETE /api/admin/categories
Category CRUD.

### GET/POST/PATCH /api/admin/branches
Branch management.

### GET/POST/PATCH /api/admin/inventory
Inventory management.

### GET/POST/PATCH/DELETE /api/admin/coupons
Coupon management.

### GET/POST /api/admin/notifications
Send and view notifications.

### GET/POST/PATCH /api/admin/users
User management.

### GET /api/admin/reports
Financial reports and analytics.

### GET /api/admin/settings
System settings management.

## B2B

### POST /api/b2b/apply
Submit B2B application.

### GET /api/b2b/profile
Get B2B profile.

### GET /api/admin/b2b/requests
View pending B2B applications.

### PATCH /api/admin/b2b/:id/approve
Approve B2B application.

### PATCH /api/admin/b2b/:id/reject
Reject B2B application.
