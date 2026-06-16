import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { updateProfileSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true, name: true, phone: true, email: true,
        role: true, customerType: true, isApprovedB2B: true,
        branchId: true, createdAt: true,
        b2bProfile: true,
        _count: { select: { orders: true, addresses: true } },
      },
    });

    return successResponse({ profile });
  } catch (error) {
    console.error("Profile fetch error:", error);
    return errorResponse("Failed to fetch profile");
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = updateProfileSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: validation.data,
      select: {
        id: true, name: true, phone: true, email: true,
        role: true, customerType: true, isApprovedB2B: true,
      },
    });

    return successResponse({ profile: updated }, "Profile updated");
  } catch (error) {
    console.error("Profile update error:", error);
    return errorResponse("Failed to update profile");
  }
}
