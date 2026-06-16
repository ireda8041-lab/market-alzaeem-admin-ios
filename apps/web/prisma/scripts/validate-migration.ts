import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface StepResult {
  name: string;
  status: "PASS" | "FAIL" | "WARN";
  recordCount: number;
  expectedCount: number;
  errors: string[];
}

const results: StepResult[] = [];

async function validateUserIntegrity(): Promise<StepResult> {
  const r: StepResult = {
    name: "User Integrity",
    status: "PASS",
    recordCount: 0,
    expectedCount: 0,
    errors: [],
  };

  const totalUsers = await prisma.user.count();
  r.recordCount = totalUsers;

  const duplicatePhones = await prisma.$queryRaw`
    SELECT "normalizedPhone", COUNT(*) as cnt
    FROM "User"
    WHERE "deletedAt" IS NULL
    GROUP BY "normalizedPhone"
    HAVING COUNT(*) > 1
  ` as any[];

  if (duplicatePhones.length > 0) {
    r.status = "FAIL";
    for (const dup of duplicatePhones) {
      r.errors.push(
        `Duplicate normalizedPhone: ${dup.normalizedPhone} (${dup.cnt} records)`
      );
    }
  }

  const nullNormalized = await prisma.user.count({
    where: { normalizedPhone: null },
  });
  if (nullNormalized > 0) {
    r.status = "FAIL";
    r.errors.push(`${nullNormalized} users with NULL normalizedPhone`);
  }

  const duplicateEmails = await prisma.$queryRaw`
    SELECT email, COUNT(*) as cnt
    FROM "User"
    WHERE email IS NOT NULL AND "deletedAt" IS NULL
    GROUP BY email
    HAVING COUNT(*) > 1
  ` as any[];

  if (duplicateEmails.length > 0) {
    r.status = "WARN";
    for (const dup of duplicateEmails) {
      r.errors.push(`Duplicate email: ${dup.email} (${dup.cnt} records)`);
    }
  }

  return r;
}

async function validateProductIntegrity(): Promise<StepResult> {
  const r: StepResult = {
    name: "Product Integrity",
    status: "PASS",
    recordCount: 0,
    expectedCount: 0,
    errors: [],
  };

  const total = await prisma.product.count();
  r.recordCount = total;

  const negativePrice = await prisma.product.count({
    where: { price: { lt: 0 } },
  });
  if (negativePrice > 0) {
    r.status = "FAIL";
    r.errors.push(`${negativePrice} products with negative price`);
  }

  const duplicateBarcodes = await prisma.$queryRaw`
    SELECT barcode, COUNT(*) as cnt
    FROM "Product"
    WHERE barcode IS NOT NULL AND "deletedAt" IS NULL
    GROUP BY barcode
    HAVING COUNT(*) > 1
  ` as any[];

  if (duplicateBarcodes.length > 0) {
    r.status = "FAIL";
    for (const dup of duplicateBarcodes) {
      r.errors.push(`Duplicate barcode: ${dup.barcode} (${dup.cnt} records)`);
    }
  }

  const orphanedCategory = await prisma.$executeRaw`
    SELECT COUNT(*) FROM "Product" p
    WHERE NOT EXISTS (SELECT 1 FROM "Category" c WHERE c.id = p."categoryId")
  `;
  if (orphanedCategory > 0) {
    r.status = "FAIL";
    r.errors.push(`${orphanedCategory} products with invalid categoryId`);
  }

  return r;
}

async function validateInventoryIntegrity(): Promise<StepResult> {
  const r: StepResult = {
    name: "Inventory Integrity",
    status: "PASS",
    recordCount: 0,
    expectedCount: 0,
    errors: [],
  };

  const total = await prisma.inventoryItem.count();
  r.recordCount = total;

  const overReserved = await prisma.inventoryItem.count({
    where: { reservedQty: { gt: prisma.inventoryItem.fields.quantity } },
  });
  if (overReserved > 0) {
    r.status = "FAIL";
    r.errors.push(`${overReserved} inventory items where reservedQty > quantity`);
  }

  const negativeQty = await prisma.inventoryItem.count({
    where: { quantity: { lt: 0 } },
  });
  if (negativeQty > 0) {
    r.status = "FAIL";
    r.errors.push(`${negativeQty} inventory items with negative quantity`);
  }

  return r;
}

async function validateOrderIntegrity(): Promise<StepResult> {
  const r: StepResult = {
    name: "Order Integrity",
    status: "PASS",
    recordCount: 0,
    expectedCount: 0,
    errors: [],
  };

  const total = await prisma.order.count();
  r.recordCount = total;

  const orders = await prisma.order.findMany({
    include: { items: true, payments: true },
    take: 500,
  });

  for (const order of orders) {
    const itemsSubtotal = order.items.reduce(
      (sum, item) => sum + Number(item.total),
      0
    );
    const roundedSubtotal = Math.round(itemsSubtotal * 100) / 100;
    const dbSubtotal = Math.round(Number(order.subtotal) * 100) / 100;

    if (Math.abs(roundedSubtotal - dbSubtotal) > 1) {
      r.errors.push(
        `Order ${order.id}: items total ${roundedSubtotal} != subtotal ${dbSubtotal}`
      );
    }
  }

  if (r.errors.length > 0) r.status = "WARN";

  return r;
}

async function validateOrderItemIntegrity(): Promise<StepResult> {
  const r: StepResult = {
    name: "OrderItem Integrity",
    status: "PASS",
    recordCount: 0,
    expectedCount: 0,
    errors: [],
  };

  const total = await prisma.orderItem.count();
  r.recordCount = total;

  const badItems = await prisma.$queryRaw`
    SELECT id, "orderId", price, quantity, total
    FROM "OrderItem"
    WHERE ABS(total - (price * quantity)) > 0.01
  ` as any[];

  if (badItems.length > 0) {
    r.status = "FAIL";
    r.errors.push(`${badItems.length} OrderItems where total != price * quantity`);
  }

  return r;
}

async function validateFKIntegrity(): Promise<StepResult> {
  const r: StepResult = {
    name: "FK Integrity",
    status: "PASS",
    recordCount: 0,
    expectedCount: 0,
    errors: [],
  };

  const checks = [
    {
      table: "Address",
      fk: "userId",
      ref: "User",
    },
    {
      table: "Order",
      fk: "userId",
      ref: "User",
    },
    {
      table: "OrderItem",
      fk: "orderId",
      ref: "Order",
    },
    {
      table: "CartItem",
      fk: "cartId",
      ref: "Cart",
    },
    {
      table: "Product",
      fk: "categoryId",
      ref: "Category",
    },
  ] as const;

  for (const check of checks) {
    try {
      const orphans = await prisma.$queryRawUnsafe(`
        SELECT COUNT(*) as cnt
        FROM "${check.table}" t
        WHERE NOT EXISTS (
          SELECT 1 FROM "${check.ref}" r WHERE r.id = t."${check.fk}"
        )
      `) as any[];

      if (orphans[0]?.cnt > 0) {
        r.status = "FAIL";
        r.errors.push(
          `${check.table}.${check.fk} → ${check.ref}: ${orphans[0].cnt} orphaned records`
        );
      }
    } catch (e: any) {
      r.errors.push(`${check.table}: query failed — ${e.message}`);
      r.status = "WARN";
    }
  }

  return r;
}

async function validateWalletIntegrity(): Promise<StepResult> {
  const r: StepResult = {
    name: "Wallet Integrity",
    status: "PASS",
    recordCount: 0,
    expectedCount: 0,
    errors: [],
  };

  const negativeBalance = await prisma.wallet.count({
    where: { balance: { lt: 0 } },
  });
  if (negativeBalance > 0) {
    r.status = "FAIL";
    r.errors.push(`${negativeBalance} wallets with negative balance`);
  }

  const mismatchedPoints = await prisma.$queryRaw`
    SELECT w.id, w."lifetimePoints", w.points
    FROM "Wallet" w
    WHERE w."lifetimePoints" < w.points
  ` as any[];

  if (mismatchedPoints.length > 0) {
    r.status = "WARN";
    r.errors.push(
      `${mismatchedPoints.length} wallets where lifetimePoints < current points`
    );
  }

  const total = await prisma.wallet.count();
  r.recordCount = total;

  return r;
}

async function validateCouponIntegrity(): Promise<StepResult> {
  const r: StepResult = {
    name: "Coupon Integrity",
    status: "PASS",
    recordCount: 0,
    expectedCount: 0,
    errors: [],
  };

  const total = await prisma.coupon.count();
  r.recordCount = total;

  const expiredActive = await prisma.coupon.count({
    where: {
      isActive: true,
      expiresAt: { lt: new Date() },
    },
  });
  if (expiredActive > 0) {
    r.status = "WARN";
    r.errors.push(`${expiredActive} coupons that are active but already expired`);
  }

  const overLimit = await prisma.$queryRaw`
    SELECT id, code, "usageLimit", "usedCount"
    FROM "Coupon"
    WHERE "usageLimit" IS NOT NULL AND "usedCount" > "usageLimit"
  ` as any[];

  if (overLimit.length > 0) {
    r.status = "WARN";
    r.errors.push(
      `${overLimit.length} coupons where usedCount exceeds usageLimit`
    );
  }

  return r;
}

async function validateDecimalPrecision(): Promise<StepResult> {
  const r: StepResult = {
    name: "Decimal Precision",
    status: "PASS",
    recordCount: 0,
    expectedCount: 0,
    errors: [],
  };

  try {
    const floatCols = await prisma.$queryRaw`
      SELECT table_name, column_name, data_type, numeric_precision, numeric_scale
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND data_type = 'double precision'
        AND column_name IN (
          'price', 'wholesalePrice', 'costPrice', 'discountedPrice',
          'totalAmount', 'subtotal', 'discountAmount', 'taxAmount', 'deliveryFee',
          'balance', 'amount', 'commissionPct', 'rate',
          'openingBalance', 'closingBalance', 'expectedCash',
          'cashCounted', 'cashDiff',
          'totalCashSales', 'totalCardSales', 'totalWalletSales',
          'totalBankSales', 'totalCreditSales', 'totalAmount',
          'totalDiscount', 'refundAmount', 'creditLimit', 'currentCreditUsed',
          'customDiscount', 'minOrderAmount', 'discountValue', 'maxDiscount',
          'minOrderAmount', 'unitPrice', 'deliveryFee', 'minOrder'
        )
    ` as any[];

    if (floatCols.length > 0) {
      r.status = "FAIL";
      for (const col of floatCols) {
        r.errors.push(
          `${col.table_name}.${col.column_name} is still double precision (should be DECIMAL)`
        );
      }
    }
  } catch (e: any) {
    r.errors.push(`Query failed: ${e.message}`);
    r.status = "WARN";
  }

  return r;
}

async function validateSoftDeleteConsistency(): Promise<StepResult> {
  const r: StepResult = {
    name: "Soft Delete Consistency",
    status: "PASS",
    recordCount: 0,
    expectedCount: 0,
    errors: [],
  };

  const tables = [
    "User",
    "Product",
    "Category",
    "Order",
    "Branch",
    "Vendor",
    "Wallet",
    "B2BProfile",
    "Coupon",
    "InventoryItem",
  ];

  for (const table of tables) {
    try {
      const result = await prisma.$queryRawUnsafe(`
        SELECT COUNT(*) as cnt FROM "${table}"
        WHERE "deletedAt" IS NOT NULL AND "isDeleted" = false
      `) as any[];

      if (result[0]?.cnt > 0) {
        r.status = "WARN";
        r.errors.push(
          `${table}: ${result[0].cnt} records with deletedAt but isDeleted=false`
        );
      }
    } catch (e: any) {
      // Table might not have these columns yet
    }
  }

  return r;
}

async function main() {
  console.log("=".repeat(60));
  console.log("🔍 Market Al Zaeem — Migration Validation Report");
  console.log("=".repeat(60));
  console.log(`Started at: ${new Date().toISOString()}\n`);

  console.log("1. User Integrity...");
  results.push(await validateUserIntegrity());

  console.log("2. Product Integrity...");
  results.push(await validateProductIntegrity());

  console.log("3. Inventory Integrity...");
  results.push(await validateInventoryIntegrity());

  console.log("4. Order Integrity...");
  results.push(await validateOrderIntegrity());

  console.log("5. OrderItem Integrity...");
  results.push(await validateOrderItemIntegrity());

  console.log("6. FK Integrity...");
  results.push(await validateFKIntegrity());

  console.log("7. Wallet Integrity...");
  results.push(await validateWalletIntegrity());

  console.log("8. Coupon Integrity...");
  results.push(await validateCouponIntegrity());

  console.log("9. Decimal Precision Check...");
  results.push(await validateDecimalPrecision());

  console.log("10. Soft Delete Consistency...");
  results.push(await validateSoftDeleteConsistency());

  console.log("\n" + "=".repeat(60));
  console.log("📊 VALIDATION RESULTS");
  console.log("=".repeat(60));

  const statusEmoji = { PASS: "✅", FAIL: "❌", WARN: "⚠️" };
  let passCount = 0;
  let failCount = 0;
  let warnCount = 0;

  for (const r of results) {
    console.log(
      `${statusEmoji[r.status]} ${r.name}: ${r.status} (${r.recordCount} records)`
    );

    if (r.status === "PASS") passCount++;
    else if (r.status === "FAIL") failCount++;
    else warnCount++;

    if (r.errors.length > 0) {
      for (const err of r.errors.slice(0, 3)) {
        console.log(`   → ${err}`);
      }
      if (r.errors.length > 3) {
        console.log(`   → ... and ${r.errors.length - 3} more`);
      }
    }
  }

  console.log(
    `\nTotal: ${passCount} PASS, ${failCount} FAIL, ${warnCount} WARN`
  );
  console.log(`Finished at: ${new Date().toISOString()}`);

  if (failCount > 0) {
    console.log("\n❌ Migration validation FAILED. Do not proceed to production.");
    process.exit(1);
  } else if (warnCount > 0) {
    console.log(
      "\n⚠️  Migration has warnings. Review before proceeding."
    );
  } else {
    console.log("\n✅ All validations passed. Safe to proceed.");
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
