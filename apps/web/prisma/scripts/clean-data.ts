import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function normalizePhone(phone: string): string {
  if (!phone) return "";
  let cleaned = phone.replace(/[\s\-()]/g, "");
  if (cleaned.startsWith("+2")) return cleaned;
  if (cleaned.startsWith("002")) return "+" + cleaned.slice(2);
  if (cleaned.startsWith("0")) return "+20" + cleaned.slice(1);
  return "+20" + cleaned;
}

function roundTo2(num: number): number {
  return Math.round(num * 100) / 100;
}

interface CleanResult {
  step: string;
  fixed: number;
  errors: string[];
}

const results: CleanResult[] = [];

async function cleanUsers(): Promise<CleanResult> {
  const result: CleanResult = { step: "Users", fixed: 0, errors: [] };
  const users = await prisma.user.findMany({
    select: { id: true, phone: true, email: true, name: true },
  });

  for (const user of users) {
    const normalized = normalizePhone(user.phone);
    if (!normalized || normalized === user.phone) continue;

    try {
      const existing = await prisma.user.findFirst({
        where: { normalizedPhone: normalized, NOT: { id: user.id } },
      });

      if (existing) {
        result.errors.push(
          `User ${user.id}: normalized phone ${normalized} duplicates User ${existing.id}`
        );
        await prisma.user.update({
          where: { id: existing.id },
          data: { isActive: false, deletedAt: new Date(), isDeleted: true },
        });
        result.fixed++;
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { normalizedPhone: normalized },
      });
      result.fixed++;
    } catch (e: any) {
      result.errors.push(`User ${user.id}: ${e.message}`);
    }
  }

  const blankNames = await prisma.user.updateMany({
    where: { name: "" },
    data: { name: "مستخدم" },
  });
  result.fixed += blankNames.count;

  return result;
}

async function cleanProducts(): Promise<CleanResult> {
  const result: CleanResult = { step: "Products", fixed: 0, errors: [] };
  const products = await prisma.product.findMany({
    include: { inventory: true },
  });

  for (const product of products) {
    try {
      const totalStock = product.inventory.reduce(
        (sum, inv) => sum + inv.quantity,
        0
      );

      const negativePrice =
        Number(product.price) < 0 ? Math.abs(Number(product.price)) : null;
      const updateData: any = {};

      if (negativePrice !== null) {
        updateData.price = negativePrice;
        result.fixed++;
      }

      const wholesalePrice = product.wholesalePrice
        ? Number(product.wholesalePrice)
        : null;
      if (wholesalePrice !== null && wholesalePrice > Number(product.price)) {
        updateData.wholesalePrice = Number(product.price);
        result.fixed++;
      }

      if (Object.keys(updateData).length > 0) {
        await prisma.product.update({
          where: { id: product.id },
          data: updateData,
        });
      }
    } catch (e: any) {
      result.errors.push(`Product ${product.id}: ${e.message}`);
    }
  }

  const duplicateBarcodes = await prisma.$queryRaw`
    SELECT barcode, COUNT(*) as cnt
    FROM "Product"
    WHERE barcode IS NOT NULL
    GROUP BY barcode
    HAVING COUNT(*) > 1
  ` as any[];

  for (const dup of duplicateBarcodes) {
    result.errors.push(
      `Duplicate barcode "${dup.barcode}" found on ${dup.cnt} products`
    );
  }

  return result;
}

async function cleanOrderItems(): Promise<CleanResult> {
  const result: CleanResult = { step: "OrderItems", fixed: 0, errors: [] };
  const orderItems = await prisma.orderItem.findMany();

  for (const item of orderItems) {
    const correctTotal = roundTo2(Number(item.price) * item.quantity);
    if (Math.abs(Number(item.total) - correctTotal) > 0.01) {
      try {
        await prisma.orderItem.update({
          where: { id: item.id },
          data: { total: correctTotal },
        });
        result.fixed++;
      } catch (e: any) {
        result.errors.push(`OrderItem ${item.id}: ${e.message}`);
      }
    }
  }

  return result;
}

async function cleanOrders(): Promise<CleanResult> {
  const result: CleanResult = { step: "Orders", fixed: 0, errors: [] };

  const orders = await prisma.order.findMany({
    include: { items: true, payments: true },
  });

  for (const order of orders) {
    try {
      const itemsTotal = order.items.reduce(
        (sum, item) => sum + Number(item.total),
        0
      );
      const paymentsTotal = order.payments.reduce(
        (sum, p) => sum + Number(p.amount),
        0
      );

      const calcSubtotal = roundTo2(itemsTotal);
      if (Math.abs(Number(order.subtotal) - calcSubtotal) > 0.5) {
        result.errors.push(
          `Order ${order.id}: subtotal mismatch (DB: ${order.subtotal}, calc: ${calcSubtotal})`
        );
      }

      if (
        order.paymentStatus === "PAID" &&
        Math.abs(paymentsTotal - Number(order.totalAmount)) > 0.5
      ) {
        result.errors.push(
          `Order ${order.id}: marked PAID but payments total ${paymentsTotal} != order total ${order.totalAmount}`
        );
      }
    } catch (e: any) {
      result.errors.push(`Order ${order.id}: ${e.message}`);
    }
  }

  return result;
}

async function cleanInventory(): Promise<CleanResult> {
  const result: CleanResult = { step: "Inventory", fixed: 0, errors: [] };

  const badReserved = await prisma.inventoryItem.findMany({
    where: { reservedQty: { gt: prisma.inventoryItem.fields.quantity } },
  });

  for (const inv of badReserved) {
    try {
      await prisma.inventoryItem.update({
        where: { id: inv.id },
        data: { reservedQty: inv.quantity },
      });
      result.fixed++;
    } catch (e: any) {
      result.errors.push(`InventoryItem ${inv.id}: ${e.message}`);
    }
  }

  const negativeQty = await prisma.inventoryItem.findMany({
    where: { quantity: { lt: 0 } },
  });

  for (const inv of negativeQty) {
    try {
      await prisma.inventoryItem.update({
        where: { id: inv.id },
        data: { quantity: 0 },
      });
      result.fixed++;
    } catch (e: any) {
      result.errors.push(`InventoryItem ${inv.id}: ${e.message}`);
    }
  }

  return result;
}

async function cleanCoupons(): Promise<CleanResult> {
  const result: CleanResult = { step: "Coupons", fixed: 0, errors: [] };
  const coupons = await prisma.coupon.findMany();

  for (const coupon of coupons) {
    const fields = [
      "applicableProducts",
      "applicableCategories",
      "excludedProducts",
      "excludedCategories",
    ] as const;

    const updateData: any = {};
    for (const field of fields) {
      const arr = (coupon as any)[field] as number[];
      if (arr && arr.length > 0) {
        const unique = [...new Set(arr)];
        if (unique.length !== arr.length) {
          updateData[field] = unique;
          result.fixed++;
        }
      }
    }

    if (coupon.discountType === "PERCENTAGE" && Number(coupon.discountValue) > 100) {
      result.errors.push(
        `Coupon ${coupon.id} (${coupon.code}): percentage discount ${coupon.discountValue}% > 100%`
      );
    }

    if (Object.keys(updateData).length > 0) {
      try {
        await prisma.coupon.update({
          where: { id: coupon.id },
          data: updateData,
        });
      } catch (e: any) {
        result.errors.push(`Coupon ${coupon.id}: ${e.message}`);
      }
    }
  }

  return result;
}

async function cleanWallets(): Promise<CleanResult> {
  const result: CleanResult = { step: "Wallets", fixed: 0, errors: [] };

  const negativeBalance = await prisma.wallet.findMany({
    where: { balance: { lt: 0 } },
  });

  for (const wallet of negativeBalance) {
    result.errors.push(
      `Wallet ${wallet.id} (userId: ${wallet.userId}): negative balance ${wallet.balance}`
    );
  }

  return result;
}

async function cleanOrphanedRecords(): Promise<CleanResult> {
  const result: CleanResult = { step: "Orphans", fixed: 0, errors: [] };

  const orphans = [
    {
      table: "Address",
      fk: "userId",
      refTable: "User",
    },
    {
      table: "CartItem",
      fk: "cartId",
      refTable: "Cart",
    },
    {
      table: "OrderItem",
      fk: "orderId",
      refTable: "Order",
    },
    {
      table: "WalletTransaction",
      fk: "walletId",
      refTable: "Wallet",
    },
  ];

  for (const o of orphans) {
    try {
      const deleted = await prisma.$executeRaw`
        DELETE FROM ${prisma.$queryRawUnsafe(`"${o.table}"`)}
        WHERE "${o.fk}" NOT IN (SELECT id FROM ${prisma.$queryRawUnsafe(`"${o.refTable}"`)})
      `;
      if (deleted > 0) {
        result.fixed += deleted;
      }
    } catch (e: any) {
      result.errors.push(`${o.table}: ${e.message}`);
    }
  }

  return result;
}

async function cleanReviews(): Promise<CleanResult> {
  const result: CleanResult = { step: "Reviews", fixed: 0, errors: [] };

  const badRatings = await prisma.productReview.findMany({
    where: {
      OR: [{ rating: { lt: 1 } }, { rating: { gt: 5 } }],
    },
  });

  for (const review of badRatings) {
    try {
      const clamped = Math.min(5, Math.max(1, review.rating));
      await prisma.productReview.update({
        where: { id: review.id },
        data: { rating: clamped },
      });
      result.fixed++;
    } catch (e: any) {
      result.errors.push(`Review ${review.id}: ${e.message}`);
    }
  }

  return result;
}

async function main() {
  console.log("=".repeat(60));
  console.log("🧹 Market Al Zaeem — Data Cleanup Script");
  console.log("=".repeat(60));
  console.log(`Started at: ${new Date().toISOString()}\n`);

  console.log("Step 1: Cleaning Users...");
  results.push(await cleanUsers());

  console.log("Step 2: Cleaning Products...");
  results.push(await cleanProducts());

  console.log("Step 3: Cleaning OrderItems...");
  results.push(await cleanOrderItems());

  console.log("Step 4: Validating Orders...");
  results.push(await cleanOrders());

  console.log("Step 5: Cleaning Inventory...");
  results.push(await cleanInventory());

  console.log("Step 6: Cleaning Coupons...");
  results.push(await cleanCoupons());

  console.log("Step 7: Validating Wallets...");
  results.push(await cleanWallets());

  console.log("Step 8: Cleaning Orphaned Records...");
  results.push(await cleanOrphanedRecords());

  console.log("Step 9: Cleaning Reviews...");
  results.push(await cleanReviews());

  console.log("\n" + "=".repeat(60));
  console.log("📊 CLEANUP SUMMARY");
  console.log("=".repeat(60));

  let totalFixed = 0;
  let totalErrors = 0;

  for (const r of results) {
    const status = r.errors.length === 0 ? "✅" : "⚠️";
    console.log(
      `${status} ${r.step}: ${r.fixed} fixed, ${r.errors.length} errors`
    );
    totalFixed += r.fixed;
    totalErrors += r.errors.length;

    if (r.errors.length > 0) {
      for (const err of r.errors.slice(0, 5)) {
        console.log(`   → ${err}`);
      }
      if (r.errors.length > 5) {
        console.log(`   → ... and ${r.errors.length - 5} more`);
      }
    }
  }

  console.log(`\nTotal: ${totalFixed} fixed, ${totalErrors} errors`);
  console.log(`Finished at: ${new Date().toISOString()}`);

  if (totalErrors > 0) {
    console.log(
      "\n⚠️  Some issues require manual review. Check errors above."
    );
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
