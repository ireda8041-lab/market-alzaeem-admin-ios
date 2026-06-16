import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

export default async function globalSetup() {
  console.log("🌱 Seeding test database for E2E tests...\n");
  console.log("DATABASE_URL:", process.env.DATABASE_URL ? "SET" : "NOT SET");

  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
  const prisma = new PrismaClient({ adapter });

  try {
    const hashUser = await bcrypt.hash("123456", 12);

    // Create test categories
    const categories = await Promise.all([
      prisma.category.upsert({
        where: { slug: "vegetables" },
        update: {},
        create: { name: "خضروات", slug: "vegetables", description: "خضروات طازجة", isActive: true, sortOrder: 1 },
      }),
      prisma.category.upsert({
        where: { slug: "fruits" },
        update: {},
        create: { name: "فواكه", slug: "fruits", description: "فواكه طازجة", isActive: true, sortOrder: 2 },
      }),
      prisma.category.upsert({
        where: { slug: "meat" },
        update: {},
        create: { name: "لحوم", slug: "meat", description: "لحوم طازجة", isActive: true, sortOrder: 3 },
      }),
    ]);
    console.log(`✓ ${categories.length} test categories created`);

    // Create test products
    const productsData = [
      { name: "طماطم ١ كجم", slug: "tomato", price: 12, stock: 500, cat: "vegetables", featured: true },
      { name: "بطاطس ١ كجم", slug: "potato", price: 15, stock: 400, cat: "vegetables", featured: true },
      { name: "تفاح أمريكي ١ كجم", slug: "apple", price: 65, stock: 150, cat: "fruits", featured: true },
      { name: "برتقال بلدي ١ كجم", slug: "orange", price: 15, stock: 350, cat: "fruits" },
      { name: "دجاج طازج كامل ١ كجم", slug: "whole-chicken", price: 85, stock: 150, cat: "meat", featured: true },
      { name: "لحم بقري مفروم ١ كجم", slug: "beef-mince", price: 180, stock: 80, cat: "meat", featured: true },
    ];

    for (const p of productsData) {
      const cat = categories.find((c) => c.slug === p.cat);
      if (!cat) continue;
      await prisma.product.upsert({
        where: { slug: p.slug },
        update: {
          name: p.name,
          price: p.price,
          stock: p.stock,
          isFeatured: p.featured ?? false,
          isActive: true,
          categoryId: cat.id,
        },
        create: {
          name: p.name,
          slug: p.slug,
          price: p.price,
          stock: p.stock,
          isFeatured: p.featured ?? false,
          isActive: true,
          categoryId: cat.id,
          shortDescription: `${p.name} - ${cat.slug}`,
        },
      });
    }
    console.log(`✓ ${productsData.length} test products created`);

    // Create test user for login
    await prisma.user.upsert({
      where: { phone: "01000000000" },
      update: {
        password: hashUser,
        role: "SUPER_ADMIN",
        isActive: true,
      },
      create: {
        name: "Test Admin",
        phone: "01000000000",
        password: hashUser,
        role: "SUPER_ADMIN",
        customerType: "B2C",
        isActive: true,
        cart: { create: {} },
        wallet: { create: { tier: "PLATINUM", balance: 10000, points: 5000 } },
      },
    });
    console.log("✓ Test admin user created");

    console.log("\n✅ Test database seeded successfully!");
  } catch (error) {
    console.error("❌ Test seed error:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}