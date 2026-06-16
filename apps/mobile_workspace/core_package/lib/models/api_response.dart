class ApiResponse<T> {
  final bool success;
  final String message;
  final T? data;
  final String? errorCode;
  final List<dynamic>? errors;

  const ApiResponse({
    required this.success,
    required this.message,
    this.data,
    this.errorCode,
    this.errors,
  });

  factory ApiResponse.fromJson(
    Map<String, dynamic> json,
    T Function(dynamic)? fromJsonT,
  ) {
    return ApiResponse(
      success: json['success'] as bool,
      message: json['message'] as String,
      data: json['data'] != null && fromJsonT != null ? fromJsonT(json['data']) : null,
      errorCode: json['errorCode'] as String?,
      errors: json['errors'] as List<dynamic>?,
    );
  }

  bool get isError => !success;
}

class PaginatedResponse<T> {
  final List<T> items;
  final int page;
  final int limit;
  final int total;
  final int totalPages;

  const PaginatedResponse({
    required this.items,
    required this.page,
    required this.limit,
    required this.total,
    required this.totalPages,
  });
}
