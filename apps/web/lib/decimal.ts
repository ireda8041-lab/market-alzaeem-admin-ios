import { Prisma } from "@prisma/client";

export function toDecimal(value: number | string | Prisma.Decimal): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

export function decimalToNumber(value: Prisma.Decimal | number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return value;
  return Number(new Prisma.Decimal(value));
}

export function roundDecimal(value: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function ensureDecimal(value: Prisma.Decimal | number | string): string {
  return new Prisma.Decimal(value).toFixed(2);
}

export function decimalSum(...values: (Prisma.Decimal | number | null | undefined)[]): number {
  return values.reduce((sum, val) => {
    if (val === null || val === undefined) return sum;
    return sum + decimalToNumber(val);
  }, 0);
}

export function decimalMul(a: Prisma.Decimal | number, b: Prisma.Decimal | number): number {
  return roundDecimal(decimalToNumber(a) * decimalToNumber(b));
}

export function decimalSub(a: Prisma.Decimal | number, b: Prisma.Decimal | number): number {
  return roundDecimal(decimalToNumber(a) - decimalToNumber(b));
}

export function decimalAdd(a: Prisma.Decimal | number, b: Prisma.Decimal | number): number {
  return roundDecimal(decimalToNumber(a) + decimalToNumber(b));
}

export function isDecimalPositive(value: Prisma.Decimal | number | null | undefined): boolean {
  return decimalToNumber(value) > 0;
}

export function isDecimalZero(value: Prisma.Decimal | number | null | undefined): boolean {
  return decimalToNumber(value) === 0;
}

export function formatEGP(value: Prisma.Decimal | number | null | undefined): string {
  const num = decimalToNumber(value);
  return num.toLocaleString("ar-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " ج.م";
}

export function normalizePhoneEG(phone: string): string {
  if (!phone) return "";
  let cleaned = phone.replace(/[\s\-()]/g, "");
  if (cleaned.startsWith("+2")) return cleaned;
  if (cleaned.startsWith("002")) return "+" + cleaned.slice(2);
  if (cleaned.startsWith("0")) return "+20" + cleaned.slice(1);
  return "+20" + cleaned;
}

export function isValidPhoneEG(phone: string): boolean {
  const normalized = normalizePhoneEG(phone);
  return /^\+20(10|11|12|15|16|17|18|19)\d{8}$/.test(normalized);
}

export function extractProductStock(inventoryItems: { quantity: number; reservedQty: number }[]): {
  total: number;
  available: number;
  reserved: number;
} {
  const total = inventoryItems.reduce((sum, i) => sum + i.quantity, 0);
  const reserved = inventoryItems.reduce((sum, i) => sum + i.reservedQty, 0);
  return { total, available: total - reserved, reserved };
}
