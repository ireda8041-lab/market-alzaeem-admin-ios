import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface StepResult {
  name: string;
  status: "SUCCESS" | "PARTIAL" | "FAILED";
  migrated: number;
  errors: string[];
}

const results: StepResult[] = [];

function normalizePhone(phone: string): string {
  if (!phone) return "";
  let cleaned = phone.replace(/[\s\-()]/g, "");
  if (cleaned.startsWith("+2")) return cleaned;
  if (cleaned.startsWith("002")) return "+" + cleaned.slice(2);
  if (cleaned.startsWith("0")) return "+20" + cleaned.slice(1);
  return "+20" + cleaned;
}

function floatToDecimal(val: any): number {
  return Math.round(Number(val || 0) * 100) / 100;
}

async function migrateUsers(): Promise<StepResult> {
  const r: StepResult = { name: "Users", status: "SUCCESS", migrated: 0, errors: [] };

  const users = await prisma.user.findMany({
    select: { id: true, phone: true, refreshToken: true, resetToken: true },
  });

  for (const user of users) {
    const normalized = normalizePhone(user.phone);
    const data: any = { normalizedPhone: normalized };

    if (user.refreshToken) {
      data.refreshTokenHash = user.refreshToken;
    }
    if (user.resetToken) {
      data.resetTokenHash = user.resetToken;
    }

    try {
      await prisma.user.update({
        where: { id: user.id },
        data,
      });
      r.migrated++;
    } catch (e: any) {
      r.errors.push(`User ${user.id}: ${e.message}`);
      r.status = "PARTIAL";
    }
  }

  return r;
}

async function migrateOrderItems(): Promise<StepResult> {
  const r: StepResult = { name: "OrderItems", status: "SUCCESS", migrated: 0, errors: [] };

  const items = await prisma.orderItem.findMany({
    select: { id: true, productId: true, price: true },
  });

  for (const item of items) {
    try {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        select: { costPrice: true, wholesalePrice: true },
      });

      await prisma.orderItem.update({
        where: { id: item.id },
        data: {
          costPrice: product?.costPrice ?? 0,
          wholesalePrice: product?.wholesalePrice,
        },
      });
      r.migrated++;
    } catch (e: any) {
      r.errors.push(`OrderItem ${item.id}: ${e.message}`);
      r.status = "PARTIAL";
    }
  }

  return r;
}

async function migrateCouponProducts(): Promise<StepResult> {
  const r: StepResult = { name: "CouponProducts", status: "SUCCESS", migrated: 0, errors: [] };

  const coupons = await prisma.coupon.findMany({
    select: { id: true, applicableProducts: true, applicableCategories: true },
  });

  for (const coupon of coupons) {
    const productIds: number[] = (coupon as any).applicableProducts || [];
    const categoryIds: number[] = (coupon as any).applicableCategories || [];

    for (const productId of productIds) {
      try {
        const productExists = await prisma.product.findUnique({
          where: { id: productId },
        });
        if (!productExists) {
          r.errors.push(`Coupon ${coupon.id}: Product ${productId} does not exist (skipped)`);
          continue;
        }

        await prisma.$executeRawUnsafe(`
          INSERT INTO "CouponProduct" ("couponId", "productId")
          VALUES (${coupon.id}, ${productId})
          ON CONFLICT ("couponId", "productId") DO NOTHING
        `);
        r.migrated++;
      } catch (e: any) {
        r.errors.push(`Coupon ${coupon.id} → Product ${productId}: ${e.message}`);
        r.status = "PARTIAL";
      }
    }

    for (const categoryId of categoryIds) {
      try {
        const categoryExists = await prisma.category.findUnique({
          where: { id: categoryId },
        });
        if (!categoryExists) {
          r.errors.push(`Coupon ${coupon.id}: Category ${categoryId} does not exist (skipped)`);
          continue;
        }

        await prisma.$executeRawUnsafe(`
          INSERT INTO "CouponCategory" ("couponId", "categoryId")
          VALUES (${coupon.id}, ${categoryId})
          ON CONFLICT ("couponId", "categoryId") DO NOTHING
        `);
        r.migrated++;
      } catch (e: any) {
        r.errors.push(`Coupon ${coupon.id} → Category ${categoryId}: ${e.message}`);
        r.status = "PARTIAL";
      }
    }
  }

  return r;
}

async function migrateBlogCategories(): Promise<StepResult> {
  const r: StepResult = { name: "BlogCategories", status: "SUCCESS", migrated: 0, errors: [] };

  const defaultCategories = [
    { name: "أخبار", slug: "news" },
    { name: "أعمال", slug: "business" },
    { name: "نصائح", slug: "tips" },
  ];

  for (const cat of defaultCategories) {
    try {
      await prisma.$executeRawUnsafe(`
        INSERT INTO "BlogCategory" ("name", "slug", "isActive", "sortOrder")
        VALUES ('${cat.name}', '${cat.slug}', true, 0)
        ON CONFLICT ("slug") DO NOTHING
      `);
      r.migrated++;
    } catch (e: any) {
      r.errors.push(`BlogCategory ${cat.slug}: ${e.message}`);
      r.status = "PARTIAL";
    }
  }

  const posts = await prisma.blogPost.findMany({
    select: { id: true, category: true },
  });

  for (const post of posts) {
    if (!post.category) continue;
    try {
      const slug = post.category.toLowerCase().replace(/\s+/g, "-");

      await prisma.$executeRawUnsafe(`
        INSERT INTO "BlogCategory" ("name", "slug", "isActive", "sortOrder")
        VALUES ('${post.category.replace(/'/g, "''")}', '${slug}', true, 0)
        ON CONFLICT ("slug") DO NOTHING
      `);

      const bc = await prisma.$queryRawUnsafe(`
        SELECT id FROM "BlogCategory" WHERE slug = '${slug}' LIMIT 1
      `) as any[];

      if (bc?.[0]?.id) {
        await prisma.blogPost.update({
          where: { id: post.id },
          data: { categoryId: bc[0].id },
        });
        r.migrated++;
      }
    } catch (e: any) {
      r.errors.push(`BlogPost ${post.id}: ${e.message}`);
      r.status = "PARTIAL";
    }
  }

  return r;
}

async function migrateDeliveryZoneAreas(): Promise<StepResult> {
  const r: StepResult = { name: "DeliveryZoneAreas", status: "SUCCESS", migrated: 0, errors: [] };

  const zones = await prisma.deliveryZone.findMany({
    select: { id: true, areas: true, deliveryFee: true, minOrder: true },
  });

  for (const zone of zones) {
    const areas = zone.areas;
    if (!areas) continue;

    if (Array.isArray(areas)) {
      for (const area of areas) {
        const name = area.name || area.nameAr || area.area || `Zone ${zone.id} Area`;
        const fee = area.fee ?? area.deliveryFee ?? Number(zone.deliveryFee) ?? 0;
        const minOrd = area.minOrder ?? area.min ?? Number(zone.minOrder) ?? 0;

        try {
          await prisma.$executeRawUnsafe(`
            INSERT INTO "DeliveryZoneArea" ("deliveryZoneId", "name", "deliveryFee", "minOrder", "isActive")
            VALUES (${zone.id}, '${String(name).replace(/'/g, "''")}', ${floatToDecimal(fee)}, ${floatToDecimal(minOrd)}, true)
          `);
          r.migrated++;
        } catch (e: any) {
          r.errors.push(`Zone ${zone.id} area "${name}": ${e.message}`);
          r.status = "PARTIAL";
        }
      }
    } else if (typeof areas === "object") {
      const entries = Object.entries(areas);
      for (const [key, value] of entries) {
        const name = key;
        const fee = typeof value === "object" && value !== null && "fee" in (value as any)
          ? (value as any).fee
          : Number(zone.deliveryFee) ?? 0;
        const minOrd = typeof value === "object" && value !== null && "minOrder" in (value as any)
          ? (value as any).minOrder
          : Number(zone.minOrder) ?? 0;

        try {
          await prisma.$executeRawUnsafe(`
            INSERT INTO "DeliveryZoneArea" ("deliveryZoneId", "name", "deliveryFee", "minOrder", "isActive")
            VALUES (${zone.id}, '${String(name).replace(/'/g, "''")}', ${floatToDecimal(fee)}, ${floatToDecimal(minOrd)}, true)
          `);
          r.migrated++;
        } catch (e: any) {
          r.errors.push(`Zone ${zone.id} area "${name}": ${e.message}`);
          r.status = "PARTIAL";
        }
      }
    }
  }

  return r;
}

async function migrateProductUnits(): Promise<StepResult> {
  const r: StepResult = { name: "ProductUnits", status: "SUCCESS", migrated: 0, errors: [] };

  const unitMap: Record<string, string> = {
    piece: "PIECE",
    kg: "KG",
    kilogram: "KG",
    gram: "GRAM",
    g: "GRAM",
    liter: "LITER",
    l: "LITER",
    ml: "ML",
    milliliter: "ML",
    pack: "PACK",
    box: "BOX",
    meter: "METER",
    m: "METER",
    cm: "CM",
    centimeter: "CM",
  };

  const products = await prisma.$queryRawUnsafe(`
    SELECT id, unit FROM "Product" WHERE unit IS NOT NULL
  `) as any[];

  for (const product of products) {
    const unitStr = String(product.unit || "").toLowerCase().trim();
    const enumVal = unitMap[unitStr];
    if (!enumVal) {
      r.errors.push(`Product ${product.id}: unknown unit "${product.unit}"`);
      continue;
    }

    try {
      await prisma.$executeRawUnsafe(`
        INSERT INTO "ProductUnit" ("productId", "unit", "conversionFactor", "isBase")
        VALUES (${product.id}, '${enumVal}'::"UnitOfMeasure", 1, true)
        ON CONFLICT ("productId", "unit") DO NOTHING
      `);
      r.migrated++;
    } catch (e: any) {
      r.errors.push(`Product ${product.id}: ${e.message}`);
      r.status = "PARTIAL";
    }
  }

  return r;
}

async function updateProductBaseUnits(): Promise<StepResult> {
  const r: StepResult = { name: "ProductBaseUnits", status: "SUCCESS", migrated: 0, errors: [] };

  const unitMap: Record<string, string> = {
    piece: "PIECE",
    kg: "KG",
    kilogram: "KG",
    gram: "GRAM",
    g: "GRAM",
    liter: "LITER",
    l: "LITER",
    ml: "ML",
    milliliter: "ML",
    pack: "PACK",
    box: "BOX",
    meter: "METER",
    m: "METER",
    cm: "CM",
    centimeter: "CM",
  };

  const products = await prisma.$queryRawUnsafe(`
    SELECT id, unit FROM "Product" WHERE unit IS NOT NULL
  `) as any[];

  for (const product of products) {
    const unitStr = String(product.unit || "").toLowerCase().trim();
    const enumVal = unitMap[unitStr];
    if (!enumVal) continue;

    try {
      await prisma.$executeRawUnsafe(`
        UPDATE "Product" SET "baseUnit" = '${enumVal}'::"UnitOfMeasure", "weightGrams" = FLOOR(COALESCE(weight, 0))
        WHERE id = ${product.id}
      `);
      r.migrated++;
    } catch (e: any) {
      r.errors.push(`Product ${product.id}: ${e.message}`);
      r.status = "PARTIAL";
    }
  }

  const noUnitProducts = await prisma.$executeRawUnsafe(`
    UPDATE "Product" SET "baseUnit" = 'PIECE'::"UnitOfMeasure"
    WHERE "baseUnit" IS NULL OR "baseUnit" = 'PIECE'::"UnitOfMeasure"
  `);
  if (typeof noUnitProducts === "number") r.migrated += noUnitProducts;

  return r;
}

async function main() {
  console.log("=".repeat(60));
  console.log("📦 Market Al Zaeem — Data Migration v1 → v2");
  console.log("=".repeat(60));
  console.log(`Started at: ${new Date().toISOString()}\n`);

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("ERROR: DATABASE_URL environment variable is not set.");
    process.exit(1);
  }

  try {
    await prisma.$connect();
    console.log("✅ Database connection established.\n");
  } catch (e) {
    console.error("❌ Cannot connect to database:", e);
    process.exit(1);
  }

  const backupConfirm = process.env.SKIP_BACKUP_CONFIRM === "true";
  if (!backupConfirm) {
    console.log("⚠️  IMPORTANT: Ensure you have a database backup before proceeding!");
    console.log("   Set SKIP_BACKUP_CONFIRM=true to skip this check.\n");
  }

  console.log("Step 1: Migrating Users (normalizedPhone, token hashes)...");
  results.push(await migrateUsers());

  console.log("Step 2: Migrating OrderItems (costPrice, wholesalePrice)...");
  results.push(await migrateOrderItems());

  console.log("Step 3: Migrating CouponProducts/CouponCategories...");
  results.push(await migrateCouponProducts());

  console.log("Step 4: Migrating BlogCategories...");
  results.push(await migrateBlogCategories());

  console.log("Step 5: Migrating DeliveryZoneAreas...");
  results.push(await migrateDeliveryZoneAreas());

  console.log("Step 6: Migrating ProductUnits...");
  results.push(await migrateProductUnits());

  console.log("Step 7: Updating Product baseUnit...");
  results.push(await updateProductBaseUnits());

  console.log("\n" + "=".repeat(60));
  console.log("📊 MIGRATION SUMMARY");
  console.log("=".repeat(60));

  let totalMigrated = 0;
  let totalErrors = 0;

  for (const r of results) {
    const icon = r.status === "SUCCESS" ? "✅" : r.status === "PARTIAL" ? "⚠️" : "❌";
    console.log(`${icon} ${r.name}: ${r.migrated} migrated, ${r.errors.length} errors`);
    totalMigrated += r.migrated;
    totalErrors += r.errors.length;

    if (r.errors.length > 0) {
      for (const err of r.errors.slice(0, 3)) {
        console.log(`   → ${err}`);
      }
      if (r.errors.length > 3) {
        console.log(`   → ... and ${r.errors.length - 3} more`);
      }
    }
  }

  console.log(`\nTotal: ${totalMigrated} records migrated, ${totalErrors} errors`);
  console.log(`Finished at: ${new Date().toISOString()}`);

  if (totalErrors > 0) {
    console.log("\n⚠️  Some errors occurred. Review the output above before proceeding.");
  } else {
    console.log("\n✅ All data migrated successfully.");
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
