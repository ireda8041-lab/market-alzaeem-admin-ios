import { describe, it, expect, beforeAll } from "vitest";
import { newDb } from "pg-mem";

const pgMemSchema = `
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN','ADMIN','MANAGER','BRANCH_MANAGER','ACCOUNTANT','INVENTORY_MANAGER','DELIVERY_MANAGER','DELIVERY_AGENT','SALES_REP','CUSTOMER','B2B_CUSTOMER');
CREATE TYPE "CustomerType" AS ENUM ('B2C','B2B');
CREATE TYPE "UnitOfMeasure" AS ENUM ('PIECE','KG','GRAM','LITER','ML','PACK','BOX','METER','CM');
CREATE TYPE "StockMovementType" AS ENUM ('PURCHASE_RECEIPT','SALE','RETURN','ADJUSTMENT_IN','ADJUSTMENT_OUT','TRANSFER_IN','TRANSFER_OUT','DAMAGED','EXPIRED','PROMOTION');
CREATE TYPE "GRNItemCondition" AS ENUM ('GOOD','DAMAGED','EXPIRED','DEFECTIVE');
CREATE TYPE "CommissionStatus" AS ENUM ('PENDING','APPROVED','PAID','CANCELLED');
CREATE TYPE "ReferralRewardType" AS ENUM ('POINTS','WALLET_CREDIT','DISCOUNT_COUPON');
CREATE TYPE "ReviewModerationStatus" AS ENUM ('PENDING','APPROVED','REJECTED','FLAGGED');
CREATE TYPE "OrderStatus" AS ENUM ('PENDING','ACCEPTED','PREPARING','READY','OUT_FOR_DELIVERY','DELIVERED','CANCELLED','REJECTED','RETURNED');
CREATE TYPE "PaymentStatus" AS ENUM ('UNPAID','PAID','PARTIALLY_PAID','REFUNDED','FAILED');
CREATE TYPE "PaymentMethod" AS ENUM ('CASH_ON_DELIVERY','CARD','WALLET','BANK_TRANSFER','CREDIT');
CREATE TYPE "DiscountType" AS ENUM ('PERCENTAGE','FIXED');
CREATE TYPE "NotificationType" AS ENUM ('ORDER_CREATED','ORDER_STATUS_CHANGED','PROMOTION','SYSTEM','LOW_STOCK','WALLET_CREDIT','REFERRAL_REWARD','FINANCIAL_SETTLEMENT','SUPPLIER_BILL');
CREATE TYPE "WalletTransactionType" AS ENUM ('ORDER_CASHBACK','REFERRAL_REWARD','POINTS_REDEEM','POINTS_EARNED','MANUAL_ADJUSTMENT','REFUND','TOP_UP','WITHDRAWAL','COMMISSION_PAYOUT','PROMOTION_BONUS');
CREATE TYPE "VipTier" AS ENUM ('BRONZE','SILVER','GOLD','PLATINUM');
CREATE TYPE "DeliveryAssignmentStatus" AS ENUM ('ASSIGNED','ACCEPTED','PICKED_UP','DELIVERED','RETURNED','CANCELLED');
CREATE TYPE "ShiftStatus" AS ENUM ('OPEN','CLOSED');
CREATE TYPE "PurchaseOrderStatus" AS ENUM ('DRAFT','PENDING_APPROVAL','APPROVED','SENT','PARTIALLY_RECEIVED','RECEIVED','CANCELLED');
CREATE TYPE "ReturnStatus" AS ENUM ('PENDING','APPROVED','REJECTED','INSPECTING','REFUNDED','CLOSED');
CREATE TYPE "RefundMethod" AS ENUM ('WALLET','BANK_TRANSFER','CASH','ORIGINAL_PAYMENT');

CREATE TABLE "Branch" (id SERIAL PRIMARY KEY, name VARCHAR(200) NOT NULL, phone VARCHAR(20), address VARCHAR(500), city VARCHAR(100), "isActive" BOOLEAN DEFAULT true, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
CREATE TABLE "User" (id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL, phone VARCHAR(20) UNIQUE NOT NULL, "normalizedPhone" VARCHAR(20) UNIQUE NOT NULL, email VARCHAR(255) UNIQUE, password TEXT NOT NULL, role "Role" DEFAULT 'CUSTOMER', "customerType" "CustomerType" DEFAULT 'B2C', "isActive" BOOLEAN DEFAULT true, "isApprovedB2B" BOOLEAN DEFAULT false, "branchId" INT REFERENCES "Branch"(id), "refreshTokenHash" TEXT, "resetTokenHash" TEXT, "resetTokenExpires" TIMESTAMP, "failedLoginAttempts" INT DEFAULT 0, "lockedUntil" TIMESTAMP, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
CREATE TABLE "B2BProfile" (id SERIAL PRIMARY KEY, "userId" INT UNIQUE REFERENCES "User"(id), "companyName" VARCHAR(200) NOT NULL, "commercialRegister" VARCHAR(100), "taxNumber" VARCHAR(100), "businessType" VARCHAR(100), "creditLimit" DECIMAL(12,2) DEFAULT 0, "currentCreditUsed" DECIMAL(12,2) DEFAULT 0, "customDiscount" DECIMAL(5,2) DEFAULT 0, "minOrderAmount" DECIMAL(12,2) DEFAULT 0, "assignedSalesRepId" INT, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
CREATE TABLE "Address" (id SERIAL PRIMARY KEY, title VARCHAR(100), "fullAddress" VARCHAR(500) NOT NULL, city VARCHAR(100), area VARCHAR(100), "postalCode" VARCHAR(20), country VARCHAR(2) DEFAULT 'EG', latitude DECIMAL(10,8), longitude DECIMAL(11,8), "isDefault" BOOLEAN DEFAULT false, "userId" INT REFERENCES "User"(id), "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
CREATE TABLE "Category" (id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL, slug VARCHAR(100) UNIQUE NOT NULL, description VARCHAR(500), "imageUrl" TEXT, "isActive" BOOLEAN DEFAULT true, "sortOrder" INT DEFAULT 0, "seoTitle" VARCHAR(200), "seoDesc" VARCHAR(500), "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
CREATE TABLE "Product" (id SERIAL PRIMARY KEY, name VARCHAR(200) NOT NULL, slug VARCHAR(200) UNIQUE NOT NULL, sku VARCHAR(100) UNIQUE, barcode VARCHAR(100) UNIQUE, description TEXT, "shortDescription" VARCHAR(500), price DECIMAL(12,2) NOT NULL, "wholesalePrice" DECIMAL(12,2), "costPrice" DECIMAL(12,2), "discountedPrice" DECIMAL(12,2), "minStockAlert" INT DEFAULT 5, "isActive" BOOLEAN DEFAULT true, "isFeatured" BOOLEAN DEFAULT false, "imageUrl" TEXT, "categoryId" INT REFERENCES "Category"(id), "vendorId" INT, "baseUnit" "UnitOfMeasure" DEFAULT 'PIECE', "weightGrams" INT, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false, CONSTRAINT "Product_price_positive" CHECK (price >= 0));
CREATE TABLE "ProductImage" (id SERIAL PRIMARY KEY, url TEXT NOT NULL, alt VARCHAR(200), "isPrimary" BOOLEAN DEFAULT false, "sortOrder" INT DEFAULT 0, "productId" INT REFERENCES "Product"(id));
CREATE TABLE "ProductUnit" (id SERIAL PRIMARY KEY, "productId" INT REFERENCES "Product"(id), unit "UnitOfMeasure" NOT NULL, "conversionFactor" DECIMAL(10,4) DEFAULT 1, "isBase" BOOLEAN DEFAULT false, "createdAt" TIMESTAMP DEFAULT now(), UNIQUE("productId", unit));
CREATE TABLE "InventoryItem" (id SERIAL PRIMARY KEY, "productId" INT REFERENCES "Product"(id), "branchId" INT REFERENCES "Branch"(id), quantity INT DEFAULT 0, "reservedQty" INT DEFAULT 0, version INT DEFAULT 0, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false, UNIQUE("productId","branchId"), CONSTRAINT "reserved_lte_qty" CHECK ("reservedQty" <= quantity));
CREATE TABLE "Cart" (id SERIAL PRIMARY KEY, "userId" INT UNIQUE REFERENCES "User"(id), "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now());
CREATE TABLE "CartItem" (id SERIAL PRIMARY KEY, quantity INT DEFAULT 1, "cartId" INT REFERENCES "Cart"(id), "productId" INT REFERENCES "Product"(id), UNIQUE("cartId","productId"));
CREATE TABLE "Coupon" (id SERIAL PRIMARY KEY, code VARCHAR(50) UNIQUE NOT NULL, description VARCHAR(500), "discountType" "DiscountType" NOT NULL, "discountValue" DECIMAL(12,2) NOT NULL, "maxDiscount" DECIMAL(12,2), "minOrderAmount" DECIMAL(12,2), "usageLimit" INT, "maxUsesPerUser" INT, "usedCount" INT DEFAULT 0, "isActive" BOOLEAN DEFAULT true, "isFirstOrderOnly" BOOLEAN DEFAULT false, "isB2BOnly" BOOLEAN DEFAULT false, "startsAt" TIMESTAMP, "expiresAt" TIMESTAMP, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false, CONSTRAINT "coupon_disc_positive" CHECK ("discountValue" > 0));
CREATE TABLE "CouponProduct" (id SERIAL PRIMARY KEY, "couponId" INT REFERENCES "Coupon"(id), "productId" INT REFERENCES "Product"(id), UNIQUE("couponId","productId"));
CREATE TABLE "CouponCategory" (id SERIAL PRIMARY KEY, "couponId" INT REFERENCES "Coupon"(id), "categoryId" INT REFERENCES "Category"(id), UNIQUE("couponId","categoryId"));
CREATE TABLE "DeliveryZone" (id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL, city VARCHAR(100), "deliveryFee" DECIMAL(12,2) DEFAULT 0, "minOrder" DECIMAL(12,2) DEFAULT 0, "estimatedDays" INT, "isActive" BOOLEAN DEFAULT true, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
CREATE TABLE "DeliveryZoneArea" (id SERIAL PRIMARY KEY, "deliveryZoneId" INT REFERENCES "DeliveryZone"(id), name VARCHAR(100) NOT NULL, "deliveryFee" DECIMAL(12,2) DEFAULT 0, "minOrder" DECIMAL(12,2) DEFAULT 0, "isActive" BOOLEAN DEFAULT true);
CREATE TABLE "Order" (id SERIAL PRIMARY KEY, "orderNumber" VARCHAR(30) UNIQUE NOT NULL, "totalAmount" DECIMAL(12,2) NOT NULL, subtotal DECIMAL(12,2) NOT NULL, "discountAmount" DECIMAL(12,2) DEFAULT 0, "taxAmount" DECIMAL(12,2) DEFAULT 0, "deliveryFee" DECIMAL(12,2) DEFAULT 0, status "OrderStatus" DEFAULT 'PENDING', "paymentStatus" "PaymentStatus" DEFAULT 'UNPAID', "paymentMethod" "PaymentMethod" DEFAULT 'CASH_ON_DELIVERY', "addressToShip" VARCHAR(500) NOT NULL, "customerNote" VARCHAR(1000), "adminNote" VARCHAR(1000), "userId" INT REFERENCES "User"(id), "branchId" INT REFERENCES "Branch"(id), "deliveryZoneId" INT REFERENCES "DeliveryZone"(id), "couponId" INT REFERENCES "Coupon"(id), "deliveryAgentId" INT, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
CREATE TABLE "OrderItem" (id SERIAL PRIMARY KEY, quantity INT NOT NULL, price DECIMAL(12,2) NOT NULL, "costPrice" DECIMAL(12,2) DEFAULT 0, "wholesalePrice" DECIMAL(12,2), total DECIMAL(12,2) NOT NULL, "orderId" INT REFERENCES "Order"(id), "productId" INT REFERENCES "Product"(id), CONSTRAINT "oi_qty_positive" CHECK (quantity > 0), CONSTRAINT "oi_price_positive" CHECK (price >= 0));
CREATE TABLE "OrderStatusHistory" (id SERIAL PRIMARY KEY, status "OrderStatus" NOT NULL, note VARCHAR(500), "orderId" INT REFERENCES "Order"(id), "changedById" INT, "changedByType" VARCHAR(20) DEFAULT 'USER', "createdAt" TIMESTAMP DEFAULT now());
CREATE TABLE "Payment" (id SERIAL PRIMARY KEY, amount DECIMAL(12,2) NOT NULL, method "PaymentMethod" NOT NULL, status "PaymentStatus" NOT NULL, "transactionId" VARCHAR(100) UNIQUE, note VARCHAR(500), "orderId" INT REFERENCES "Order"(id), "createdAt" TIMESTAMP DEFAULT now());
CREATE TABLE "Notification" (id SERIAL PRIMARY KEY, title VARCHAR(200) NOT NULL, body VARCHAR(1000) NOT NULL, type "NotificationType" NOT NULL, data JSONB, "isRead" BOOLEAN DEFAULT false, "userId" INT, "createdAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
CREATE TABLE "AuditLog" (id SERIAL PRIMARY KEY, action VARCHAR(50) NOT NULL, entity VARCHAR(50) NOT NULL, "entityId" INT, "oldValue" JSONB, "newValue" JSONB, "ipAddress" VARCHAR(45), "userAgent" VARCHAR(500), "userId" INT REFERENCES "User"(id), "createdAt" TIMESTAMP DEFAULT now());
CREATE TABLE "Setting" (id SERIAL PRIMARY KEY, key VARCHAR(100) UNIQUE NOT NULL, value JSONB NOT NULL, "group" VARCHAR(50), "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now());
CREATE TABLE "FcmToken" (id SERIAL PRIMARY KEY, token TEXT UNIQUE NOT NULL, "deviceId" VARCHAR(100), platform VARCHAR(20), "appType" VARCHAR(20), "userId" INT REFERENCES "User"(id), "lastUsedAt" TIMESTAMP DEFAULT now(), "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now());
CREATE TABLE "Wallet" (id SERIAL PRIMARY KEY, "userId" INT UNIQUE REFERENCES "User"(id), balance DECIMAL(12,2) DEFAULT 0, points INT DEFAULT 0, "lifetimePoints" INT DEFAULT 0, tier "VipTier" DEFAULT 'BRONZE', "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false, CONSTRAINT "wallet_balance_nonneg" CHECK (balance >= 0));
CREATE TABLE "WalletTransaction" (id SERIAL PRIMARY KEY, "walletId" INT REFERENCES "Wallet"(id), type "WalletTransactionType" NOT NULL, amount DECIMAL(12,2) DEFAULT 0, points INT DEFAULT 0, "balanceAfter" DECIMAL(12,2) NOT NULL, "pointsAfter" INT NOT NULL, description VARCHAR(500), reference VARCHAR(100), "referenceType" VARCHAR(50), "referenceId" INT, "createdAt" TIMESTAMP DEFAULT now());
CREATE TABLE "Referral" (id SERIAL PRIMARY KEY, code VARCHAR(50) UNIQUE NOT NULL, "referrerId" INT REFERENCES "User"(id), "referredId" INT REFERENCES "User"(id), "rewardType" "ReferralRewardType" DEFAULT 'POINTS', "rewardValue" INT DEFAULT 50, "isRedeemed" BOOLEAN DEFAULT false, "maxUses" INT, "usedCount" INT DEFAULT 0, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
CREATE TABLE "Permission" (id SERIAL PRIMARY KEY, name VARCHAR(100) UNIQUE NOT NULL, description VARCHAR(500), "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now());
CREATE TABLE "RolePermission" (id SERIAL PRIMARY KEY, role "Role" NOT NULL, "permissionId" INT REFERENCES "Permission"(id), UNIQUE(role,"permissionId"));
CREATE TABLE "ProductReview" (id SERIAL PRIMARY KEY, rating INT NOT NULL, comment VARCHAR(1000), "userId" INT REFERENCES "User"(id), "productId" INT REFERENCES "Product"(id), "isApproved" BOOLEAN DEFAULT false, "helpfulCount" INT DEFAULT 0, "reportCount" INT DEFAULT 0, "moderationStatus" "ReviewModerationStatus" DEFAULT 'PENDING', "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false, UNIQUE("userId","productId"), CONSTRAINT "review_rating_range" CHECK (rating >= 1 AND rating <= 5));
CREATE TABLE "WishlistItem" (id SERIAL PRIMARY KEY, "userId" INT REFERENCES "User"(id), "productId" INT REFERENCES "Product"(id), "createdAt" TIMESTAMP DEFAULT now(), UNIQUE("userId","productId"));
CREATE TABLE "StockMovement" (id SERIAL PRIMARY KEY, "productId" INT REFERENCES "Product"(id), "branchId" INT REFERENCES "Branch"(id), type "StockMovementType" NOT NULL, quantity INT NOT NULL, reference VARCHAR(100), "referenceType" VARCHAR(50), "referenceId" INT, note VARCHAR(500), "changedById" INT, "createdAt" TIMESTAMP DEFAULT now());
CREATE TABLE "BlogCategory" (id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL, slug VARCHAR(100) UNIQUE NOT NULL, description VARCHAR(500), "parentId" INT REFERENCES "BlogCategory"(id), "sortOrder" INT DEFAULT 0, "isActive" BOOLEAN DEFAULT true, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
CREATE TABLE "BlogPost" (id SERIAL PRIMARY KEY, title VARCHAR(200) NOT NULL, slug VARCHAR(200) UNIQUE NOT NULL, content TEXT NOT NULL, excerpt VARCHAR(500), "imageUrl" TEXT, "authorId" INT, "categoryId" INT REFERENCES "BlogCategory"(id), tags TEXT, "isPublished" BOOLEAN DEFAULT false, "seoTitle" VARCHAR(200), "seoDesc" VARCHAR(500), views INT DEFAULT 0, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
CREATE TABLE "ProductVariant" (id SERIAL PRIMARY KEY, "productId" INT REFERENCES "Product"(id), name VARCHAR(100) NOT NULL, sku VARCHAR(100) UNIQUE, price DECIMAL(12,2), stock INT DEFAULT 0, "sortOrder" INT DEFAULT 0, "isActive" BOOLEAN DEFAULT true, "createdAt" TIMESTAMP DEFAULT now(), "updatedAt" TIMESTAMP DEFAULT now(), "deletedAt" TIMESTAMP, "isDeleted" BOOLEAN DEFAULT false);
`;

let db: ReturnType<typeof newDb>;

describe("Full Database Integration Tests (pg-mem) — v2 Schema", () => {
  beforeAll(() => {
    db = newDb();
    db.public.none(pgMemSchema);
  });

  describe("Full Order Flow", () => {
    it("complete order lifecycle: branch→user→product→cart→order→payment", async () => {
      const branch = db.public.one(`INSERT INTO "Branch" (name, phone, address, city) VALUES ('Main', '123', 'Cairo', 'Cairo') RETURNING *`);
      expect(branch.name).toBe("Main");

      const user = db.public.one(`INSERT INTO "User" (name, phone, "normalizedPhone", password, role, "branchId") VALUES ('Ahmed', '0501234567', '+200501234567', 'hash123', 'CUSTOMER', ${branch.id}) RETURNING *`);
      expect(user.name).toBe("Ahmed");
      expect(user.normalizedPhone).toBe("+200501234567");

      const category = db.public.one(`INSERT INTO "Category" (name, slug) VALUES ('Dairy', 'dairy') RETURNING *`);
      expect(category.slug).toBe("dairy");

      const product = db.public.one(`INSERT INTO "Product" (name, slug, price, "categoryId", "baseUnit") VALUES ('Milk', 'milk', 10.00, ${category.id}, 'LITER') RETURNING *`);
      expect(Number(product.price)).toBe(10);
      expect(product.baseUnit).toBe("LITER");

      const inventory = db.public.one(`INSERT INTO "InventoryItem" ("productId", "branchId", quantity) VALUES (${product.id}, ${branch.id}, 100) RETURNING *`);
      expect(inventory.quantity).toBe(100);

      const cart = db.public.one(`INSERT INTO "Cart" ("userId") VALUES (${user.id}) RETURNING *`);
      const cartItem = db.public.one(`INSERT INTO "CartItem" (quantity, "cartId", "productId") VALUES (2, ${cart.id}, ${product.id}) RETURNING *`);
      expect(cartItem.quantity).toBe(2);

      const order = db.public.one(`INSERT INTO "Order" ("orderNumber", "totalAmount", subtotal, "deliveryFee", "addressToShip", "userId", "branchId", "paymentStatus")
        VALUES ('ORD-2026-0001', 25.00, 20.00, 5.00, 'Cairo Main St', ${user.id}, ${branch.id}, 'UNPAID') RETURNING *`);
      expect(order.orderNumber).toBe("ORD-2026-0001");

      const orderItem = db.public.one(`INSERT INTO "OrderItem" (quantity, price, "costPrice", total, "orderId", "productId") VALUES (2, 10.00, 3.00, 20.00, ${order.id}, ${product.id}) RETURNING *`);
      expect(Number(orderItem.total)).toBe(20);
      expect(Number(orderItem.costPrice)).toBe(3);

      const payment = db.public.one(`INSERT INTO "Payment" (amount, method, status, "orderId") VALUES (25.00, 'CASH_ON_DELIVERY', 'PAID', ${order.id}) RETURNING *`);
      expect(payment.status).toBe("PAID");

      db.public.one(`UPDATE "Order" SET status='DELIVERED', "paymentStatus"='PAID' WHERE id=${order.id} RETURNING *`);
      db.public.one(`INSERT INTO "OrderStatusHistory" (status, "orderId", note, "changedByType") VALUES ('DELIVERED', ${order.id}, 'Delivered to customer', 'SYSTEM') RETURNING *`);
    });
  });

  describe("B2B flow", () => {
    it("B2B user with profile and credit", async () => {
      const user = db.public.one(`INSERT INTO "User" (name, phone, "normalizedPhone", password, role, "customerType") VALUES ('Company LLC', '0501111111', '+200501111111', 'hash', 'B2B_CUSTOMER', 'B2B') RETURNING *`);
      expect(user.customerType).toBe("B2B");

      const profile = db.public.one(`INSERT INTO "B2BProfile" ("userId", "companyName", "taxNumber", "creditLimit", "customDiscount", "minOrderAmount")
        VALUES (${user.id}, 'Test Co', 'TAX-123', 50000.00, 10.00, 200.00) RETURNING *`);
      expect(Number(profile.creditLimit)).toBe(50000);
      expect(Number(profile.customDiscount)).toBe(10);
    });
  });

  describe("Loyalty & Wallet", () => {
    it("wallet with typed transactions", async () => {
      const user = db.public.one(`INSERT INTO "User" (name, phone, "normalizedPhone", password, role) VALUES ('Loyal', '0503333333', '+200503333333', 'hash', 'CUSTOMER') RETURNING *`);
      const wallet = db.public.one(`INSERT INTO "Wallet" ("userId", balance, points, tier) VALUES (${user.id}, 100.00, 500, 'GOLD') RETURNING *`);
      expect(wallet.tier).toBe("GOLD");
      expect(Number(wallet.balance)).toBe(100);

      db.public.one(`INSERT INTO "WalletTransaction" ("walletId", type, amount, points, "balanceAfter", "pointsAfter", description)
        VALUES (${wallet.id}, 'ORDER_CASHBACK', 10.00, 50, 110.00, 550, 'Cashback') RETURNING *`);

      const txns = db.public.many(`SELECT * FROM "WalletTransaction" WHERE "walletId"=${wallet.id}`);
      expect(txns.length).toBe(1);
    });
  });

  describe("Coupon with join tables", () => {
    it("coupon linked to products and categories via join tables", async () => {
      const cat = db.public.one(`INSERT INTO "Category" (name, slug) VALUES ('Beverages', 'beverages') RETURNING *`);
      const prod = db.public.one(`INSERT INTO "Product" (name, slug, price, "categoryId") VALUES ('Juice', 'juice', 6.00, ${cat.id}) RETURNING *`);

      const coupon = db.public.one(`INSERT INTO "Coupon" (code, "discountType", "discountValue", "maxDiscount", "minOrderAmount") VALUES ('JUICE10', 'PERCENTAGE', 10.00, 5.00, 20.00) RETURNING *`);

      db.public.one(`INSERT INTO "CouponProduct" ("couponId", "productId") VALUES (${coupon.id}, ${prod.id}) RETURNING *`);
      db.public.one(`INSERT INTO "CouponCategory" ("couponId", "categoryId") VALUES (${coupon.id}, ${cat.id}) RETURNING *`);

      const linked = db.public.many(`SELECT * FROM "CouponProduct" WHERE "couponId"=${coupon.id}`);
      expect(linked.length).toBe(1);

      const linkedCats = db.public.many(`SELECT * FROM "CouponCategory" WHERE "couponId"=${coupon.id}`);
      expect(linkedCats.length).toBe(1);
    });
  });

  describe("Blog with categories", () => {
    it("create blog category and post linked by FK", async () => {
      const blogCat = db.public.one(`INSERT INTO "BlogCategory" (name, slug, "sortOrder") VALUES ('أخبار', 'news', 1) RETURNING *`);
      expect(blogCat.slug).toBe("news");

      const post = db.public.one(`INSERT INTO "BlogPost" (title, slug, content, "categoryId", "isPublished", views)
        VALUES ('Test Post', 'test-post', '<p>Content</p>', ${blogCat.id}, true, 42) RETURNING *`);
      expect(post.isPublished).toBe(true);
      expect(post.categoryId).toBe(blogCat.id);
    });
  });

  describe("Stock Movement with enum type", () => {
    it("record stock movements with typed enum", async () => {
      const branch = db.public.many(`SELECT * FROM "Branch" LIMIT 1`)[0];
      const user = db.public.one(`INSERT INTO "User" (name, phone, "normalizedPhone", password, role) VALUES ('StockUser', '0504444444', '+200504444444', 'hash', 'INVENTORY_MANAGER') RETURNING *`);
      const cat = db.public.one(`INSERT INTO "Category" (name, slug) VALUES ('StockCat', 'stockcat') RETURNING *`);
      const prod = db.public.one(`INSERT INTO "Product" (name, slug, price, "categoryId") VALUES ('Flour', 'flour', 5.00, ${cat.id}) RETURNING *`);

      db.public.one(`INSERT INTO "StockMovement" ("productId", "branchId", type, quantity, note) VALUES (${prod.id}, ${branch.id}, 'PURCHASE_RECEIPT', 50, 'Initial stock') RETURNING *`);
      db.public.one(`INSERT INTO "StockMovement" ("productId", "branchId", type, quantity, note) VALUES (${prod.id}, ${branch.id}, 'SALE', 5, 'Sold') RETURNING *`);

      const movements = db.public.many(`SELECT * FROM "StockMovement" WHERE "productId"=${prod.id}`);
      expect(movements.length).toBe(2);
      expect(movements[0].type).toBe("PURCHASE_RECEIPT");
    });
  });

  describe("Soft Delete pattern", () => {
    it("soft delete sets isDeleted=true and deletedAt", async () => {
      const user = db.public.one(`INSERT INTO "User" (name, phone, "normalizedPhone", password, role) VALUES ('Deletable', '0507777777', '+200507777777', 'hash', 'CUSTOMER') RETURNING *`);

      db.public.one(`UPDATE "User" SET "isDeleted"=true, "deletedAt"=now() WHERE id=${user.id} RETURNING *`);

      const found = db.public.one(`SELECT * FROM "User" WHERE id=${user.id}`);
      expect(found.isDeleted).toBe(true);
      expect(found.deletedAt).toBeTruthy();

      const active = db.public.many(`SELECT * FROM "User" WHERE "isDeleted"=false AND phone='0507777777'`);
      expect(active.length).toBe(0);
    });
  });

  describe("Product Reviews with moderation", () => {
    it("review has moderation status", async () => {
      const user = db.public.one(`INSERT INTO "User" (name, phone, "normalizedPhone", password, role) VALUES ('Reviewer', '0505555555', '+200505555555', 'hash', 'CUSTOMER') RETURNING *`);
      const cat = db.public.one(`INSERT INTO "Category" (name, slug) VALUES ('RevCat', 'revcat') RETURNING *`);
      const prod = db.public.one(`INSERT INTO "Product" (name, slug, price, "categoryId") VALUES ('TestProd', 'testprod', 5.00, ${cat.id}) RETURNING *`);

      const review = db.public.one(`INSERT INTO "ProductReview" (rating, comment, "userId", "productId", "isApproved", "moderationStatus") VALUES (5, 'Excellent!', ${user.id}, ${prod.id}, true, 'APPROVED') RETURNING *`);
      expect(review.rating).toBe(5);
      expect(review.moderationStatus).toBe("APPROVED");
    });
  });

  describe("DeliveryZone with areas", () => {
    it("zone has separate area entries", async () => {
      const zone = db.public.one(`INSERT INTO "DeliveryZone" (name, city, "deliveryFee", "minOrder") VALUES ('Cairo Zone', 'Cairo', 15.00, 50.00) RETURNING *`);

      db.public.one(`INSERT INTO "DeliveryZoneArea" ("deliveryZoneId", name, "deliveryFee", "minOrder") VALUES (${zone.id}, 'Nasr City', 10.00, 30.00) RETURNING *`);
      db.public.one(`INSERT INTO "DeliveryZoneArea" ("deliveryZoneId", name, "deliveryFee", "minOrder") VALUES (${zone.id}, 'Heliopolis', 12.00, 40.00) RETURNING *`);

      const areas = db.public.many(`SELECT * FROM "DeliveryZoneArea" WHERE "deliveryZoneId"=${zone.id}`);
      expect(areas.length).toBe(2);
    });
  });

  describe("ProductUnit model", () => {
    it("product has units of measure", async () => {
      const cat = db.public.one(`INSERT INTO "Category" (name, slug) VALUES ('UnitCat', 'unitcat') RETURNING *`);
      const prod = db.public.one(`INSERT INTO "Product" (name, slug, price, "categoryId", "baseUnit") VALUES ('Rice', 'rice-unit', 20.00, ${cat.id}, 'KG') RETURNING *`);

      db.public.one(`INSERT INTO "ProductUnit" ("productId", unit, "conversionFactor", "isBase") VALUES (${prod.id}, 'KG', 1.0000, true) RETURNING *`);
      db.public.one(`INSERT INTO "ProductUnit" ("productId", unit, "conversionFactor", "isBase") VALUES (${prod.id}, 'GRAM', 0.0010, false) RETURNING *`);

      const units = db.public.many(`SELECT * FROM "ProductUnit" WHERE "productId"=${prod.id}`);
      expect(units.length).toBe(2);
    });
  });

  describe("Inventory optimistic locking", () => {
    it("inventory has version column", async () => {
      const cat = db.public.one(`INSERT INTO "Category" (name, slug) VALUES ('InvCat', 'invcat') RETURNING *`);
      const prod = db.public.one(`INSERT INTO "Product" (name, slug, price, "categoryId") VALUES ('InvProd', 'invprod', 10.00, ${cat.id}) RETURNING *`);
      const branch = db.public.many(`SELECT * FROM "Branch" LIMIT 1`)[0];

      const inv = db.public.one(`INSERT INTO "InventoryItem" ("productId", "branchId", quantity, "reservedQty", version) VALUES (${prod.id}, ${branch.id}, 100, 0, 0) RETURNING *`);
      expect(inv.version).toBe(0);

      db.public.one(`UPDATE "InventoryItem" SET quantity=90, version=version+1 WHERE id=${inv.id} RETURNING *`);
      const updated = db.public.one(`SELECT * FROM "InventoryItem" WHERE id=${inv.id}`);
      expect(updated.version).toBe(1);
    });
  });

  describe("Audit Logging", () => {
    it("records audit log with entityId as INT", async () => {
      const user = db.public.one(`INSERT INTO "User" (name, phone, "normalizedPhone", password, role) VALUES ('AuditAdmin', '0500000000', '+200500000000', 'hash', 'SUPER_ADMIN') RETURNING *`);
      db.public.one(`INSERT INTO "AuditLog" (action, entity, "entityId", "userId", "newValue") VALUES ('USER_CREATED', 'User', ${user.id}, ${user.id}, '{"role":"ADMIN"}') RETURNING *`);

      const logs = db.public.many(`SELECT * FROM "AuditLog" WHERE "userId"=${user.id}`);
      expect(logs.length).toBe(1);
      expect(logs[0].action).toBe("USER_CREATED");
      expect(logs[0].entityId).toBe(user.id);
    });
  });

  describe("Decimal precision", () => {
    it("monetary fields use DECIMAL(12,2) not FLOAT", async () => {
      const cat = db.public.one(`INSERT INTO "Category" (name, slug) VALUES ('DecCat', 'deccat') RETURNING *`);
      const prod = db.public.one(`INSERT INTO "Product" (name, slug, price, "categoryId") VALUES ('DecProd', 'decprod', 19.99, ${cat.id}) RETURNING *`);

      expect(Number(prod.price)).toBeCloseTo(19.99, 2);
    });
  });
});
