import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { b2bApplicationSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const profile = await prisma.b2BProfile.findUnique({ where: { userId: user.id } });
    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      select: { isApprovedB2B: true, customerType: true },
    });

    return successResponse({ profile, ...userData });
  } catch (error) {
    console.error("B2B profile fetch error:", error);
    return errorResponse("Failed to fetch B2B profile");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = b2bApplicationSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { customerType: "B2B" },
    });

    const profile = await prisma.b2BProfile.upsert({
      where: { userId: user.id },
      update: {
        companyName: validation.data.companyName,
        commercialRegister: validation.data.commercialRegister,
        taxNumber: validation.data.taxNumber,
        businessType: validation.data.businessType,
      },
      create: {
        userId: user.id,
        companyName: validation.data.companyName,
        commercialRegister: validation.data.commercialRegister,
        taxNumber: validation.data.taxNumber,
        businessType: validation.data.businessType,
      },
    });

    return successResponse({ profile }, "B2B application submitted", 201);
  } catch (error) {
    console.error("B2B application error:", error);
    return errorResponse("Failed to submit B2B application");
  }
}
