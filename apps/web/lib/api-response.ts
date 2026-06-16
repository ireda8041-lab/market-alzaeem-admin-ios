import { NextResponse } from "next/server";

interface ApiSuccessResponse<T = unknown> {
  success: true;
  message: string;
  data: T;
}

interface ApiErrorResponse {
  success: false;
  message: string;
  errorCode: string;
  errors?: unknown[];
}

export function successResponse<T>(data: T, message = "Operation completed successfully", status = 200) {
  return NextResponse.json(
    { success: true, message, data } satisfies ApiSuccessResponse<T>,
    { status }
  );
}

export function errorResponse(message: string, errorCode = "INTERNAL_ERROR", status = 400, errors?: unknown[]) {
  return NextResponse.json(
    { success: false, message, errorCode, errors } satisfies ApiErrorResponse,
    { status }
  );
}

export function unauthorizedResponse(message = "Unauthorized") {
  return errorResponse(message, "UNAUTHORIZED", 401);
}

export function forbiddenResponse(message = "Forbidden") {
  return errorResponse(message, "FORBIDDEN", 403);
}

export function notFoundResponse(message = "Not found") {
  return errorResponse(message, "NOT_FOUND", 404);
}

export function validationErrorResponse(message: string, errors?: unknown[]) {
  return errorResponse(message, "VALIDATION_ERROR", 422, errors);
}

export function cachedResponse<T>(data: T, message: string, maxAge = 60) {
  return NextResponse.json(
    { success: true, message, data } satisfies ApiSuccessResponse<T>,
    {
      status: 200,
      headers: {
        "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 2}`,
      },
    }
  );
}

export function serverErrorResponse(message = "Internal server error") {
  return errorResponse(message, "INTERNAL_ERROR", 500);
}
