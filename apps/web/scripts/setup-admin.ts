import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🔄 Setting up admin user...\n");

  const hashPassword = await bcrypt.hash("redasamy123", 12);

  // Delete all existing users
  await prisma.user.deleteMany({});
  console.log("✓ All existing users deleted");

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

  console.log(`✓ Admin user created`);
  console.log("\n📱 Phone: 01015249745");
  console.log("🔑 Password: redasamy123");
}

main()
  .catch((e) => {
    console.error("❌ Error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());