import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const DATABASE_URL = "postgresql://localhost:5432/market_alzaeem?sslmode=disable";
const prisma = new PrismaClient({
  datasources: { db: { url: DATABASE_URL } },
});

async function main() {
  console.log("🔄 Setting up admin user...\n");

  const { default: bcrypt } = await import("bcryptjs");
  const hashPassword = await bcrypt.hash("redasamy123", 12);

  // Delete all existing users
  await prisma.user.deleteMany({});
  console.log("✓ All users deleted");

  // Create admin user
  const admin = await prisma.user.create({
    data: {
      name: "Admin",
      phone: "01015249745",
      password: hashPassword,
      role: "SUPER_ADMIN",
      customerType: "B2C",
      isActive: true,
      cart: { create: {} },
      wallet: { create: { tier: "PLATINUM", balance: 10000, points: 5000 } },
    },
  });

  console.log(`✓ Admin user created successfully!`);
  console.log("\n📱 Phone: 01015249745");
  console.log("🔑 Password: redasamy123");
}

main()
  .catch((e) => {
    console.error("❌ Error:", e.message || e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());