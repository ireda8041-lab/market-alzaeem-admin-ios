import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const r2Client = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || "",
  },
});

const BUCKET = process.env.R2_BUCKET_NAME || "elzaeem-uploads";
const PUBLIC_URL = process.env.R2_PUBLIC_URL || `https://${BUCKET}.r2.dev`;

export type UploadResult = { url: string; key: string };

export async function uploadFile(
  buffer: Buffer,
  fileName: string,
  folder: string = "products"
): Promise<UploadResult> {
  const ext = fileName.split(".").pop() || "jpg";
  const key = `${folder}/${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;

  await r2Client.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: getMimeType(ext),
      CacheControl: "public, max-age=31536000",
    })
  );

  return { url: `${PUBLIC_URL}/${key}`, key };
}

export async function uploadBase64(
  base64: string,
  fileName: string,
  folder: string = "products"
): Promise<UploadResult> {
  const matches = base64.match(/^data:(.+);base64,(.+)$/);
  if (!matches) throw new Error("Invalid base64 data");

  const buffer = Buffer.from(matches[2], "base64");
  return uploadFile(buffer, fileName, folder);
}

export async function deleteFile(key: string): Promise<void> {
  await r2Client.send(
    new DeleteObjectCommand({
      Bucket: BUCKET,
      Key: key,
    })
  );
}

export async function getSignedDownloadUrl(key: string, expiresIn: number = 3600): Promise<string> {
  return getSignedUrl(
    r2Client,
    new GetObjectCommand({ Bucket: BUCKET, Key: key }),
    { expiresIn }
  );
}

export function getPublicUrl(key: string): string {
  return `${PUBLIC_URL}/${key}`;
}

function getMimeType(ext: string): string {
  const mimes: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    svg: "image/svg+xml",
    pdf: "application/pdf",
  };
  return mimes[ext.toLowerCase()] || "application/octet-stream";
}

export async function uploadProductImage(
  buffer: Buffer,
  fileName: string
): Promise<UploadResult> {
  return uploadFile(buffer, fileName, "products");
}

export async function uploadCategoryImage(
  buffer: Buffer,
  fileName: string
): Promise<UploadResult> {
  return uploadFile(buffer, fileName, "categories");
}

export async function uploadAvatar(
  buffer: Buffer,
  fileName: string
): Promise<UploadResult> {
  return uploadFile(buffer, fileName, "avatars");
}
