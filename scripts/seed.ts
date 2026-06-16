import { PrismaClient, Role, CustomerType, DiscountType, PaymentMethod, UnitOfMeasure } from "@prisma/client";
import bcrypt from "bcryptjs";
import { normalizePhoneEG } from "../apps/web/lib/decimal";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database (v2 schema)...");

  const hashedPassword = await bcrypt.hash("123456", 12);

  const superAdmin = await prisma.user.upsert({
    where: { phone: "0500000000" },
    update: {},
    create: {
      name: "Super Admin",
      phone: "0500000000",
      normalizedPhone: normalizePhoneEG("0500000000"),
      email: "admin@marketalzaeem.com",
      password: hashedPassword,
      role: "SUPER_ADMIN",
      customerType: "B2C",
      isApprovedB2B: false,
    },
  });
  console.log(`Created super admin: ${superAdmin.name}`);

  const branch = await prisma.branch.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: "Main Branch",
      phone: "+20 123 456 789",
      address: "شارع رئيسي، وسط البلد",
      city: "القاهرة",
    },
  });

  const branchManager = await prisma.user.upsert({
    where: { phone: "0500000001" },
    update: {},
    create: {
      name: "Branch Manager",
      phone: "0500000001",
      normalizedPhone: normalizePhoneEG("0500000001"),
      password: hashedPassword,
      role: "BRANCH_MANAGER",
      customerType: "B2C",
      branchId: branch.id,
    },
  });
  console.log(`Created branch manager: ${branchManager.name}`);

  const deliveryManager = await prisma.user.upsert({
    where: { phone: "0500000002" },
    update: {},
    create: {
      name: "Delivery Manager",
      phone: "0500000002",
      normalizedPhone: normalizePhoneEG("0500000002"),
      password: hashedPassword,
      role: "DELIVERY_MANAGER",
      customerType: "B2C",
    },
  });

  const testCustomer = await prisma.user.upsert({
    where: { phone: "0500000003" },
    update: {},
    create: {
      name: "Test Customer",
      phone: "0500000003",
      normalizedPhone: normalizePhoneEG("0500000003"),
      password: hashedPassword,
      role: "CUSTOMER",
      customerType: "B2C",
      cart: { create: {} },
    },
  });
  console.log(`Created test customer: ${testCustomer.name}`);

  const b2bCustomer = await prisma.user.upsert({
    where: { phone: "0500000004" },
    update: {},
    create: {
      name: "B2B Customer",
      phone: "0500000004",
      normalizedPhone: normalizePhoneEG("0500000004"),
      password: hashedPassword,
      role: "B2B_CUSTOMER",
      customerType: "B2B",
      isApprovedB2B: true,
      cart: { create: {} },
    },
  });

  await prisma.b2BProfile.upsert({
    where: { userId: b2bCustomer.id },
    update: {},
    create: {
      userId: b2bCustomer.id,
      companyName: "Test Company LLC",
      commercialRegister: "CR123456",
      taxNumber: "TAX789012",
      businessType: "Restaurant",
      creditLimit: 5000,
      customDiscount: 10,
      minOrderAmount: 200,
    },
  });
  console.log(`Created B2B customer: ${b2bCustomer.name}`);

  const categories = [
    { name: "Fruits & Vegetables", slug: "fruits-vegetables", description: "Fresh fruits and vegetables", sortOrder: 1 },
    { name: "Dairy & Eggs", slug: "dairy-eggs", description: "Dairy products and eggs", sortOrder: 2 },
    { name: "Bakery", slug: "bakery", description: "Fresh bread and bakery items", sortOrder: 3 },
    { name: "Meat & Poultry", slug: "meat-poultry", description: "Fresh meat and poultry", sortOrder: 4 },
    { name: "Beverages", slug: "beverages", description: "Drinks and beverages", sortOrder: 5 },
    { name: "Snacks", slug: "snacks", description: "Snacks and confectionery", sortOrder: 6 },
    { name: "Frozen Food", slug: "frozen-food", description: "Frozen food items", sortOrder: 7 },
    { name: "Household", slug: "household", description: "Household essentials", sortOrder: 8 },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }
  console.log("Categories created");

  const allCategories = await prisma.category.findMany();

  const products = [
    { name: "Red Apples", slug: "red-apples", price: 4.99, wholesalePrice: 3.50, costPrice: 2.50, minStockAlert: 10, categoryId: allCategories[0].id, isFeatured: true, baseUnit: UnitOfMeasure.KG, weightGrams: 1000 },
    { name: "Bananas", slug: "bananas", price: 2.99, wholesalePrice: 1.80, costPrice: 1.20, minStockAlert: 15, categoryId: allCategories[0].id, baseUnit: UnitOfMeasure.KG },
    { name: "Tomatoes", slug: "tomatoes", price: 3.49, wholesalePrice: 2.20, costPrice: 1.50, minStockAlert: 10, categoryId: allCategories[0].id, baseUnit: UnitOfMeasure.KG },
    { name: "Fresh Milk 1L", slug: "fresh-milk-1l", price: 5.99, wholesalePrice: 4.50, costPrice: 3.00, minStockAlert: 20, categoryId: allCategories[1].id, isFeatured: true, baseUnit: UnitOfMeasure.LITER, weightGrams: 1000 },
    { name: "Organic Eggs 12pcs", slug: "organic-eggs-12", price: 8.99, wholesalePrice: 6.50, costPrice: 4.00, minStockAlert: 5, categoryId: allCategories[1].id, baseUnit: UnitOfMeasure.PACK, weightGrams: 700 },
    { name: "White Bread", slug: "white-bread", price: 2.49, wholesalePrice: 1.50, costPrice: 0.80, minStockAlert: 20, categoryId: allCategories[2].id, baseUnit: UnitOfMeasure.PIECE, weightGrams: 400 },
    { name: "Chicken Breast 1kg", slug: "chicken-breast", price: 12.99, wholesalePrice: 9.50, costPrice: 6.00, minStockAlert: 8, categoryId: allCategories[3].id, isFeatured: true, baseUnit: UnitOfMeasure.KG },
    { name: "Orange Juice 1L", slug: "orange-juice", price: 6.49, wholesalePrice: 4.80, costPrice: 3.00, minStockAlert: 10, categoryId: allCategories[4].id, baseUnit: UnitOfMeasure.LITER },
    { name: "Potato Chips", slug: "potato-chips", price: 3.99, wholesalePrice: 2.50, costPrice: 1.50, minStockAlert: 30, categoryId: allCategories[5].id, baseUnit: UnitOfMeasure.PACK },
    { name: "Ice Cream Vanilla", slug: "ice-cream-vanilla", price: 7.99, wholesalePrice: 5.50, costPrice: 3.50, minStockAlert: 10, categoryId: allCategories[6].id, baseUnit: UnitOfMeasure.PACK },
  ];

  for (const prod of products) {
    await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {},
      create: prod,
    });
  }
  console.log("Products created");

  const allProducts = await prisma.product.findMany();
  for (const product of allProducts) {
    await prisma.inventoryItem.upsert({
      where: { productId_branchId: { productId: product.id, branchId: branch.id } },
      update: {},
      create: {
        productId: product.id,
        branchId: branch.id,
        quantity: 100,
      },
    });
  }
  console.log("Inventory initialized");

  const welcomeCoupon = await prisma.coupon.upsert({
    where: { code: "WELCOME10" },
    update: {},
    create: {
      code: "WELCOME10",
      discountType: "PERCENTAGE",
      discountValue: 10,
      maxDiscount: 20,
      minOrderAmount: 50,
      isActive: true,
    },
  });
  console.log("Coupon created: WELCOME10");

  await prisma.coupon.upsert({
    where: { code: "SAVE50" },
    update: {},
    create: {
      code: "SAVE50",
      discountType: "FIXED",
      discountValue: 50,
      minOrderAmount: 200,
      isActive: true,
    },
  });
  console.log("Coupon created: SAVE50");

  const blogCategories = [
    { name: "أخبار", slug: "news", sortOrder: 1, isActive: true },
    { name: "أعمال", slug: "business", sortOrder: 2, isActive: true },
    { name: "نصائح", slug: "tips", sortOrder: 3, isActive: true },
  ];

  for (const bc of blogCategories) {
    await prisma.blogCategory.upsert({
      where: { slug: bc.slug },
      update: {},
      create: bc,
    });
  }
  console.log("Blog categories created");

  const newsCat = await prisma.blogCategory.findUnique({ where: { slug: "news" } });
  const businessCat = await prisma.blogCategory.findUnique({ where: { slug: "business" } });
  const tipsCat = await prisma.blogCategory.findUnique({ where: { slug: "tips" } });

  const posts = [
    { title: "أهلاً بيك في سوق الزعيم", slug: "welcome-to-market-al-zaeem", content: "<h2>سوقك الموثوق</h2><p>سوق الزعيم هو وجهتك الأولى للمنتجات الطازجة والمواد الغذائية ومواد الجملة.</p><p>بنخدم عملاء التجزئة والشركات بأفضل الأسعار والتوصيل السريع.</p>", excerpt: "سوق الزعيم وجهتك الأولى للمنتجات الطازجة.", categoryId: newsCat?.id, isPublished: true, seoTitle: "أهلاً بيك في سوق الزعيم", seoDesc: "اكتشف سوق الزعيم، وجهتك الموثوقة للمنتجات الطازجة والمواد الغذائية والجملة." },
    { title: "ازاي توفر أكتر بأسعار الجملة", slug: "save-more-wholesale-pricing", content: "<h2>مميزات الجملة للشركات</h2><p>سجل كعميل جملة عشان تفتحلك أسعار خاصة وتسهيلات ائتمانية وقدرة على الطلب بكميات.</p><h3>المميزات:</h3><ul><li>أسعار جملة خاصة</li><li>حد ائتماني حتى 50,000 جنيه</li><li>خصومات مخصصة</li><li>مندوب مبيعات مخصص ليك</li></ul>", excerpt: "اعرف ازاي أسعار الجملة تقدر توفر فلوس لشركتك.", categoryId: businessCat?.id, isPublished: true, seoTitle: "ازاي توفر أكتر بأسعار الجملة | سوق الزعيم", seoDesc: "اعرف ازاي أسعار الجملة تقدر توفر فلوس لشركتك." },
    { title: "5 نصائح لتسوق أسرع", slug: "5-tips-faster-grocery-shopping", content: "<h2>تسوق بذكاء</h2><p>أفضل 5 نصائح عشان تسوق أسرع على تطبيق سوق الزعيم.</p><ol><li>احفظ منتجاتك المفضلة</li><li>استخدم إعادة الطلب من الطلبات السابقة</li><li>اعمل قوائم تسوق</li><li>ضبط عناوين التوصيل السريعة</li><li>شغل الإشعارات عشان تعرف حالة طلبك</li></ol>", excerpt: "أفضل 5 نصائح لتسوق أسرع على تطبيق سوق الزعيم.", categoryId: tipsCat?.id, isPublished: true },
  ];

  for (const post of posts) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: post,
      create: post as any,
    });
  }
  console.log("Blog Posts: 3 seeded");

  const milk = await prisma.product.findUnique({ where: { slug: "fresh-milk-1l" } });
  const bread = await prisma.product.findUnique({ where: { slug: "white-bread" } });
  const eggs = await prisma.product.findUnique({ where: { slug: "organic-eggs-12" } });

  if (superAdmin && milk) {
    await prisma.productReview.upsert({ where: { userId_productId: { userId: superAdmin.id, productId: milk.id } }, update: { rating: 5, comment: "Fresh and delicious! Always delivered on time.", isApproved: true, moderationStatus: "APPROVED" }, create: { rating: 5, comment: "Fresh and delicious! Always delivered on time.", userId: superAdmin.id, productId: milk.id, isApproved: true, moderationStatus: "APPROVED" } });
  }
  if (superAdmin && bread) {
    await prisma.productReview.upsert({ where: { userId_productId: { userId: superAdmin.id, productId: bread.id } }, update: { rating: 4, comment: "Great quality bread, perfect with every meal.", isApproved: true, moderationStatus: "APPROVED" }, create: { rating: 4, comment: "Great quality bread, perfect with every meal.", userId: superAdmin.id, productId: bread.id, isApproved: true, moderationStatus: "APPROVED" } });
  }
  if (superAdmin && eggs) {
    await prisma.productReview.upsert({ where: { userId_productId: { userId: superAdmin.id, productId: eggs.id } }, update: { rating: 5, comment: "Always fresh eggs, never had a bad batch.", isApproved: true, moderationStatus: "APPROVED" }, create: { rating: 5, comment: "Always fresh eggs, never had a bad batch.", userId: superAdmin.id, productId: eggs.id, isApproved: true, moderationStatus: "APPROVED" } });
  }
  console.log("Product Reviews: 3 seeded");

  console.log("\nSeed completed successfully!");
  console.log("\nTest Accounts:");
  console.log("  Super Admin:    0500000000 / 123456");
  console.log("  Branch Manager: 0500000001 / 123456");
  console.log("  Customer:       0500000003 / 123456");
  console.log("  B2B Customer:   0500000004 / 123456");
  console.log("\nكوبونات: WELCOME10 (خصم 10%)، SAVE50 (خصم 50 جنيه)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
