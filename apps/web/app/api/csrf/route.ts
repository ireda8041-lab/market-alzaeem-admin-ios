import { csrfResponse } from "@/lib/csrf";
import { successResponse } from "@/lib/api-response";

export async function GET() {
  return successResponse(csrfResponse());
}