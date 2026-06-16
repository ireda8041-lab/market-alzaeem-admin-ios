import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";
import { addressSchema } from "@/lib/validations";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";

async function checkAddressRL(request: NextRequest) {
  const rl = await rateLimit(request, { maxRequests: 30 });
  if (!rl.allowed) {
    return NextResponse.json({ success: false, message: "Too many requests" }, { status: 429, headers: rateLimitHeaders(rl) });
  }
  return null;
}

export async function GET(request: NextRequest) {
  const rlErr = await checkAddressRL(request);
  if (rlErr) return rlErr;
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const addresses = await prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    return successResponse({ addresses });
  } catch (error) {
    console.error("Addresses fetch error:", error);
    return errorResponse("Failed to fetch addresses");
  }
}

export async function POST(request: NextRequest) {
  const rlErr = await checkAddressRL(request);
  if (rlErr) return rlErr;
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = addressSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    if (validation.data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        ...validation.data,
        userId: user.id,
      },
    });

    return successResponse({ address }, "Address created", 201);
  } catch (error) {
    console.error("Address create error:", error);
    return errorResponse("Failed to create address");
  }
}
