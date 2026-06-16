import { NextRequest } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { hasPermission } from "@/lib/rbac";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const ALLOWED_EXTS = ["jpg", "jpeg", "png", "webp", "avif", "gif"];
const MAX_SIZE = 10 * 1024 * 1024;
const MAX_DIMENSION = 4096;
const MIN_DIMENSION = 64;
const FOLDERS = ["products", "categories", "avatars", "banners", "blog", "brand"];

const MAGIC_BYTES: Record<string, Uint8Array[]> = {
  jpeg: [new Uint8Array([0xFF, 0xD8, 0xFF])],
  png: [new Uint8Array([0x89, 0x50, 0x4E, 0x47])],
  webp: [new Uint8Array([0x52, 0x49, 0x46, 0x46])],
  gif: [new Uint8Array([0x47, 0x49, 0x46, 0x38])],
  avif: [new Uint8Array([0x00, 0x00, 0x00, 0x1C, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66])],
};

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW = 60_000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count++;
  return true;
}

function validateContentType(buffer: Uint8Array, ext: string): boolean {
  const magic = MAGIC_BYTES[ext];
  if (!magic) return false;
  return magic.some((sig) =>
    sig.every((byte, i) => buffer[i] === byte)
  );
}

function parseJpegDimensions(buffer: Uint8Array): { width: number; height: number } | null {
  let offset = 2;
  while (offset < buffer.length - 1) {
    if (buffer[offset] !== 0xFF) return null;
    const marker = buffer[offset + 1];
    if (marker >= 0xC0 && marker <= 0xC3) {
      return {
        height: (buffer[offset + 5] << 8) | buffer[offset + 6],
        width: (buffer[offset + 7] << 8) | buffer[offset + 8],
      };
    }
    const len = (buffer[offset + 2] << 8) | buffer[offset + 3];
    offset += 2 + len;
  }
  return null;
}

function parsePngDimensions(buffer: Uint8Array): { width: number; height: number } | null {
  if (buffer.length < 24) return null;
  return {
    width: (buffer[16] << 24) | (buffer[17] << 16) | (buffer[18] << 8) | buffer[19],
    height: (buffer[20] << 24) | (buffer[21] << 16) | (buffer[22] << 8) | buffer[23],
  };
}

function parseWebpDimensions(buffer: Uint8Array): { width: number; height: number } | null {
  if (buffer.length < 30) return null;
  const w = ((buffer[27] << 8) | buffer[26]) & 0x3FFF;
  const h = ((buffer[29] << 8) | buffer[28]) & 0x3FFF;
  if (w === 0 || h === 0) return null;
  return { width: w, height: h };
}

function getImageDimensions(buffer: Uint8Array, ext: string): { width: number; height: number } | null {
  switch (ext) {
    case "jpeg":
    case "jpg":
      return parseJpegDimensions(buffer);
    case "png":
      return parsePngDimensions(buffer);
    case "webp":
      return parseWebpDimensions(buffer);
    default:
      return null;
  }
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(ip)) {
    return errorResponse("كثرة الطلبات. حاول بعد دقيقة", "RATE_LIMITED", 429);
  }

  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.create")) return unauthorizedResponse();

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const folder = (formData.get("folder") as string) || "products";

    if (!file) return errorResponse("الملف مطلوب");
    if (!ALLOWED_TYPES.includes(file.type)) return errorResponse("نوع الملف غير مسموح. المسموح: JPEG, PNG, WebP, AVIF, GIF");
    if (file.size > MAX_SIZE) return errorResponse("حجم الملف كبير جداً. الحد الأقصى 10 ميجابايت");
    if (!FOLDERS.includes(folder)) return errorResponse("المجلد غير صحيح");

    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) return errorResponse("امتداد الملف غير مسموح");

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length === 0) return errorResponse("الملف فارغ");

    if (!validateContentType(buffer, ext)) {
      return errorResponse("محتويات الملف لا تطابق الامتداد المصرح به");
    }

    if (ext === "jpeg" || ext === "jpg" || ext === "png" || ext === "webp") {
      const dims = getImageDimensions(buffer, ext);
      if (dims) {
        if (dims.width > MAX_DIMENSION || dims.height > MAX_DIMENSION) {
          return errorResponse(`الأبعاد كبيرة جداً. الحد الأقصى ${MAX_DIMENSION}x${MAX_DIMENSION} بكسل`);
        }
        if (dims.width < MIN_DIMENSION || dims.height < MIN_DIMENSION) {
          return errorResponse(`الأبعاد صغيرة جداً. الحد الأدنى ${MIN_DIMENSION}x${MIN_DIMENSION} بكسل`);
        }
      }
    }

    const filename = `${uuidv4()}.${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), buffer);

    const url = `/uploads/${folder}/${filename}`;
    return successResponse({ url, filename, folder }, "تم رفع الملف بنجاح", 201);
  } catch (error) {
    console.error("Upload error:", error);
    return errorResponse("فشل رفع الملف");
  }
}
