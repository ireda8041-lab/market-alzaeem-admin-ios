import { prisma } from "./prisma";

export async function getProductRecommendations(userId: number, limit = 6) {
  const userOrders = await prisma.order.findMany({
    where: { userId, status: { notIn: ["CANCELLED", "REJECTED"] } },
    include: { items: { include: { product: { select: { id: true, categoryId: true } } } } },
    take: 20,
    orderBy: { createdAt: "desc" },
  });

  const purchasedIds = new Set<number>();
  const categoryWeights = new Map<number, number>();

  for (const order of userOrders) {
    for (const item of order.items) {
      purchasedIds.add(item.product.id);
      const catId = item.product.categoryId;
      categoryWeights.set(catId, (categoryWeights.get(catId) || 0) + item.quantity);
    }
  }

  const topCategories = [...categoryWeights.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);

  if (topCategories.length === 0) {
    const popular = await prisma.product.findMany({
      where: { isActive: true, stock: { gt: 0 } },
      select: basicProductSelect,
      take: limit,
      orderBy: { createdAt: "desc" },
    });
    return popular;
  }

  const recommendations = await prisma.product.findMany({
    where: {
      isActive: true,
      stock: { gt: 0 },
      id: { notIn: [...purchasedIds] },
      categoryId: { in: topCategories },
    },
    select: basicProductSelect,
    take: limit,
    orderBy: { isFeatured: "desc" },
  });

  if (recommendations.length < limit) {
    const fallback = await prisma.product.findMany({
      where: { isActive: true, stock: { gt: 0 }, id: { notIn: [...purchasedIds, ...recommendations.map((r) => r.id)] } },
      select: basicProductSelect,
      take: limit - recommendations.length,
      orderBy: { createdAt: "desc" },
    });
    return [...recommendations, ...fallback];
  }

  return recommendations;
}

const basicProductSelect = {
  id: true, name: true, slug: true, price: true, wholesalePrice: true,
  imageUrl: true, stock: true, category: { select: { name: true, slug: true } },
} as const;

export async function getCustomerSegmentation() {
  const users = await prisma.user.findMany({
    where: { customerType: { in: ["B2C", "B2B"] }, isActive: true },
    include: { orders: { where: { status: { notIn: ["CANCELLED", "REJECTED"] } }, select: { totalAmount: true, createdAt: true } } },
  });

  const segments = { highValue: [] as any[], loyal: [] as any[], atRisk: [] as any[], new: [] as any[], dormant: [] as any[] };
  const now = Date.now();

  for (const u of users) {
    const totalSpent = u.orders.reduce((s, o) => s + o.totalAmount, 0);
    const orderCount = u.orders.length;
    const lastOrder = u.orders.length > 0 ? Math.max(...u.orders.map((o) => o.createdAt.getTime())) : 0;
    const daysSinceLastOrder = lastOrder ? (now - lastOrder) / 86400000 : 999;

    if (orderCount >= 5 && totalSpent > 500 && daysSinceLastOrder < 30) segments.highValue.push({ id: u.id, name: u.name, phone: u.phone, totalSpent, orderCount, daysSinceLastOrder: Math.round(daysSinceLastOrder) });
    else if (orderCount >= 3 && daysSinceLastOrder < 60) segments.loyal.push({ id: u.id, name: u.name, phone: u.phone, totalSpent, orderCount, daysSinceLastOrder: Math.round(daysSinceLastOrder) });
    else if (orderCount >= 3 && daysSinceLastOrder > 60) segments.atRisk.push({ id: u.id, name: u.name, phone: u.phone, totalSpent, orderCount, daysSinceLastOrder: Math.round(daysSinceLastOrder) });
    else if (daysSinceLastOrder < 30 && orderCount > 0) segments.new.push({ id: u.id, name: u.name, phone: u.phone, totalSpent, orderCount, daysSinceLastOrder: Math.round(daysSinceLastOrder) });
    else if (daysSinceLastOrder > 90) segments.dormant.push({ id: u.id, name: u.name, phone: u.phone, totalSpent, orderCount, daysSinceLastOrder: Math.round(daysSinceLastOrder) });
  }

  return {
    counts: { highValue: segments.highValue.length, loyal: segments.loyal.length, atRisk: segments.atRisk.length, new: segments.new.length, dormant: segments.dormant.length },
    segments,
  };
}

export async function forecastLowStock() {
  const products = await prisma.product.findMany({
    where: { isActive: true, stock: { gt: 0 } },
    include: {
      orderItems: {
        where: { order: { status: { notIn: ["CANCELLED", "REJECTED"] }, createdAt: { gte: new Date(Date.now() - 30 * 86400000) } } },
        select: { quantity: true },
      },
    },
  });

  const forecasts: any[] = [];
  for (const p of products) {
    const totalSold = p.orderItems.reduce((s, oi) => s + oi.quantity, 0);
    const dailyAvg = totalSold / 30;
    if (dailyAvg > 0 && p.stock > 0) {
      const daysRemaining = Math.floor(p.stock / dailyAvg);
      if (daysRemaining < 14) {
        forecasts.push({ id: p.id, name: p.name, stock: p.stock, dailyAvg: Math.round(dailyAvg * 10) / 10, daysRemaining, urgency: daysRemaining < 3 ? "critical" : daysRemaining < 7 ? "warning" : "low" });
      }
    }
  }
  return forecasts.sort((a, b) => a.daysRemaining - b.daysRemaining);
}
