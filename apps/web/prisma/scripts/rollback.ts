import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const migrationFile = "20260616000000_v2_init";

interface RollbackStep {
  name: string;
  sql: string;
  reversible: boolean;
}

const rollbackSteps: RollbackStep[] = [
  {
    name: "Drop new tables",
    sql: `DROP TABLE IF EXISTS "CouponProduct" CASCADE;
DROP TABLE IF EXISTS "CouponCategory" CASCADE;
DROP TABLE IF EXISTS "DeliveryZoneArea" CASCADE;
DROP TABLE IF EXISTS "ProductUnit" CASCADE;
DROP TABLE IF EXISTS "BlogCategory" CASCADE;`,
    reversible: true,
  },
  {
    name: "Restore User columns",
    sql: `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "refreshToken" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "resetToken" TEXT;
UPDATE "User" SET "refreshToken" = "refreshTokenHash" WHERE "refreshTokenHash" IS NOT NULL AND "refreshToken" IS NULL;
UPDATE "User" SET "resetToken" = "resetTokenHash" WHERE "resetTokenHash" IS NOT NULL AND "resetToken" IS NULL;
ALTER TABLE "User" DROP COLUMN IF EXISTS "refreshTokenHash";
ALTER TABLE "User" DROP COLUMN IF EXISTS "resetTokenHash";
ALTER TABLE "User" DROP COLUMN IF EXISTS "normalizedPhone";
ALTER TABLE "User" DROP COLUMN IF EXISTS "failedLoginAttempts";
ALTER TABLE "User" DROP COLUMN IF EXISTS "lockedUntil";
ALTER TABLE "User" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "User" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "User_normalizedPhone_key";
DROP INDEX IF EXISTS "User_normalizedPhone_idx";
DROP INDEX IF EXISTS "User_deletedAt_idx";
DROP INDEX IF EXISTS "User_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore B2BProfile columns",
    sql: `ALTER TABLE "B2BProfile" ALTER COLUMN "creditLimit" TYPE DOUBLE PRECISION USING "creditLimit"::DOUBLE PRECISION;
ALTER TABLE "B2BProfile" ALTER COLUMN "currentCreditUsed" TYPE DOUBLE PRECISION USING "currentCreditUsed"::DOUBLE PRECISION;
ALTER TABLE "B2BProfile" ALTER COLUMN "customDiscount" TYPE DOUBLE PRECISION USING "customDiscount"::DOUBLE PRECISION;
ALTER TABLE "B2BProfile" ALTER COLUMN "minOrderAmount" TYPE DOUBLE PRECISION USING "minOrderAmount"::DOUBLE PRECISION;
ALTER TABLE "B2BProfile" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "B2BProfile" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "B2BProfile_deletedAt_idx";
DROP INDEX IF EXISTS "B2BProfile_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore Branch columns",
    sql: `ALTER TABLE "Branch" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "Branch" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "Branch_deletedAt_idx";
DROP INDEX IF EXISTS "Branch_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore Address columns",
    sql: `ALTER TABLE "Address" ALTER COLUMN "latitude" TYPE DOUBLE PRECISION USING "latitude"::DOUBLE PRECISION;
ALTER TABLE "Address" ALTER COLUMN "longitude" TYPE DOUBLE PRECISION USING "longitude"::DOUBLE PRECISION;
ALTER TABLE "Address" DROP COLUMN IF EXISTS "postalCode";
ALTER TABLE "Address" DROP COLUMN IF EXISTS "country";
ALTER TABLE "Address" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "Address" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "Address_deletedAt_idx";
DROP INDEX IF EXISTS "Address_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore Category columns",
    sql: `ALTER TABLE "Category" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "Category" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "Category_deletedAt_idx";
DROP INDEX IF EXISTS "Category_isDeleted_idx";
DROP INDEX IF EXISTS "Category_active_sort_idx";`,
    reversible: true,
  },
  {
    name: "Restore Product columns",
    sql: `ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "stock" INT DEFAULT 0;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "unit" TEXT;
ALTER TABLE "Product" ALTER COLUMN "price" TYPE DOUBLE PRECISION USING "price"::DOUBLE PRECISION;
ALTER TABLE "Product" ALTER COLUMN "wholesalePrice" TYPE DOUBLE PRECISION USING "wholesalePrice"::DOUBLE PRECISION;
ALTER TABLE "Product" ALTER COLUMN "costPrice" TYPE DOUBLE PRECISION USING "costPrice"::DOUBLE PRECISION;
ALTER TABLE "Product" ALTER COLUMN "discountedPrice" TYPE DOUBLE PRECISION USING "discountedPrice"::DOUBLE PRECISION;
ALTER TABLE "Product" DROP COLUMN IF EXISTS "baseUnit";
ALTER TABLE "Product" DROP COLUMN IF EXISTS "weightGrams";
ALTER TABLE "Product" DROP COLUMN IF EXISTS "weightGrams_old";
ALTER TABLE "Product" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "Product" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "Product_barcode_key";
DROP INDEX IF EXISTS "Product_barcode_idx";
DROP INDEX IF EXISTS "Product_deletedAt_idx";
DROP INDEX IF EXISTS "Product_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore InventoryItem columns",
    sql: `ALTER TABLE "InventoryItem" DROP CONSTRAINT IF EXISTS "reservedQty_lte_quantity";
ALTER TABLE "InventoryItem" DROP COLUMN IF EXISTS "version";
ALTER TABLE "InventoryItem" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "InventoryItem" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "InventoryItem_deletedAt_idx";
DROP INDEX IF EXISTS "InventoryItem_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore Order columns",
    sql: `ALTER TABLE "Order" ALTER COLUMN "totalAmount" TYPE DOUBLE PRECISION USING "totalAmount"::DOUBLE PRECISION;
ALTER TABLE "Order" ALTER COLUMN "subtotal" TYPE DOUBLE PRECISION USING "subtotal"::DOUBLE PRECISION;
ALTER TABLE "Order" ALTER COLUMN "discountAmount" TYPE DOUBLE PRECISION USING "discountAmount"::DOUBLE PRECISION;
ALTER TABLE "Order" ALTER COLUMN "taxAmount" TYPE DOUBLE PRECISION USING "taxAmount"::DOUBLE PRECISION;
ALTER TABLE "Order" ALTER COLUMN "deliveryFee" TYPE DOUBLE PRECISION USING "deliveryFee"::DOUBLE PRECISION;
ALTER TABLE "Order" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "Order" DROP COLUMN IF EXISTS "isDeleted";
ALTER TABLE "Order" DROP CONSTRAINT IF EXISTS "Order_deliveryZoneId_fkey";
DROP INDEX IF EXISTS "Order_deletedAt_idx";
DROP INDEX IF EXISTS "Order_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore OrderItem columns",
    sql: `ALTER TABLE "OrderItem" ALTER COLUMN "price" TYPE DOUBLE PRECISION USING "price"::DOUBLE PRECISION;
ALTER TABLE "OrderItem" ALTER COLUMN "total" TYPE DOUBLE PRECISION USING "total"::DOUBLE PRECISION;
ALTER TABLE "OrderItem" DROP COLUMN IF EXISTS "costPrice";
ALTER TABLE "OrderItem" DROP COLUMN IF EXISTS "wholesalePrice";
ALTER TABLE "OrderItem" DROP CONSTRAINT IF EXISTS "OrderItem_quantity_positive";
ALTER TABLE "OrderItem" DROP CONSTRAINT IF EXISTS "OrderItem_price_positive";`,
    reversible: true,
  },
  {
    name: "Restore DeliveryZone columns",
    sql: `ALTER TABLE "DeliveryZone" ALTER COLUMN "deliveryFee" TYPE DOUBLE PRECISION USING "deliveryFee"::DOUBLE PRECISION;
ALTER TABLE "DeliveryZone" ALTER COLUMN "minOrder" TYPE DOUBLE PRECISION USING "minOrder"::DOUBLE PRECISION;
ALTER TABLE "DeliveryZone" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "DeliveryZone" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "DeliveryZone_deletedAt_idx";
DROP INDEX IF EXISTS "DeliveryZone_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore Coupon columns",
    sql: `ALTER TABLE "Coupon" ALTER COLUMN "discountValue" TYPE DOUBLE PRECISION USING "discountValue"::DOUBLE PRECISION;
ALTER TABLE "Coupon" ALTER COLUMN "maxDiscount" TYPE DOUBLE PRECISION USING "maxDiscount"::DOUBLE PRECISION;
ALTER TABLE "Coupon" ALTER COLUMN "minOrderAmount" TYPE DOUBLE PRECISION USING "minOrderAmount"::DOUBLE PRECISION;
ALTER TABLE "Coupon" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "Coupon" DROP COLUMN IF EXISTS "isDeleted";
ALTER TABLE "Coupon" DROP CONSTRAINT IF EXISTS "Coupon_discountValue_positive";
DROP INDEX IF EXISTS "Coupon_deletedAt_idx";
DROP INDEX IF EXISTS "Coupon_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore Wallet columns",
    sql: `ALTER TABLE "Wallet" ALTER COLUMN "balance" TYPE DOUBLE PRECISION USING "balance"::DOUBLE PRECISION;
ALTER TABLE "Wallet" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "Wallet" DROP COLUMN IF EXISTS "isDeleted";
ALTER TABLE "Wallet" DROP CONSTRAINT IF EXISTS "Wallet_balance_non_negative";
DROP INDEX IF EXISTS "Wallet_deletedAt_idx";
DROP INDEX IF EXISTS "Wallet_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore WalletTransaction columns",
    sql: `ALTER TABLE "WalletTransaction" ALTER COLUMN "amount" TYPE DOUBLE PRECISION USING "amount"::DOUBLE PRECISION;
ALTER TABLE "WalletTransaction" ALTER COLUMN "balanceAfter" TYPE DOUBLE PRECISION USING "balanceAfter"::DOUBLE PRECISION;
DROP INDEX IF EXISTS "WalletTransaction_type_idx";`,
    reversible: true,
  },
  {
    name: "Restore Payment columns",
    sql: `ALTER TABLE "Payment" ALTER COLUMN "amount" TYPE DOUBLE PRECISION USING "amount"::DOUBLE PRECISION;
DROP INDEX IF EXISTS "Payment_transactionId_key";
DROP INDEX IF EXISTS "Payment_transactionId_idx";`,
    reversible: true,
  },
  {
    name: "Restore Vendor columns",
    sql: `ALTER TABLE "Vendor" ALTER COLUMN "commissionPct" TYPE DOUBLE PRECISION USING "commissionPct"::DOUBLE PRECISION;
ALTER TABLE "Vendor" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "Vendor" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "Vendor_deletedAt_idx";
DROP INDEX IF EXISTS "Vendor_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore CommissionTransaction columns",
    sql: `ALTER TABLE "CommissionTransaction" ALTER COLUMN "amount" TYPE DOUBLE PRECISION USING "amount"::DOUBLE PRECISION;
ALTER TABLE "CommissionTransaction" ALTER COLUMN "rate" TYPE DOUBLE PRECISION USING "rate"::DOUBLE PRECISION;
ALTER TABLE "CommissionTransaction" ALTER COLUMN "status" TYPE TEXT USING "status"::TEXT;
ALTER TABLE "CommissionTransaction" DROP COLUMN IF EXISTS "updatedAt";`,
    reversible: true,
  },
  {
    name: "Restore Shift columns",
    sql: `ALTER TABLE "Shift" ALTER COLUMN "openingBalance" TYPE DOUBLE PRECISION USING "openingBalance"::DOUBLE PRECISION;
ALTER TABLE "Shift" ALTER COLUMN "closingBalance" TYPE DOUBLE PRECISION USING "closingBalance"::DOUBLE PRECISION;
ALTER TABLE "Shift" ALTER COLUMN "expectedCash" TYPE DOUBLE PRECISION USING "expectedCash"::DOUBLE PRECISION;
ALTER TABLE "Shift" ALTER COLUMN "cashCounted" TYPE DOUBLE PRECISION USING "cashCounted"::DOUBLE PRECISION;
ALTER TABLE "Shift" ALTER COLUMN "cashDiff" TYPE DOUBLE PRECISION USING "cashDiff"::DOUBLE PRECISION;
ALTER TABLE "Shift" ALTER COLUMN "totalCashSales" TYPE DOUBLE PRECISION USING "totalCashSales"::DOUBLE PRECISION;
ALTER TABLE "Shift" ALTER COLUMN "totalCardSales" TYPE DOUBLE PRECISION USING "totalCardSales"::DOUBLE PRECISION;
ALTER TABLE "Shift" ALTER COLUMN "totalWalletSales" TYPE DOUBLE PRECISION USING "totalWalletSales"::DOUBLE PRECISION;
ALTER TABLE "Shift" ALTER COLUMN "totalBankSales" TYPE DOUBLE PRECISION USING "totalBankSales"::DOUBLE PRECISION;
ALTER TABLE "Shift" ALTER COLUMN "totalCreditSales" TYPE DOUBLE PRECISION USING "totalCreditSales"::DOUBLE PRECISION;
ALTER TABLE "Shift" ALTER COLUMN "totalAmount" TYPE DOUBLE PRECISION USING "totalAmount"::DOUBLE PRECISION;
ALTER TABLE "Shift" ALTER COLUMN "totalDiscount" TYPE DOUBLE PRECISION USING "totalDiscount"::DOUBLE PRECISION;
ALTER TABLE "Shift" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "Shift" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "Shift_deletedAt_idx";
DROP INDEX IF EXISTS "Shift_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore ProductVariant columns",
    sql: `ALTER TABLE "ProductVariant" ALTER COLUMN "price" TYPE DOUBLE PRECISION USING "price"::DOUBLE PRECISION;
ALTER TABLE "ProductVariant" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "ProductVariant" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "ProductVariant_deletedAt_idx";
DROP INDEX IF EXISTS "ProductVariant_isDeleted_idx";
DROP INDEX IF EXISTS "ProductVariant_sku_key";`,
    reversible: true,
  },
  {
    name: "Restore other tables",
    sql: `ALTER TABLE "ProductReview" DROP COLUMN IF EXISTS "helpfulCount";
ALTER TABLE "ProductReview" DROP COLUMN IF EXISTS "reportCount";
ALTER TABLE "ProductReview" DROP COLUMN IF EXISTS "moderationStatus";
ALTER TABLE "ProductReview" DROP COLUMN IF EXISTS "updatedAt";
ALTER TABLE "ProductReview" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "ProductReview" DROP COLUMN IF EXISTS "isDeleted";
ALTER TABLE "ProductReview" DROP CONSTRAINT IF EXISTS "ProductReview_rating_range";
DROP INDEX IF EXISTS "ProductReview_moderationStatus_idx";
DROP INDEX IF EXISTS "ProductReview_deletedAt_idx";
DROP INDEX IF EXISTS "ProductReview_isDeleted_idx";

ALTER TABLE "ReturnRequest" ALTER COLUMN "refundAmount" TYPE DOUBLE PRECISION USING "refundAmount"::DOUBLE PRECISION;
ALTER TABLE "ReturnRequest" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "ReturnRequest" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "ReturnRequest_deletedAt_idx";
DROP INDEX IF EXISTS "ReturnRequest_isDeleted_idx";

ALTER TABLE "ReturnItem" ALTER COLUMN "price" TYPE DOUBLE PRECISION USING "price"::DOUBLE PRECISION;

ALTER TABLE "PurchaseOrder" ALTER COLUMN "totalAmount" TYPE DOUBLE PRECISION USING "totalAmount"::DOUBLE PRECISION;
ALTER TABLE "PurchaseOrder" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "PurchaseOrder" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "PurchaseOrder_deletedAt_idx";
DROP INDEX IF EXISTS "PurchaseOrder_isDeleted_idx";

ALTER TABLE "PurchaseOrderItem" ALTER COLUMN "unitPrice" TYPE DOUBLE PRECISION USING "unitPrice"::DOUBLE PRECISION;
ALTER TABLE "PurchaseOrderItem" ALTER COLUMN "total" TYPE DOUBLE PRECISION USING "total"::DOUBLE PRECISION;

ALTER TABLE "Notification" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "Notification" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "Notification_deletedAt_idx";
DROP INDEX IF EXISTS "Notification_isDeleted_idx";

ALTER TABLE "FcmToken" DROP COLUMN IF EXISTS "lastUsedAt";
DROP INDEX IF EXISTS "FcmToken_lastUsedAt_idx";

ALTER TABLE "ProductImage" DROP COLUMN IF EXISTS "isPrimary";
DROP INDEX IF EXISTS "ProductImage_productId_isPrimary_idx";

ALTER TABLE "Setting" DROP COLUMN IF EXISTS "group";
DROP INDEX IF EXISTS "Setting_group_idx";

ALTER TABLE "NewsletterSubscriber" DROP COLUMN IF EXISTS "updatedAt";
DROP INDEX IF EXISTS "NewsletterSubscriber_isActive_idx";`,
    reversible: true,
  },
  {
    name: "Restore StockMovement type",
    sql: `ALTER TABLE "StockMovement" ALTER COLUMN "type" TYPE TEXT USING "type"::TEXT;
DROP INDEX IF EXISTS "StockMovement_type_idx";`,
    reversible: true,
  },
  {
    name: "Restore GRNItem condition",
    sql: `ALTER TABLE "GRNItem" ALTER COLUMN "condition" TYPE TEXT USING "condition"::TEXT;`,
    reversible: true,
  },
  {
    name: "Restore Referral rewardType",
    sql: `ALTER TABLE "Referral" ALTER COLUMN "rewardType" TYPE TEXT USING "rewardType"::TEXT;
ALTER TABLE "Referral" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "Referral" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "Referral_deletedAt_idx";
DROP INDEX IF EXISTS "Referral_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore BlogPost",
    sql: `ALTER TABLE "BlogPost" DROP COLUMN IF EXISTS "categoryId";
ALTER TABLE "BlogPost" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "BlogPost" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "BlogPost_categoryId_idx";
DROP INDEX IF EXISTS "BlogPost_deletedAt_idx";
DROP INDEX IF EXISTS "BlogPost_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore ProductBatch",
    sql: `ALTER TABLE "ProductBatch" DROP COLUMN IF EXISTS "deletedAt";
ALTER TABLE "ProductBatch" DROP COLUMN IF EXISTS "isDeleted";
DROP INDEX IF EXISTS "ProductBatch_branchId_expiryDate_idx";
DROP INDEX IF EXISTS "ProductBatch_deletedAt_idx";
DROP INDEX IF EXISTS "ProductBatch_isDeleted_idx";`,
    reversible: true,
  },
  {
    name: "Restore AuditLog",
    sql: `ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "entityIdOld" TEXT;
ALTER TABLE "AuditLog" DROP COLUMN IF EXISTS "userAgent";
DROP INDEX IF EXISTS "AuditLog_entityId_idx";
DROP INDEX IF EXISTS "AuditLog_entity_entityId_idx";`,
    reversible: true,
  },
  {
    name: "Restore OrderStatusHistory",
    sql: `ALTER TABLE "OrderStatusHistory" DROP COLUMN IF EXISTS "changedByType";`,
    reversible: true,
  },
  {
    name: "Restore GoodsReceivedNote",
    sql: `ALTER TABLE "GoodsReceivedNote" DROP COLUMN IF EXISTS "updatedAt";`,
    reversible: true,
  },
  {
    name: "Restore Permission",
    sql: `ALTER TABLE "Permission" DROP COLUMN IF EXISTS "updatedAt";`,
    reversible: true,
  },
  {
    name: "Drop new enums",
    sql: `DROP TYPE IF EXISTS "UnitOfMeasure";
DROP TYPE IF EXISTS "StockMovementType";
DROP TYPE IF EXISTS "GRNItemCondition";
DROP TYPE IF EXISTS "CommissionStatus";
DROP TYPE IF EXISTS "ReferralRewardType";
DROP TYPE IF EXISTS "ReviewModerationStatus";`,
    reversible: true,
  },
  {
    name: "Restore Product stock from InventoryItem sum",
    sql: `UPDATE "Product" p SET stock = COALESCE(
  (SELECT SUM(i.quantity) FROM "InventoryItem" i WHERE i."productId" = p.id), 0
);`,
    reversible: false,
  },
  {
    name: "Remove Prisma migration record",
    sql: `DELETE FROM "_prisma_migrations" WHERE "migration_name" = '${migrationFile}';`,
    reversible: false,
  },
];

async function main() {
  console.log("=".repeat(60));
  console.log("⏪ Market Al Zaeem — Migration Rollback Script");
  console.log("=".repeat(60));
  console.log(`Started at: ${new Date().toISOString()}\n`);

  const forceFlag = process.env.FORCE_ROLLBACK === "true";
  if (!forceFlag) {
    console.log("⚠️  WARNING: This will revert the v2 migration and all associated data changes!");
    console.log("   This operation is DESTRUCTIVE and may cause DATA LOSS.");
    console.log("   Set FORCE_ROLLBACK=true environment variable to proceed.\n");
    process.exit(1);
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("ERROR: DATABASE_URL is not set.");
    process.exit(1);
  }

  try {
    await prisma.$connect();
    console.log("✅ Database connection established.\n");
  } catch (e) {
    console.error("❌ Cannot connect to database:", e);
    process.exit(1);
  }

  console.log(`Executing ${rollbackSteps.length} rollback steps...\n`);

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < rollbackSteps.length; i++) {
    const step = rollbackSteps[i];
    console.log(`[${i + 1}/${rollbackSteps.length}] ${step.name}...`);

    try {
      await prisma.$executeRawUnsafe(step.sql);
      console.log(`   ✅ Success`);
      successCount++;
    } catch (e: any) {
      console.log(`   ❌ Failed: ${e.message}`);
      failCount++;

      if (process.env.STOP_ON_ERROR === "true") {
        console.log("\n🛑 Stopping rollback due to error. Set STOP_ON_ERROR=false to continue.");
        break;
      }
    }
  }

  console.log("\n" + "=".repeat(60));
  console.log("📊 ROLLBACK SUMMARY");
  console.log("=".repeat(60));
  console.log(`Steps: ${successCount} succeeded, ${failCount} failed out of ${rollbackSteps.length}`);
  console.log(`Finished at: ${new Date().toISOString()}`);

  if (failCount > 0) {
    console.log("\n⚠️  Some rollback steps failed. Manual intervention may be required.");
    process.exit(1);
  } else {
    console.log("\n✅ Rollback completed successfully.");
  }
}

main()
  .catch((e) => {
    console.error("Fatal error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
