import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, unauthorizedResponse, errorResponse, validationErrorResponse } from "@/lib/api-response";
import { fcmTokenSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = fcmTokenSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const { token, deviceId, platform, appType } = validation.data;

    await prisma.fcmToken.upsert({
      where: { token },
      update: { deviceId, platform, appType, userId: user.id },
      create: { token, deviceId, platform, appType, userId: user.id },
    });

    return successResponse(null, "FCM token saved");
  } catch (error) {
    console.error("FCM token error:", error);
    return errorResponse("Failed to save FCM token");
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { token } = await request.json();
    if (token) {
      await prisma.fcmToken.deleteMany({ where: { token, userId: user.id } });
    } else {
      await prisma.fcmToken.deleteMany({ where: { userId: user.id } });
    }
    return successResponse(null, "FCM token removed");
  } catch (error) {
    console.error("FCM token delete error:", error);
    return errorResponse("Failed to remove FCM token");
  }
}
