import { prisma } from '../lib/prisma.js';
import bcrypt from 'bcryptjs';

async function seed() {
  const hash = await bcrypt.hash('123456', 12);
  
  await prisma.user.create({ data: { name: 'مدير النظام', phone: '0500000000', password: hash, role: 'SUPER_ADMIN', cart: { create: {} }, wallet: { create: { tier: 'PLATINUM' } } } });
  
  const cats = ['ألبان وأجبان', 'فواكه وخضروات', 'مخبوزات', 'لحوم ودواجن', 'مشروبات', 'مواد غذائية'];
  for (const c of cats) await prisma.category.create({ data: { name: c, slug: c.substring(0, 20) } });
  
  const catArr = await prisma.category.findMany();
  
  await prisma.product.createMany({ data: [
    { name: 'حليب طازج كامل الدسم ١ لتر', slug: 'milk', price: 10, wholesalePrice: 8.5, stock: 200, categoryId: catArr[0].id, isFeatured: true },
    { name: 'لبن زبادي طبيعي ٥٠٠ مل', slug: 'yogurt', price: 6, wholesalePrice: 4.5, stock: 150, categoryId: catArr[0].id, isFeatured: true },
    { name: 'جبنة بيضاء طرية ٢٥٠ غرام', slug: 'cheese', price: 15, wholesalePrice: 12, stock: 100, categoryId: catArr[0].id, isFeatured: true },
    { name: 'بيض عضوي ٣٠ حبة', slug: 'eggs', price: 28, wholesalePrice: 23, stock: 80, categoryId: catArr[0].id, isFeatured: true },
    { name: 'خبز عربي طازج', slug: 'bread', price: 3, wholesalePrice: 2.5, stock: 500, categoryId: catArr[2].id, isFeatured: true },
    { name: 'دجاج طازج كامل', slug: 'chicken', price: 35, wholesalePrice: 28, stock: 100, categoryId: catArr[3].id, isFeatured: true },
    { name: 'لحم غنم مقطع', slug: 'lamb', price: 65, wholesalePrice: 55, stock: 60, categoryId: catArr[3].id, isFeatured: true },
    { name: 'عصير برتقال طبيعي ١ لتر', slug: 'juice', price: 12, wholesalePrice: 9, stock: 200, categoryId: catArr[4].id, isFeatured: false },
    { name: 'مياه معدنية ٦٠٠ مل', slug: 'water', price: 2, wholesalePrice: 1.5, stock: 1000, categoryId: catArr[4].id, isFeatured: false },
    { name: 'أرز بسمتي هندي ١٠ كغ', slug: 'rice', price: 85, wholesalePrice: 72, stock: 150, categoryId: catArr[5].id, isFeatured: true },
    { name: 'زيت زيتون بكر ١ لتر', slug: 'oil', price: 45, wholesalePrice: 38, stock: 90, categoryId: catArr[5].id, isFeatured: true },
  ]});
  
  await prisma.coupon.createMany({ data: [
    { code: 'WELCOME10', discountType: 'PERCENTAGE', discountValue: 10, maxDiscount: 30, minOrderAmount: 50 },
    { code: 'SAVE50', discountType: 'FIXED', discountValue: 50, minOrderAmount: 200 },
  ]});
  
  console.log('Seed done: 1 admin, 6 cats, 11 products, 2 coupons');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
