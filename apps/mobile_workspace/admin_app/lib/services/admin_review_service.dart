import 'package:core_package/core_package.dart';

class AdminReview {
  final int id;
  final int userId;
  final String userName;
  final String? userImageUrl;
  final int productId;
  final String productName;
  final String? productImageUrl;
  final double rating;
  final String comment;
  final List<String> images;
  final String? status;
  final String? rejectionReason;
  final DateTime createdAt;
  final DateTime updatedAt;

  AdminReview({
    required this.id,
    required this.userId,
    required this.userName,
    this.userImageUrl,
    required this.productId,
    required this.productName,
    this.productImageUrl,
    required this.rating,
    required this.comment,
    this.images = const [],
    this.status,
    this.rejectionReason,
    required this.createdAt,
    required this.updatedAt,
  });

  factory AdminReview.fromJson(Map<String, dynamic> json) {
    return AdminReview(
      id: json['id'] as int,
      userId: (json['userId'] as num?)?.toInt() ?? 0,
      userName: (json['userName'] as String?) ??
          (json['user'] is Map ? json['user']['name'] as String? : null) ??
          'مستخدم',
      userImageUrl: json['userImageUrl'] as String?,
      productId: (json['productId'] as num?)?.toInt() ?? 0,
      productName: (json['productName'] as String?) ??
          (json['product'] is Map ? json['product']['name'] as String? : null) ??
          'منتج',
      productImageUrl: json['productImageUrl'] as String?,
      rating: (json['rating'] as num).toDouble(),
      comment: json['comment'] as String? ?? json['review'] as String? ?? '',
      images: (json['images'] as List?)?.map((e) => e is String ? e : e['url'] as String).toList() ?? [],
      status: json['status'] as String? ?? 'PENDING',
      rejectionReason: json['rejectionReason'] as String?,
      createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ?? DateTime.now(),
      updatedAt: DateTime.tryParse(json['updatedAt'] as String? ?? '') ?? DateTime.now(),
    );
  }

  bool get isApproved => status == 'APPROVED';
  bool get isPending => status == 'PENDING';
  bool get isRejected => status == 'REJECTED';
}

class ReviewStats {
  final int total;
  final int approved;
  final int pending;
  final int rejected;

  ReviewStats({
    required this.total,
    required this.approved,
    required this.pending,
    required this.rejected,
  });

  factory ReviewStats.fromJson(Map<String, dynamic> json) {
    return ReviewStats(
      total: (json['total'] as num?)?.toInt() ?? 0,
      approved: (json['approved'] as num?)?.toInt() ?? 0,
      pending: (json['pending'] as num?)?.toInt() ?? 0,
      rejected: (json['rejected'] as num?)?.toInt() ?? 0,
    );
  }
}

class AdminReviewService {
  final ApiClient _client;

  AdminReviewService(this._client);

  Future<({List<AdminReview> reviews, int total, int totalPages})> getReviews({
    bool? approved,
    String? search,
    int page = 1,
    int limit = 20,
    double? minRating,
    double? maxRating,
    String? status,
  }) async {
    final params = <String, dynamic>{
      'page': page,
      'limit': limit,
      if (approved != null) 'approved': approved,
      if (search != null && search.isNotEmpty) 'search': search,
      if (minRating != null) 'minRating': minRating,
      if (maxRating != null) 'maxRating': maxRating,
      if (status != null) 'status': status,
    };

    final response = await _client.get('/api/admin/reviews', queryParameters: params);
    if (response.data['success'] != true) {
      throw Exception('فشل تحميل المراجعات');
    }

    final data = response.data['data'];
    final reviews = (data['reviews'] as List?)?.map((e) => AdminReview.fromJson(e as Map<String, dynamic>)).toList() ?? [];
    final pagination = data['pagination'];

    return (
      reviews: reviews,
      total: (pagination['total'] as int? ?? 0),
      totalPages: (pagination['totalPages'] as int? ?? 0),
    );
  }

  Future<void> approveReview(int id) async {
    final response = await _client.patch('/api/admin/reviews/$id/approve');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل قبول المراجعة');
    }
  }

  Future<void> rejectReview(int id, {String? reason}) async {
    final response = await _client.patch('/api/admin/reviews/$id/reject', data: {
      if (reason != null && reason.isNotEmpty) 'reason': reason,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل رفض المراجعة');
    }
  }

  Future<void> deleteReview(int id) async {
    final response = await _client.delete('/api/admin/reviews/$id');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل حذف المراجعة');
    }
  }

  Future<ReviewStats> getReviewStats() async {
    final response = await _client.get('/api/admin/reviews/stats');
    if (response.data['success'] != true) {
      throw Exception('فشل تحميل إحصائيات المراجعات');
    }
    return ReviewStats.fromJson(response.data['data']);
  }
}
