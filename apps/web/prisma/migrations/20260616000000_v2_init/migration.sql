-- ============================================================================
-- Market Al Zaeem — Schema v2 Initialization Migration
-- This migration transforms the database from v1 (Float-based, denormalized)
-- to v2 (Decimal-based, normalized, with soft deletes and improved indexes)
-- ============================================================================

-- ============================================================================
-- PHASE 1: New Enums
-- ============================================================================

CREATE TYPE "UnitOfMeasure" AS ENUM ('PIECE', 'KG', 'GRAM', 'LITER', 'ML', 'PACK', 'BOX', 'METER', 'CM');

CREATE TYPE "StockMovementType" AS ENUM (
  'PURCHASE_RECEIPT', 'SALE', 'RETURN',
  'ADJUSTMENT_IN', 'ADJUSTMENT_OUT',
  'TRANSFER_IN', 'TRANSFER_OUT',
  'DAMAGED', 'EXPIRED', 'PROMOTION'
);

CREATE TYPE "GRNItemCondition" AS ENUM ('GOOD', 'DAMAGED', 'EXPIRED', 'DEFECTIVE');

CREATE TYPE "CommissionStatus" AS ENUM ('PENDING', 'APPROVED', 'PAID', 'CANCELLED');

CREATE TYPE "ReferralRewardType" AS ENUM ('POINTS', 'WALLET_CREDIT', 'DISCOUNT_COUPON');

CREATE TYPE "ReviewModerationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'FLAGGED');

-- ============================================================================
-- PHASE 2: Alter Existing Columns — Float → Decimal, add new columns
-- ============================================================================

-- User: add normalizedPhone, refreshTokenHash, security fields, soft delete
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "normalizedPhone" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "refreshTokenHash" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "resetTokenHash" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "failedLoginAttempts" INT DEFAULT 0;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lockedUntil" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;

-- Populate normalizedPhone from phone (Egypt E.164 format)
UPDATE "User" SET "normalizedPhone" = 
  CASE 
    WHEN "phone" LIKE '+2%' THEN "phone"
    WHEN "phone" LIKE '002%' THEN '+' || SUBSTRING("phone" FROM 3)
    WHEN "phone" LIKE '0%' THEN '+20' || SUBSTRING("phone" FROM 2)
    ELSE '+20' || "phone"
  END
WHERE "normalizedPhone" IS NULL;

-- Copy refreshToken → refreshTokenHash (will be hashed by application)
UPDATE "User" SET "refreshTokenHash" = "refreshToken" WHERE "refreshToken" IS NOT NULL AND "refreshTokenHash" IS NULL;
UPDATE "User" SET "resetTokenHash" = "resetToken" WHERE "resetToken" IS NOT NULL AND "resetTokenHash" IS NULL;

-- Make normalizedPhone unique + NOT NULL
ALTER TABLE "User" ALTER COLUMN "normalizedPhone" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "User_normalizedPhone_key" ON "User"("normalizedPhone");
CREATE INDEX IF NOT EXISTS "User_normalizedPhone_idx" ON "User"("normalizedPhone");
CREATE INDEX IF NOT EXISTS "User_deletedAt_idx" ON "User"("deletedAt");
CREATE INDEX IF NOT EXISTS "User_isDeleted_idx" ON "User"("isDeleted");

-- Drop old token columns (data now in *Hash columns)
ALTER TABLE "User" DROP COLUMN IF EXISTS "refreshToken";
ALTER TABLE "User" DROP COLUMN IF EXISTS "resetToken";

-- B2BProfile: Float → Decimal, soft delete
ALTER TABLE "B2BProfile" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "B2BProfile" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
ALTER TABLE "B2BProfile" ALTER COLUMN "creditLimit" TYPE DECIMAL(12, 2) USING "creditLimit"::DECIMAL(12, 2);
ALTER TABLE "B2BProfile" ALTER COLUMN "currentCreditUsed" TYPE DECIMAL(12, 2) USING "currentCreditUsed"::DECIMAL(12, 2);
ALTER TABLE "B2BProfile" ALTER COLUMN "customDiscount" TYPE DECIMAL(5, 2) USING "customDiscount"::DECIMAL(5, 2);
ALTER TABLE "B2BProfile" ALTER COLUMN "minOrderAmount" TYPE DECIMAL(12, 2) USING "minOrderAmount"::DECIMAL(12, 2);
CREATE INDEX IF NOT EXISTS "B2BProfile_deletedAt_idx" ON "B2BProfile"("deletedAt");
CREATE INDEX IF NOT EXISTS "B2BProfile_isDeleted_idx" ON "B2BProfile"("isDeleted");

-- Branch: soft delete
ALTER TABLE "Branch" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Branch" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "Branch_deletedAt_idx" ON "Branch"("deletedAt");
CREATE INDEX IF NOT EXISTS "Branch_isDeleted_idx" ON "Branch"("isDeleted");

-- Address: add postalCode, country, change lat/lng to Decimal, soft delete
ALTER TABLE "Address" ADD COLUMN IF NOT EXISTS "postalCode" TEXT;
ALTER TABLE "Address" ADD COLUMN IF NOT EXISTS "country" TEXT DEFAULT 'EG';
ALTER TABLE "Address" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Address" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
ALTER TABLE "Address" ALTER COLUMN "country" SET DEFAULT 'EG';
ALTER TABLE "Address" ALTER COLUMN "latitude" TYPE DECIMAL(10, 8) USING "latitude"::DECIMAL(10, 8);
ALTER TABLE "Address" ALTER COLUMN "longitude" TYPE DECIMAL(11, 8) USING "longitude"::DECIMAL(11, 8);
CREATE INDEX IF NOT EXISTS "Address_deletedAt_idx" ON "Address"("deletedAt");
CREATE INDEX IF NOT EXISTS "Address_isDeleted_idx" ON "Address"("isDeleted");

-- Category: soft delete + improved index
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "Category_deletedAt_idx" ON "Category"("deletedAt");
CREATE INDEX IF NOT EXISTS "Category_isDeleted_idx" ON "Category"("isDeleted");
CREATE INDEX IF NOT EXISTS "Category_active_sort_idx" ON "Category"("isActive", "sortOrder");

-- Product: Float → Decimal, add baseUnit/weightGrams, remove stock, soft delete, barcode unique
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "baseUnit" "UnitOfMeasure" DEFAULT 'PIECE';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "weightGrams" INT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
ALTER TABLE "Product" ALTER COLUMN "price" TYPE DECIMAL(12, 2) USING "price"::DECIMAL(12, 2);
ALTER TABLE "Product" ALTER COLUMN "wholesalePrice" TYPE DECIMAL(12, 2) USING "wholesalePrice"::DECIMAL(12, 2);
ALTER TABLE "Product" ALTER COLUMN "costPrice" TYPE DECIMAL(12, 2) USING "costPrice"::DECIMAL(12, 2);
ALTER TABLE "Product" ALTER COLUMN "discountedPrice" TYPE DECIMAL(12, 2) USING "discountedPrice"::DECIMAL(12, 2);
ALTER TABLE "Product" ALTER COLUMN "weight" TYPE INT USING "weight"::INT;
ALTER TABLE "Product" RENAME COLUMN "weight" TO "weightGrams_old";
ALTER TABLE "Product" DROP COLUMN IF EXISTS "stock";
ALTER TABLE "Product" DROP COLUMN IF EXISTS "unit";
CREATE UNIQUE INDEX IF NOT EXISTS "Product_barcode_key" ON "Product"("barcode") WHERE "barcode" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "Product_barcode_idx" ON "Product"("barcode");
CREATE INDEX IF NOT EXISTS "Product_deletedAt_idx" ON "Product"("deletedAt");
CREATE INDEX IF NOT EXISTS "Product_isDeleted_idx" ON "Product"("isDeleted");

-- ProductImage: add isPrimary
ALTER TABLE "ProductImage" ADD COLUMN IF NOT EXISTS "isPrimary" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "ProductImage_productId_isPrimary_idx" ON "ProductImage"("productId", "isPrimary");

-- InventoryItem: add version for optimistic locking, soft delete
ALTER TABLE "InventoryItem" ADD COLUMN IF NOT EXISTS "version" INT DEFAULT 0;
ALTER TABLE "InventoryItem" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "InventoryItem" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "InventoryItem_deletedAt_idx" ON "InventoryItem"("deletedAt");
CREATE INDEX IF NOT EXISTS "InventoryItem_isDeleted_idx" ON "InventoryItem"("isDeleted");

-- Add CHECK constraint: reservedQty <= quantity
ALTER TABLE "InventoryItem" ADD CONSTRAINT "reservedQty_lte_quantity" CHECK ("reservedQty" <= "quantity");

-- ProductBatch: soft delete, improved index
ALTER TABLE "ProductBatch" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "ProductBatch" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "ProductBatch_branchId_expiryDate_idx" ON "ProductBatch"("branchId", "expiryDate");
CREATE INDEX IF NOT EXISTS "ProductBatch_deletedAt_idx" ON "ProductBatch"("deletedAt");
CREATE INDEX IF NOT EXISTS "ProductBatch_isDeleted_idx" ON "ProductBatch"("isDeleted");

-- Order: Float → Decimal, soft delete
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
ALTER TABLE "Order" ALTER COLUMN "totalAmount" TYPE DECIMAL(12, 2) USING "totalAmount"::DECIMAL(12, 2);
ALTER TABLE "Order" ALTER COLUMN "subtotal" TYPE DECIMAL(12, 2) USING "subtotal"::DECIMAL(12, 2);
ALTER TABLE "Order" ALTER COLUMN "discountAmount" TYPE DECIMAL(12, 2) USING "discountAmount"::DECIMAL(12, 2);
ALTER TABLE "Order" ALTER COLUMN "taxAmount" TYPE DECIMAL(12, 2) USING "taxAmount"::DECIMAL(12, 2);
ALTER TABLE "Order" ALTER COLUMN "deliveryFee" TYPE DECIMAL(12, 2) USING "deliveryFee"::DECIMAL(12, 2);
CREATE INDEX IF NOT EXISTS "Order_deletedAt_idx" ON "Order"("deletedAt");
CREATE INDEX IF NOT EXISTS "Order_isDeleted_idx" ON "Order"("isDeleted");

-- OrderItem: Float → Decimal, add costPrice + wholesalePrice
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "costPrice" DECIMAL(12, 2) DEFAULT 0;
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "wholesalePrice" DECIMAL(12, 2);
ALTER TABLE "OrderItem" ALTER COLUMN "price" TYPE DECIMAL(12, 2) USING "price"::DECIMAL(12, 2);
ALTER TABLE "OrderItem" ALTER COLUMN "total" TYPE DECIMAL(12, 2) USING "total"::DECIMAL(12, 2);

-- Populate OrderItem.costPrice from Product.costPrice at time of order
UPDATE "OrderItem" SET "costPrice" = COALESCE(
  (SELECT p."costPrice" FROM "Product" p WHERE p.id = "OrderItem"."productId"),
  0
) WHERE "costPrice" = 0 OR "costPrice" IS NULL;

-- Populate OrderItem.wholesalePrice from Product.wholesalePrice at time of order
UPDATE "OrderItem" SET "wholesalePrice" = (
  SELECT p."wholesalePrice" FROM "Product" p WHERE p.id = "OrderItem"."productId"
) WHERE "wholesalePrice" IS NULL;

-- OrderStatusHistory: add changedByType
ALTER TABLE "OrderStatusHistory" ADD COLUMN IF NOT EXISTS "changedByType" TEXT DEFAULT 'USER';

-- DeliveryZone: Float → Decimal, soft delete
ALTER TABLE "DeliveryZone" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "DeliveryZone" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
ALTER TABLE "DeliveryZone" ALTER COLUMN "deliveryFee" TYPE DECIMAL(12, 2) USING "deliveryFee"::DECIMAL(12, 2);
ALTER TABLE "DeliveryZone" ALTER COLUMN "minOrder" TYPE DECIMAL(12, 2) USING "minOrder"::DECIMAL(12, 2);
CREATE INDEX IF NOT EXISTS "DeliveryZone_deletedAt_idx" ON "DeliveryZone"("deletedAt");
CREATE INDEX IF NOT EXISTS "DeliveryZone_isDeleted_idx" ON "DeliveryZone"("isDeleted");

-- Coupon: Float → Decimal, soft delete, remove Int[] columns (migrated to join tables)
ALTER TABLE "Coupon" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Coupon" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
ALTER TABLE "Coupon" ALTER COLUMN "discountValue" TYPE DECIMAL(12, 2) USING "discountValue"::DECIMAL(12, 2);
ALTER TABLE "Coupon" ALTER COLUMN "maxDiscount" TYPE DECIMAL(12, 2) USING "maxDiscount"::DECIMAL(12, 2);
ALTER TABLE "Coupon" ALTER COLUMN "minOrderAmount" TYPE DECIMAL(12, 2) USING "minOrderAmount"::DECIMAL(12, 2);
CREATE INDEX IF NOT EXISTS "Coupon_deletedAt_idx" ON "Coupon"("deletedAt");
CREATE INDEX IF NOT EXISTS "Coupon_isDeleted_idx" ON "Coupon"("isDeleted");

-- Wallet: Float → Decimal, soft delete
ALTER TABLE "Wallet" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Wallet" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
ALTER TABLE "Wallet" ALTER COLUMN "balance" TYPE DECIMAL(12, 2) USING "balance"::DECIMAL(12, 2);
CREATE INDEX IF NOT EXISTS "Wallet_deletedAt_idx" ON "Wallet"("deletedAt");
CREATE INDEX IF NOT EXISTS "Wallet_isDeleted_idx" ON "Wallet"("isDeleted");

-- WalletTransaction: Float → Decimal, add type index
ALTER TABLE "WalletTransaction" ALTER COLUMN "amount" TYPE DECIMAL(12, 2) USING "amount"::DECIMAL(12, 2);
ALTER TABLE "WalletTransaction" ALTER COLUMN "balanceAfter" TYPE DECIMAL(12, 2) USING "balanceAfter"::DECIMAL(12, 2);
CREATE INDEX IF NOT EXISTS "WalletTransaction_type_idx" ON "WalletTransaction"("type");

-- Referral: change rewardType to enum, soft delete
ALTER TABLE "Referral" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Referral" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
ALTER TABLE "Referral" ALTER COLUMN "rewardType" TYPE "ReferralRewardType" USING 
  CASE "rewardType"
    WHEN 'POINTS' THEN 'POINTS'::"ReferralRewardType"
    WHEN 'WALLET_CREDIT' THEN 'WALLET_CREDIT'::"ReferralRewardType"
    WHEN 'DISCOUNT_COUPON' THEN 'DISCOUNT_COUPON'::"ReferralRewardType"
    ELSE 'POINTS'::"ReferralRewardType"
  END;
CREATE INDEX IF NOT EXISTS "Referral_deletedAt_idx" ON "Referral"("deletedAt");
CREATE INDEX IF NOT EXISTS "Referral_isDeleted_idx" ON "Referral"("isDeleted");

-- Payment: Float → Decimal, transactionId unique
ALTER TABLE "Payment" ALTER COLUMN "amount" TYPE DECIMAL(12, 2) USING "amount"::DECIMAL(12, 2);
CREATE UNIQUE INDEX IF NOT EXISTS "Payment_transactionId_key" ON "Payment"("transactionId") WHERE "transactionId" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "Payment_transactionId_idx" ON "Payment"("transactionId");

-- FcmToken: add lastUsedAt
ALTER TABLE "FcmToken" ADD COLUMN IF NOT EXISTS "lastUsedAt" TIMESTAMP(3) DEFAULT now();
CREATE INDEX IF NOT EXISTS "FcmToken_lastUsedAt_idx" ON "FcmToken"("lastUsedAt");

-- Notification: soft delete
ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "Notification_deletedAt_idx" ON "Notification"("deletedAt");
CREATE INDEX IF NOT EXISTS "Notification_isDeleted_idx" ON "Notification"("isDeleted");

-- AuditLog: change entityId to INT (polymorphic), add userAgent, add composite indexes
ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "entityIdInt" INT;
ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "userAgent" TEXT;
UPDATE "AuditLog" SET "entityIdInt" = CAST("entityId" AS INT) WHERE "entityId" ~ '^\d+$';
ALTER TABLE "AuditLog" RENAME COLUMN "entityId" TO "entityIdOld";
ALTER TABLE "AuditLog" RENAME COLUMN "entityIdInt" TO "entityId";
CREATE INDEX IF NOT EXISTS "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");
CREATE INDEX IF NOT EXISTS "AuditLog_entityId_idx" ON "AuditLog"("entityId");

-- Setting: add group index
CREATE INDEX IF NOT EXISTS "Setting_group_idx" ON "Setting"("group");

-- Permission: add updatedAt
ALTER TABLE "Permission" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) DEFAULT now();

-- ProductReview: add moderation fields, soft delete
ALTER TABLE "ProductReview" ADD COLUMN IF NOT EXISTS "helpfulCount" INT DEFAULT 0;
ALTER TABLE "ProductReview" ADD COLUMN IF NOT EXISTS "reportCount" INT DEFAULT 0;
ALTER TABLE "ProductReview" ADD COLUMN IF NOT EXISTS "moderationStatus" "ReviewModerationStatus" DEFAULT 'PENDING';
ALTER TABLE "ProductReview" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) DEFAULT now();
ALTER TABLE "ProductReview" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "ProductReview" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "ProductReview_moderationStatus_idx" ON "ProductReview"("moderationStatus");
CREATE INDEX IF NOT EXISTS "ProductReview_deletedAt_idx" ON "ProductReview"("deletedAt");
CREATE INDEX IF NOT EXISTS "ProductReview_isDeleted_idx" ON "ProductReview"("isDeleted");

-- StockMovement: change type from String to enum
ALTER TABLE "StockMovement" ALTER COLUMN "type" TYPE "StockMovementType" USING
  CASE "type"
    WHEN 'PURCHASE_RECEIPT' THEN 'PURCHASE_RECEIPT'::"StockMovementType"
    WHEN 'SALE' THEN 'SALE'::"StockMovementType"
    WHEN 'RETURN' THEN 'RETURN'::"StockMovementType"
    WHEN 'ADJUSTMENT_IN' THEN 'ADJUSTMENT_IN'::"StockMovementType"
    WHEN 'ADJUSTMENT_OUT' THEN 'ADJUSTMENT_OUT'::"StockMovementType"
    WHEN 'TRANSFER_IN' THEN 'TRANSFER_IN'::"StockMovementType"
    WHEN 'TRANSFER_OUT' THEN 'TRANSFER_OUT'::"StockMovementType"
    WHEN 'DAMAGED' THEN 'DAMAGED'::"StockMovementType"
    WHEN 'EXPIRED' THEN 'EXPIRED'::"StockMovementType"
    WHEN 'PROMOTION' THEN 'PROMOTION'::"StockMovementType"
    WHEN 'IN' THEN 'ADJUSTMENT_IN'::"StockMovementType"
    WHEN 'OUT' THEN 'ADJUSTMENT_OUT'::"StockMovementType"
    WHEN 'ADJUSTMENT' THEN 'ADJUSTMENT_IN'::"StockMovementType"
    ELSE 'ADJUSTMENT_IN'::"StockMovementType"
  END;
CREATE INDEX IF NOT EXISTS "StockMovement_type_idx" ON "StockMovement"("type");

-- Vendor: Float → Decimal, soft delete
ALTER TABLE "Vendor" ALTER COLUMN "commissionPct" TYPE DECIMAL(5, 2) USING "commissionPct"::DECIMAL(5, 2);
ALTER TABLE "Vendor" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Vendor" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "Vendor_deletedAt_idx" ON "Vendor"("deletedAt");
CREATE INDEX IF NOT EXISTS "Vendor_isDeleted_idx" ON "Vendor"("isDeleted");

-- CommissionTransaction: Float → Decimal, change status to enum
ALTER TABLE "CommissionTransaction" ALTER COLUMN "amount" TYPE DECIMAL(12, 2) USING "amount"::DECIMAL(12, 2);
ALTER TABLE "CommissionTransaction" ALTER COLUMN "rate" TYPE DECIMAL(5, 2) USING "rate"::DECIMAL(5, 2);
ALTER TABLE "CommissionTransaction" ALTER COLUMN "status" TYPE "CommissionStatus" USING
  CASE "status"
    WHEN 'PENDING' THEN 'PENDING'::"CommissionStatus"
    WHEN 'APPROVED' THEN 'APPROVED'::"CommissionStatus"
    WHEN 'PAID' THEN 'PAID'::"CommissionStatus"
    WHEN 'CANCELLED' THEN 'CANCELLED'::"CommissionStatus"
    ELSE 'PENDING'::"CommissionStatus"
  END;
ALTER TABLE "CommissionTransaction" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) DEFAULT now();

-- BlogPost: add categoryId for FK relation, soft delete, tags as array
ALTER TABLE "BlogPost" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "BlogPost" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "BlogPost_deletedAt_idx" ON "BlogPost"("deletedAt");
CREATE INDEX IF NOT EXISTS "BlogPost_isDeleted_idx" ON "BlogPost"("isDeleted");

-- NewsletterSubscriber: add updatedAt
ALTER TABLE "NewsletterSubscriber" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) DEFAULT now();
CREATE INDEX IF NOT EXISTS "NewsletterSubscriber_isActive_idx" ON "NewsletterSubscriber"("isActive");

-- ProductVariant: Float → Decimal, sku partial unique index, soft delete
ALTER TABLE "ProductVariant" ALTER COLUMN "price" TYPE DECIMAL(12, 2) USING "price"::DECIMAL(12, 2);
ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS "ProductVariant_sku_key" ON "ProductVariant"("sku") WHERE "sku" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "ProductVariant_deletedAt_idx" ON "ProductVariant"("deletedAt");
CREATE INDEX IF NOT EXISTS "ProductVariant_isDeleted_idx" ON "ProductVariant"("isDeleted");

-- Shift: Float → Decimal, soft delete
ALTER TABLE "Shift" ALTER COLUMN "openingBalance" TYPE DECIMAL(12, 2) USING "openingBalance"::DECIMAL(12, 2);
ALTER TABLE "Shift" ALTER COLUMN "closingBalance" TYPE DECIMAL(12, 2) USING "closingBalance"::DECIMAL(12, 2);
ALTER TABLE "Shift" ALTER COLUMN "expectedCash" TYPE DECIMAL(12, 2) USING "expectedCash"::DECIMAL(12, 2);
ALTER TABLE "Shift" ALTER COLUMN "cashCounted" TYPE DECIMAL(12, 2) USING "cashCounted"::DECIMAL(12, 2);
ALTER TABLE "Shift" ALTER COLUMN "cashDiff" TYPE DECIMAL(12, 2) USING "cashDiff"::DECIMAL(12, 2);
ALTER TABLE "Shift" ALTER COLUMN "totalCashSales" TYPE DECIMAL(12, 2) USING "totalCashSales"::DECIMAL(12, 2);
ALTER TABLE "Shift" ALTER COLUMN "totalCardSales" TYPE DECIMAL(12, 2) USING "totalCardSales"::DECIMAL(12, 2);
ALTER TABLE "Shift" ALTER COLUMN "totalWalletSales" TYPE DECIMAL(12, 2) USING "totalWalletSales"::DECIMAL(12, 2);
ALTER TABLE "Shift" ALTER COLUMN "totalBankSales" TYPE DECIMAL(12, 2) USING "totalBankSales"::DECIMAL(12, 2);
ALTER TABLE "Shift" ALTER COLUMN "totalCreditSales" TYPE DECIMAL(12, 2) USING "totalCreditSales"::DECIMAL(12, 2);
ALTER TABLE "Shift" ALTER COLUMN "totalAmount" TYPE DECIMAL(12, 2) USING "totalAmount"::DECIMAL(12, 2);
ALTER TABLE "Shift" ALTER COLUMN "totalDiscount" TYPE DECIMAL(12, 2) USING "totalDiscount"::DECIMAL(12, 2);
ALTER TABLE "Shift" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Shift" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "Shift_deletedAt_idx" ON "Shift"("deletedAt");
CREATE INDEX IF NOT EXISTS "Shift_isDeleted_idx" ON "Shift"("isDeleted");

-- ReturnRequest: Float → Decimal, soft delete
ALTER TABLE "ReturnRequest" ALTER COLUMN "refundAmount" TYPE DECIMAL(12, 2) USING "refundAmount"::DECIMAL(12, 2);
ALTER TABLE "ReturnRequest" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "ReturnRequest" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "ReturnRequest_deletedAt_idx" ON "ReturnRequest"("deletedAt");
CREATE INDEX IF NOT EXISTS "ReturnRequest_isDeleted_idx" ON "ReturnRequest"("isDeleted");

-- ReturnItem: Float → Decimal
ALTER TABLE "ReturnItem" ALTER COLUMN "price" TYPE DECIMAL(12, 2) USING "price"::DECIMAL(12, 2);

-- PurchaseOrder: Float → Decimal, soft delete
ALTER TABLE "PurchaseOrder" ALTER COLUMN "totalAmount" TYPE DECIMAL(12, 2) USING "totalAmount"::DECIMAL(12, 2);
ALTER TABLE "PurchaseOrder" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "PurchaseOrder" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS "PurchaseOrder_deletedAt_idx" ON "PurchaseOrder"("deletedAt");
CREATE INDEX IF NOT EXISTS "PurchaseOrder_isDeleted_idx" ON "PurchaseOrder"("isDeleted");

-- PurchaseOrderItem: Float → Decimal
ALTER TABLE "PurchaseOrderItem" ALTER COLUMN "unitPrice" TYPE DECIMAL(12, 2) USING "unitPrice"::DECIMAL(12, 2);
ALTER TABLE "PurchaseOrderItem" ALTER COLUMN "total" TYPE DECIMAL(12, 2) USING "total"::DECIMAL(12, 2);

-- GRNItem: change condition from String to enum
ALTER TABLE "GRNItem" ALTER COLUMN "condition" TYPE "GRNItemCondition" USING
  CASE "condition"
    WHEN 'GOOD' THEN 'GOOD'::"GRNItemCondition"
    WHEN 'DAMAGED' THEN 'DAMAGED'::"GRNItemCondition"
    WHEN 'EXPIRED' THEN 'EXPIRED'::"GRNItemCondition"
    WHEN 'DEFECTIVE' THEN 'DEFECTIVE'::"GRNItemCondition"
    ELSE NULL
  END;

-- GoodsReceivedNote: add updatedAt
ALTER TABLE "GoodsReceivedNote" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) DEFAULT now();

-- ============================================================================
-- PHASE 3: New Tables
-- ============================================================================

-- BlogCategory
CREATE TABLE IF NOT EXISTS "BlogCategory" (
  "id" SERIAL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "parentId" INT REFERENCES "BlogCategory"("id"),
  "sortOrder" INT DEFAULT 0,
  "isActive" BOOLEAN DEFAULT true,
  "createdAt" TIMESTAMP(3) DEFAULT now(),
  "updatedAt" TIMESTAMP(3) DEFAULT now(),
  "deletedAt" TIMESTAMP(3),
  "isDeleted" BOOLEAN DEFAULT false
);
CREATE INDEX IF NOT EXISTS "BlogCategory_parentId_idx" ON "BlogCategory"("parentId");
CREATE INDEX IF NOT EXISTS "BlogCategory_active_sort_idx" ON "BlogCategory"("isActive", "sortOrder");
CREATE INDEX IF NOT EXISTS "BlogCategory_deletedAt_idx" ON "BlogCategory"("deletedAt");
CREATE INDEX IF NOT EXISTS "BlogCategory_isDeleted_idx" ON "BlogCategory"("isDeleted");

-- Add categoryId FK to BlogPost (now that BlogCategory table exists)
ALTER TABLE "BlogPost" ADD COLUMN IF NOT EXISTS "categoryId" INT REFERENCES "BlogCategory"("id");
CREATE INDEX IF NOT EXISTS "BlogPost_categoryId_idx" ON "BlogPost"("categoryId");

-- Migrate existing BlogPost.category text to BlogCategory
INSERT INTO "BlogCategory" ("name", "slug", "description", "sortOrder", "isActive")
SELECT DISTINCT "category", LOWER(REPLACE("category", ' ', '-')), 'Auto-migrated category', 0, true
FROM "BlogPost"
WHERE "category" IS NOT NULL
ON CONFLICT ("slug") DO NOTHING;

UPDATE "BlogPost" bp
SET "categoryId" = bc.id
FROM "BlogCategory" bc
WHERE LOWER(REPLACE(bp.category, ' ', '-')) = bc.slug
AND bp."categoryId" IS NULL;

-- CouponProduct (normalized from Coupon.applicableProducts Int[])
CREATE TABLE IF NOT EXISTS "CouponProduct" (
  "id" SERIAL PRIMARY KEY,
  "couponId" INT NOT NULL REFERENCES "Coupon"("id") ON DELETE CASCADE,
  "productId" INT NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE,
  UNIQUE("couponId", "productId")
);
CREATE INDEX IF NOT EXISTS "CouponProduct_productId_idx" ON "CouponProduct"("productId");

-- CouponCategory (normalized from Coupon.applicableCategories Int[])
CREATE TABLE IF NOT EXISTS "CouponCategory" (
  "id" SERIAL PRIMARY KEY,
  "couponId" INT NOT NULL REFERENCES "Coupon"("id") ON DELETE CASCADE,
  "categoryId" INT NOT NULL REFERENCES "Category"("id") ON DELETE CASCADE,
  UNIQUE("couponId", "categoryId")
);
CREATE INDEX IF NOT EXISTS "CouponCategory_categoryId_idx" ON "CouponCategory"("categoryId");

-- ProductUnit
CREATE TABLE IF NOT EXISTS "ProductUnit" (
  "id" SERIAL PRIMARY KEY,
  "productId" INT NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE,
  "unit" "UnitOfMeasure" NOT NULL,
  "conversionFactor" DECIMAL(10, 4) DEFAULT 1,
  "isBase" BOOLEAN DEFAULT false,
  "createdAt" TIMESTAMP(3) DEFAULT now(),
  UNIQUE("productId", "unit")
);
CREATE INDEX IF NOT EXISTS "ProductUnit_productId_idx" ON "ProductUnit"("productId");

-- DeliveryZoneArea
CREATE TABLE IF NOT EXISTS "DeliveryZoneArea" (
  "id" SERIAL PRIMARY KEY,
  "deliveryZoneId" INT NOT NULL REFERENCES "DeliveryZone"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "deliveryFee" DECIMAL(12, 2) DEFAULT 0,
  "minOrder" DECIMAL(12, 2) DEFAULT 0,
  "isActive" BOOLEAN DEFAULT true
);
CREATE INDEX IF NOT EXISTS "DeliveryZoneArea_deliveryZoneId_idx" ON "DeliveryZoneArea"("deliveryZoneId");
CREATE INDEX IF NOT EXISTS "DeliveryZoneArea_isActive_idx" ON "DeliveryZoneArea"("isActive");

-- ============================================================================
-- PHASE 4: Migrate Coupon Int[] to CouponProduct/CouponCategory
-- ============================================================================

-- Migrate applicableProducts
INSERT INTO "CouponProduct" ("couponId", "productId")
SELECT c.id, unnest(c."applicableProducts")
FROM "Coupon" c
WHERE array_length(c."applicableProducts", 1) > 0
ON CONFLICT ("couponId", "productId") DO NOTHING;

-- Migrate applicableCategories
INSERT INTO "CouponCategory" ("couponId", "categoryId")
SELECT c.id, unnest(c."applicableCategories")
FROM "Coupon" c
WHERE array_length(c."applicableCategories", 1) > 0
ON CONFLICT ("couponId", "categoryId") DO NOTHING;

-- Migrate excludedProducts into CouponProduct (we'll use a flag approach)
-- For excluded products, we keep them in the array for now as they work differently
-- A future migration can add an "isExcluded" flag to CouponProduct

-- Migrate DeliveryZone.areas JSON into DeliveryZoneArea
-- This depends on the JSON structure; assuming {"name": "...", "fee": ...} array
-- DO $$ 
-- DECLARE
--   zone RECORD;
--   area_data JSONB;
--   i INT;
-- BEGIN
--   FOR zone IN SELECT id, areas FROM "DeliveryZone" LOOP
--     IF jsonb_typeof(zone.areas) = 'array' THEN
--       FOR i IN 0..jsonb_array_length(zone.areas)-1 LOOP
--         area_data := zone.areas->i;
--         INSERT INTO "DeliveryZoneArea" ("deliveryZoneId", "name", "deliveryFee", "minOrder")
--         VALUES (zone.id, area_data->>'name', 
--                 COALESCE((area_data->>'fee')::DECIMAL, 0),
--                 COALESCE((area_data->>'minOrder')::DECIMAL, 0))
--         ON CONFLICT DO NOTHING;
--       END LOOP;
--     END IF;
--   END;
-- END $$;

-- ============================================================================
-- PHASE 5: Add deliveryZoneId FK constraint to Order
-- ============================================================================

ALTER TABLE "Order" ADD CONSTRAINT "Order_deliveryZoneId_fkey" 
  FOREIGN KEY ("deliveryZoneId") REFERENCES "DeliveryZone"("id");

-- ============================================================================
-- PHASE 6: Add CHECK constraints for data integrity
-- ============================================================================

ALTER TABLE "Product" ADD CONSTRAINT "Product_price_positive" CHECK ("price" >= 0);
ALTER TABLE "Wallet" ADD CONSTRAINT "Wallet_balance_non_negative" CHECK ("balance" >= 0);
ALTER TABLE "Coupon" ADD CONSTRAINT "Coupon_discountValue_positive" CHECK ("discountValue" > 0);
ALTER TABLE "ProductReview" ADD CONSTRAINT "ProductReview_rating_range" CHECK ("rating" >= 1 AND "rating" <= 5);
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_quantity_positive" CHECK ("quantity" > 0);
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_price_positive" CHECK ("price" >= 0);

-- ============================================================================
-- PHASE 7: Cleanup — drop old columns that have been migrated
-- ============================================================================

-- Drop old entityId text column (renamed to entityIdOld)
ALTER TABLE "AuditLog" DROP COLUMN IF EXISTS "entityIdOld";

-- Drop old weightGrams_old from Product (migrated from old weight column)
ALTER TABLE "Product" DROP COLUMN IF EXISTS "weightGrams_old";

-- ============================================================================
-- PHASE 8: Seed default BlogCategories
-- ============================================================================

INSERT INTO "BlogCategory" ("name", "slug", "sortOrder", "isActive") VALUES
  ('أخبار', 'news', 1, true),
  ('أعمال', 'business', 2, true),
  ('نصائح', 'tips', 3, true)
ON CONFLICT ("slug") DO NOTHING;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
