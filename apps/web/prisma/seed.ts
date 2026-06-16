import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...\n");

  const hashAdmin = await bcrypt.hash("admin123", 12);
  const hashUser = await bcrypt.hash("123456", 12);

  function normalizePhone(phone: string): string {
    let cleaned = phone.replace(/[\s\-()]/g, "");
    if (cleaned.startsWith("+2")) return cleaned;
    if (cleaned.startsWith("002")) return "+" + cleaned.slice(2);
    if (cleaned.startsWith("0")) return "+20" + cleaned.slice(1);
    return "+20" + cleaned;
  }

  // ── Branches ──────────────────────────────────────────────
  const branchNames = ["الفرع الرئيسي", "فرع المهندسين", "فرع مدينة نصر"];
  const branches = await Promise.all(branchNames.map((name, i) =>
    prisma.branch.upsert({
      where: { id: i + 1 },
      update: {},
      create: {
        id: i + 1,
        name: name,
        phone: `02${i + 1}23456789`,
        address: `شارع ${name}، القاهرة`,
        city: "القاهرة",
        isActive: true,
      },
    })
  ));
  console.log(`✓ ${branches.length} فروع`);

  // ── Users ─────────────────────────────────────────────────
  const superAdmin = await prisma.user.upsert({
    where: { phone: "01000000000" },
    update: {},
    create: {
      name: "مدير النظام", phone: "01000000000", normalizedPhone: normalizePhone("01000000000"), password: hashAdmin,
      role: "SUPER_ADMIN", customerType: "B2C", isActive: true,
      branchId: branches[0].id,
      cart: { create: {} },
      wallet: { create: { tier: "PLATINUM", balance: 10000, points: 5000, lifetimePoints: 15000 } },
    },
  });

  const admin = await prisma.user.upsert({
    where: { phone: "01000000001" },
    update: {},
    create: {
      name: "أحمد المدير", phone: "01000000001", normalizedPhone: normalizePhone("01000000001"), password: hashUser,
      role: "ADMIN", customerType: "B2C", isActive: true,
      branchId: branches[0].id,
      cart: { create: {} }, wallet: { create: {} },
    },
  });

  const manager = await prisma.user.upsert({
    where: { phone: "01000000002" },
    update: {},
    create: {
      name: "خالد المشرف", phone: "01000000002", normalizedPhone: normalizePhone("01000000002"), password: hashUser,
      role: "MANAGER", customerType: "B2C", isActive: true,
      branchId: branches[0].id,
      cart: { create: {} }, wallet: { create: {} },
    },
  });

  // B2C customers
  const customerNames = ["سارة أحمد", "مريم حسن", "يوسف إبراهيم", "نادية كمال", "عمر عبد الحميد"];
  for (let i = 0; i < customerNames.length; i++) {
    await prisma.user.upsert({
      where: { phone: `0111000000${i + 1}` },
      update: {},
      create: {
        name: customerNames[i], phone: `0111000000${i + 1}`, password: hashUser,
        role: "CUSTOMER", customerType: "B2C", isActive: true,
        cart: { create: {} }, wallet: { create: {} },
      },
    });
  }
  console.log(`✓ ${customerNames.length + 3} مستخدمين`);

  // ── Categories ────────────────────────────────────────────
  const categoryData = [
    { name: "خضروات", slug: "vegetables", sortOrder: 1 },
    { name: "فواكه", slug: "fruits", sortOrder: 2 },
    { name: "ألبان", slug: "dairy", sortOrder: 3 },
    { name: "لحوم", slug: "meat", sortOrder: 4 },
    { name: "مخبوزات", slug: "bakery", sortOrder: 5 },
    { name: "مشروبات", slug: "beverages", sortOrder: 6 },
    { name: "منظفات", slug: "cleaning", sortOrder: 7 },
    { name: "أخرى", slug: "other", sortOrder: 8 },
  ];

  const categories: { id: number; slug: string }[] = [];
  for (const cat of categoryData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: { ...cat, description: `منتجات ${cat.name}`, isActive: true },
    });
    categories.push(created);
  }
  console.log(`✓ ${categories.length} تصنيفات`);

  // ── Products ──────────────────────────────────────────────
  const productsData = [
    // خضروات
    { name: "طماطم ١ كجم", slug: "tomato", price: 12, wholesale: 9, minStockAlert: 20, cat: "vegetables", featured: true, baseUnit: UnitOfMeasure.KG, weightGrams: 1000 },
    { name: "بطاطس ١ كجم", slug: "potato", price: 15, wholesale: 11, stock: 400, cat: "vegetables", featured: true },
    { name: "بصل أبيض ١ كجم", slug: "onion", price: 18, wholesale: 14, stock: 350, cat: "vegetables" },
    { name: "خيار ١ كجم", slug: "cucumber", price: 14, wholesale: 10, stock: 250, cat: "vegetables" },
    { name: "جزر ١ كجم", slug: "carrot", price: 10, wholesale: 7, stock: 300, cat: "vegetables" },
    // فواكه
    { name: "تفاح أمريكي ١ كجم", slug: "apple", price: 65, wholesale: 55, stock: 150, cat: "fruits", featured: true },
    { name: "برتقال بلدي ١ كجم", slug: "orange", price: 15, wholesale: 11, stock: 350, cat: "fruits" },
    { name: "موز بلدي ١ كجم", slug: "banana", price: 20, wholesale: 15, stock: 200, cat: "fruits", featured: true },
    { name: "عنب بناتي ١ كجم", slug: "grapes", price: 45, wholesale: 37, stock: 100, cat: "fruits" },
    { name: "فراولة ١ كجم", slug: "strawberry", price: 30, wholesale: 24, stock: 80, cat: "fruits", featured: true },
    // ألبان
    { name: "حليب كامل الدسم ١ لتر - المراعي", slug: "milk-full", price: 32, wholesale: 27, stock: 200, cat: "dairy", featured: true },
    { name: "زبادي طبيعي ٥٠٠ مل - جهينة", slug: "yogurt", price: 18, wholesale: 14, stock: 150, cat: "dairy" },
    { name: "جبنة بيضاء طرية ٢٥٠ غم - أبو صرة", slug: "white-cheese", price: 35, wholesale: 28, stock: 100, cat: "dairy", featured: true },
    { name: "جبنة شيدر شرائح ٢٠٠ غم", slug: "cheddar", price: 45, wholesale: 38, stock: 80, cat: "dairy" },
    // لحوم
    { name: "دجاج طازج كامل ١ كجم", slug: "whole-chicken", price: 85, wholesale: 72, stock: 150, cat: "meat", featured: true },
    { name: "لحم بقري مفروم ١ كجم", slug: "beef-mince", price: 180, wholesale: 155, stock: 80, cat: "meat", featured: true },
    { name: "لحم غنم مقطع ١ كجم", slug: "lamb-cubes", price: 250, wholesale: 215, stock: 60, cat: "meat" },
    // مخبوزات
    { name: "عيش فينو ٨ حبات", slug: "fino-bread", price: 8, wholesale: 6, stock: 600, cat: "bakery", featured: true },
    { name: "عيش بلدي ١٠ حبات", slug: "balady-bread", price: 5, wholesale: 3.5, stock: 1000, cat: "bakery" },
    { name: "كرواسون زبدة كبير", slug: "croissant", price: 18, wholesale: 14, stock: 100, cat: "bakery" },
    // مشروبات
    { name: "مياه معدنية ٦٠٠ مل", slug: "water-600ml", price: 3.5, wholesale: 2.5, stock: 2000, cat: "beverages" },
    { name: "كوكاكولا زجاجة ٣٣٠ مل", slug: "coke-330ml", price: 8, wholesale: 6, stock: 1000, cat: "beverages" },
    { name: "عصير مانجو طبيعي ١ لتر - جهينة", slug: "mango-juice", price: 28, wholesale: 23, stock: 120, cat: "beverages", featured: true },
    { name: "شاي ليبتون ١٠٠ كيس", slug: "tea-100bags", price: 42, wholesale: 35, stock: 200, cat: "beverages" },
    // منظفات
    { name: "صابون سائل ٥٠٠ مل - بريل", slug: "liquid-soap", price: 22, wholesale: 18, stock: 200, cat: "cleaning" },
    { name: "مبيض ١ لتر - كلوركس", slug: "bleach", price: 18, wholesale: 14, stock: 180, cat: "cleaning" },
    { name: "سائل غسيل أطباق ٤٠٠ مل", slug: "dish-soap", price: 15, wholesale: 11, stock: 250, cat: "cleaning" },
    // أخرى
    { name: "أرز بسمتي هندي ٥ كجم", slug: "basmati-rice-5kg", price: 120, wholesale: 102, stock: 150, cat: "other", featured: true },
    { name: "سكر ناعم ١ كجم", slug: "sugar", price: 28, wholesale: 24, stock: 400, cat: "other" },
    { name: "زيت دوار الشمس ١ لتر - عافية", slug: "sunflower-oil", price: 42, wholesale: 36, stock: 200, cat: "other", featured: true },
  ];

  const productMap: Record<string, number> = {};
  for (const p of productsData) {
    const cat = categories.find((c) => c.slug === p.cat);
    if (!cat) continue;
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        name: p.name, slug: p.slug, price: p.price,
        wholesalePrice: p.wholesale, stock: p.stock,
        isFeatured: p.featured ?? false, isActive: true,
        categoryId: cat.id, minStockAlert: 10,
        shortDescription: `${p.name} - ${cat.slug}`,
      },
    });
    productMap[p.slug] = product.id;

    for (const branch of branches) {
      await prisma.inventoryItem.upsert({
        where: { productId_branchId: { productId: product.id, branchId: branch.id } },
        update: { quantity: p.stock + Math.floor(Math.random() * 30) },
        create: { productId: product.id, branchId: branch.id, quantity: p.stock + Math.floor(Math.random() * 30), reservedQty: 0 },
      });
    }
  }
  console.log(`✓ ${productsData.length} منتج مع مخزون الفروع`);

  // ── Coupons ──────────────────────────────────────────────
  await prisma.coupon.upsert({
    where: { code: "WELCOME10" },
    update: {},
    create: { code: "WELCOME10", discountType: "PERCENTAGE", discountValue: 10, maxDiscount: 50, minOrderAmount: 100, usageLimit: 1000, isActive: true },
  });

  await prisma.coupon.upsert({
    where: { code: "SAVE50" },
    update: {},
    create: { code: "SAVE50", discountType: "FIXED", discountValue: 50, minOrderAmount: 300, usageLimit: 500, isActive: true },
  });
  console.log("✓ 2 كوبونات");

  // ── Delivery Zones ───────────────────────────────────────
  const zones = await Promise.all([
    prisma.deliveryZone.upsert({ where: { id: 1 }, update: {}, create: { name: "المهندسين", city: "القاهرة", areas: ["شارع سليمان أباظة", "شارع شهاب", "شارع جامعة الدول"], deliveryFee: 30, minOrder: 100, estimatedDays: 1, isActive: true } }),
    prisma.deliveryZone.upsert({ where: { id: 2 }, update: {}, create: { name: "مدينة نصر", city: "القاهرة", areas: ["شارع عباس العقاد", "شارع حسن المأمون", "شارع الطيران"], deliveryFee: 25, minOrder: 100, estimatedDays: 1, isActive: true } }),
    prisma.deliveryZone.upsert({ where: { id: 3 }, update: {}, create: { name: "6 أكتوبر", city: "الجيزة", areas: ["الحى السادس", "الحى الأول", "الحى الثالث"], deliveryFee: 50, minOrder: 150, estimatedDays: 2, isActive: true } }),
  ]);
  for (const zone of zones) {
    for (const branch of branches) {
      await prisma.branchZone.upsert({
        where: { branchId_deliveryZoneId: { branchId: branch.id, deliveryZoneId: zone.id } },
        update: {},
        create: { branchId: branch.id, deliveryZoneId: zone.id, priority: branch.id },
      });
    }
  }
  console.log(`✓ ${zones.length} مناطق توصيل`);

  // ── Referrals ────────────────────────────────────────────
  await prisma.referral.upsert({
    where: { code: "ALZAEM10" },
    update: {},
    create: { code: "ALZAEM10", referrerId: superAdmin.id, rewardType: "POINTS", rewardValue: 100 },
  });
  await prisma.referral.upsert({
    where: { code: "SHARE20" },
    update: {},
    create: { code: "SHARE20", referrerId: admin.id, rewardType: "POINTS", rewardValue: 50 },
  });

  // ── B2B Customers ───────────────────────────────────────
  const b2bUser = await prisma.user.upsert({
    where: { phone: "01220000001" },
    update: {},
    create: {
      name: "محمد التاجر", phone: "01220000001", password: hashUser,
      role: "B2B_CUSTOMER", customerType: "B2B", isApprovedB2B: true, isActive: true,
      cart: { create: {} }, wallet: { create: {} },
    },
  });
  const b2bNames = ["إبراهيم الجملة", "علي السوبرماركت", "محمود المطعم"];
  for (let i = 0; i < b2bNames.length; i++) {
    await prisma.user.upsert({
      where: { phone: `0122000000${i + 2}` },
      update: {},
      create: {
        name: b2bNames[i], phone: `0122000000${i + 2}`, password: hashUser,
        role: "B2B_CUSTOMER", customerType: "B2B", isApprovedB2B: true, isActive: true,
        cart: { create: {} }, wallet: { create: {} },
      },
    });
  }
  await prisma.$executeRawUnsafe(`INSERT INTO "B2BProfile" ("companyName", "businessType", "taxNumber", "creditLimit", "customDiscount", "minOrderAmount", "userId", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
    ON CONFLICT ("userId") DO UPDATE SET "companyName" = EXCLUDED."companyName"`, "مطعم النخبة", "RESTAURANT", "123456789", 5000, 5, 500, b2bUser.id);
  console.log(`✓ ${b2bNames.length + 1} عملاء جملة مع طلبات`);

  // ── Reviews ──────────────────────────────────────────────
  const allUsers = await prisma.user.findMany({ where: { role: "CUSTOMER" }, take: 5 });
  const allProducts = await prisma.product.findMany({ take: 10 });
  const reviewTexts = [
    "منتج ممتاز جداً، أنصح بيه", "جودة عالية والتوصيل كان سريع",
    "أول مرة أطلب وهتكون حاجة كويسة", "السعر مناسب جداً مقارنة بالجودة",
    "منتج جميل بس التغليف يحتاج تحسين",
  ];
  for (let i = 0; i < Math.min(allUsers.length, allProducts.length, 5); i++) {
    await prisma.productReview.create({
      data: { rating: 4 + (i % 2), comment: reviewTexts[i], isApproved: i < 3, productId: allProducts[i].id, userId: allUsers[i].id },
    });
  }
  console.log("✓ 5 تقييمات");

  // ── More coupons ─────────────────────────────────────────
  await prisma.coupon.upsert({
    where: { code: "RAMADAN2026" },
    update: {},
    create: { code: "RAMADAN2026", discountType: "PERCENTAGE", discountValue: 25, maxDiscount: 150, minOrderAmount: 200, usageLimit: 500, isActive: true, expiresAt: new Date("2026-06-30") },
  });
  await prisma.coupon.upsert({
    where: { code: "FIRSTORDER" },
    update: {},
    create: { code: "FIRSTORDER", discountType: "FIXED", discountValue: 30, minOrderAmount: 150, usageLimit: 2000, maxUsesPerUser: 1, isActive: true },
  });

  // ── Sample Orders ────────────────────────────────────────
  const sampleProducts = await prisma.product.findMany({ take: 5 });
  const sampleOrder = await prisma.order.upsert({
    where: { orderNumber: "ALZ-1001" },
    update: {},
    create: {
      orderNumber: "ALZ-1001", totalAmount: 245, subtotal: 275, discountAmount: 30, deliveryFee: 30,
      paymentMethod: "CASH_ON_DELIVERY" as any, status: "DELIVERED" as any, paymentStatus: "PAID" as any,
      addressToShip: "شارع سليمان أباظة، المهندسين، القاهرة",
      customerNote: "من فضلك اتصل قبل التوصيل", userId: allUsers[0]?.id || superAdmin.id,
      branchId: branches[0].id,
      items: { create: sampleProducts.slice(0, 3).map(p => ({ productId: p.id, quantity: 2, price: p.price, total: p.price * 2 })) as any },
      statusHistory: { create: (["PENDING", "ACCEPTED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED"] as any).map((status: string, idx: number) => ({ status, note: idx === 0 ? "تم استلام الطلب" : idx === 5 ? "تم التوصيل بنجاح" : "", changedById: superAdmin.id })) },
    },
  });

  await prisma.payment.upsert({
    where: { orderId: sampleOrder.id },
    update: {},
    create: { orderId: sampleOrder.id, amount: 245, method: "CASH_ON_DELIVERY" as any, status: "PAID" as any, note: "تم السداد كاش" },
  });
  console.log("✓ طلب تجريبي مع مدفوعات وسجل حالات");

  // ── Settings ─────────────────────────────────────────────
  const landingSettings = {
    heroTitle: "سوقك الشامل\nفي مكان واحد",
    heroSubtitle: "منتجات طازجة، بقالة، ومواد جملة توصل لباب بيتك",
    companyName: "سوق الزعيم",
    phone: "+20 100 000 0000",
    email: "info@marketalzaeem.com",
    whatsapp: "201000000000",
    aboutText: "سوقك الموثوق للمنتجات الطازجة والبقالة ومواد الجملة",
    currency: "ج.م",
  };
  for (const [key, value] of Object.entries(landingSettings)) {
    await prisma.setting.upsert({
      where: { key },
      update: { value: String(value), group: "landing" },
      create: { key, value: String(value), group: "landing" },
    });
  }

  await prisma.setting.upsert({
    where: { key: "taxPercentage" },
    update: { value: "14", group: "store" },
    create: { key: "taxPercentage", value: "14", group: "store" },
  });
  console.log("✓ الإعدادات");

  // ── Summary ──────────────────────────────────────────────
  const totalUsers = await prisma.user.count();
  const totalProducts = await prisma.product.count();
  const totalCategories = await prisma.category.count();
  const totalBranches = await prisma.branch.count();

  const totalCoupons = await prisma.coupon.count();
  const totalZones = await prisma.deliveryZone.count();

  console.log("\n" + "=".repeat(40));
  console.log("📊 ملخص البيانات:");
  console.log(`المستخدمين: ${totalUsers}`);
  console.log(`المنتجات: ${totalProducts}`);
  console.log(`التصنيفات: ${totalCategories}`);
  console.log(`الفروع: ${totalBranches}`);
  console.log(`مناطق التوصيل: ${totalZones}`);
  console.log(`كوبونات: ${totalCoupons}`);
  console.log("=".repeat(40));
  console.log("\n✅ تم seeding بنجاح!");
  console.log("\n🔑 بيانات الدخول:");
  console.log("   مدير النظام:  01000000000 / admin123");
  console.log("   أحمد المدير:  01000000001 / 123456");
  console.log("   خالد المشرف:  01000000002 / 123456");
  console.log("   عملاء B2C:    01110000001-5 / 123456");
  console.log("   عملاء B2B:    01220000001-4 / 123456");
  console.log("\n🎫 كوبونات:");
  console.log("   WELCOME10    - خصم 10% (حد أقصى 50 ج.م)");
  console.log("   SAVE50       - خصم 50 ج.م (أقل طلب 300 ج.م)");
  console.log("   RAMADAN2026  - خصم 25% (حد أقصى 150 ج.م)");
  console.log("   FIRSTORDER   - خصم 30 ج.م لأول طلب");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
