import { NextRequest } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { getAvailablePaymentMethods } from "@/lib/services/payment-service";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);

  try {
    const result = await getAvailablePaymentMethods(user?.id);
    return successResponse(result, "تم تحميل طرق الدفع");
  } catch (error) {
    console.error("Payment methods error:", error);
    return errorResponse("فشل تحميل طرق الدفع");
  }
}
