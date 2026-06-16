import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const SOFT_DELETE_MODELS = new Set([
  "User",
  "B2BProfile",
  "Branch",
  "Address",
  "Category",
  "Product",
  "ProductBatch",
  "InventoryItem",
  "Order",
  "DeliveryZone",
  "Coupon",
  "Wallet",
  "Referral",
  "Notification",
  "ProductReview",
  "Vendor",
  "BlogCategory",
  "BlogPost",
  "ProductVariant",
  "Shift",
  "ReturnRequest",
  "PurchaseOrder",
]);

function softDeleteMiddleware(): Parameters<typeof PrismaClient.prototype.$use>[0] {
  return async (params, next) => {
    const model = params.model;
    if (!model || !SOFT_DELETE_MODELS.has(model)) {
      return next(params);
    }

    if (params.action === "delete") {
      params.action = "update";
      params.args.data = { deletedAt: new Date(), isDeleted: true };
      return next(params);
    }

    if (params.action === "deleteMany") {
      params.action = "updateMany";
      if (!params.args.data) params.args.data = {};
      params.args.data.deletedAt = new Date();
      params.args.data.isDeleted = true;
      return next(params);
    }

    if (params.action === "findMany" || params.action === "findFirst") {
      if (!params.args.where) params.args.where = {};
      if (params.args.where.isDeleted === undefined && params.args.where.deletedAt === undefined) {
        const hasDeletedFilter =
          (params.args.where.OR as any[])?.some(
            (cond) => cond.isDeleted !== undefined || cond.deletedAt !== undefined
          ) ?? false;
        if (!hasDeletedFilter) {
          params.args.where.isDeleted = false;
        }
      }
    }

    if (params.action === "count") {
      if (!params.args.where) params.args.where = {};
      if (params.args.where.isDeleted === undefined && params.args.where.deletedAt === undefined) {
        params.args.where.isDeleted = false;
      }
    }

    return next(params);
  };
}

const MONETARY_FIELDS: Record<string, string[]> = {
  Product: ["price", "wholesalePrice", "costPrice", "discountedPrice"],
  Order: ["totalAmount", "subtotal", "discountAmount", "taxAmount", "deliveryFee"],
  OrderItem: ["price", "total", "costPrice", "wholesalePrice"],
  Payment: ["amount"],
  Wallet: ["balance"],
  WalletTransaction: ["amount", "balanceAfter"],
  B2BProfile: ["creditLimit", "currentCreditUsed", "customDiscount", "minOrderAmount"],
  Coupon: ["discountValue", "maxDiscount", "minOrderAmount"],
  DeliveryZone: ["deliveryFee", "minOrder"],
  Vendor: ["commissionPct"],
  CommissionTransaction: ["amount", "rate"],
  Shift: [
    "openingBalance", "closingBalance", "expectedCash", "cashCounted", "cashDiff",
    "totalCashSales", "totalCardSales", "totalWalletSales", "totalBankSales",
    "totalCreditSales", "totalAmount", "totalDiscount",
  ],
  ReturnItem: ["price"],
  ReturnRequest: ["refundAmount"],
  PurchaseOrder: ["totalAmount"],
  PurchaseOrderItem: ["unitPrice", "total"],
};

function decimalPrecisionMiddleware(): Parameters<typeof PrismaClient.prototype.$use>[0] {
  return async (params, next) => {
    const fields = MONETARY_FIELDS[params.model ?? ""];
    if (!fields) return next(params);

    const roundData = (data: any) => {
      if (!data || typeof data !== "object") return data;
      for (const field of fields) {
        if (data[field] !== undefined && data[field] !== null && typeof data[field] === "number") {
          data[field] = Math.round(data[field] * 100) / 100;
        }
      }
      return data;
    };

    if (params.args?.data) {
      if (params.action === "create" || params.action === "update" || params.action === "upsert") {
        roundData(params.args.data);
        if (params.args.data.create) roundData(params.args.data.create);
        if (params.args.data.update) roundData(params.args.data.update);
      }
      if (params.action === "updateMany" || params.action === "createMany") {
        roundData(params.args.data);
      }
    }

    return next(params);
  };
}

function createPrismaClient() {
  const dbUrl = process.env.DATABASE_URL || "postgresql://localhost:5432/market_alzaeem";
  const adapter = new PrismaPg({ connectionString: dbUrl });
  const client = new PrismaClient({ adapter });

  client.$use(decimalPrecisionMiddleware());
  client.$use(softDeleteMiddleware());

  return client;
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
