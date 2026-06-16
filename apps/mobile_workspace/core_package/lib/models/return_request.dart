class ReturnRequest {
  final int id;
  final String returnNumber;
  final String status;
  final String reason;
  final String? customerNote;
  final String? adminNote;
  final double refundAmount;
  final String refundMethod;
  final String? refundedAt;
  final String? reviewedAt;
  final int orderId;
  final int userId;
  final String createdAt;
  final String updatedAt;

  final String? userName;
  final String? userPhone;
  final String? orderNumber;
  final double? orderTotal;
  final String? reviewerName;
  final List<ReturnItem> items;
  final List<ReturnImage> images;

  ReturnRequest({
    required this.id,
    required this.returnNumber,
    required this.status,
    required this.reason,
    this.customerNote,
    this.adminNote,
    this.refundAmount = 0,
    this.refundMethod = 'ORIGINAL_PAYMENT',
    this.refundedAt,
    this.reviewedAt,
    required this.orderId,
    required this.userId,
    required this.createdAt,
    required this.updatedAt,
    this.userName,
    this.userPhone,
    this.orderNumber,
    this.orderTotal,
    this.reviewerName,
    this.items = const [],
    this.images = const [],
  });

  factory ReturnRequest.fromJson(Map<String, dynamic> json) {
    final user = json['user'] as Map<String, dynamic>?;
    final order = json['order'] as Map<String, dynamic>?;
    final reviewer = json['reviewedBy'] as Map<String, dynamic>?;

    return ReturnRequest(
      id: json['id'] as int,
      returnNumber: json['returnNumber'] as String? ?? '',
      status: json['status'] as String? ?? 'PENDING',
      reason: json['reason'] as String? ?? '',
      customerNote: json['customerNote'] as String?,
      adminNote: json['adminNote'] as String?,
      refundAmount: (json['refundAmount'] as num?)?.toDouble() ?? 0,
      refundMethod: json['refundMethod'] as String? ?? 'ORIGINAL_PAYMENT',
      refundedAt: json['refundedAt'] as String?,
      reviewedAt: json['reviewedAt'] as String?,
      orderId: json['orderId'] as int,
      userId: json['userId'] as int,
      createdAt: json['createdAt'] as String? ?? '',
      updatedAt: json['updatedAt'] as String? ?? '',
      userName: user?['name'] as String?,
      userPhone: user?['phone'] as String?,
      orderNumber: order?['orderNumber'] as String?,
      orderTotal: (order?['totalAmount'] as num?)?.toDouble(),
      reviewerName: reviewer?['name'] as String?,
      items: (json['items'] as List<dynamic>?)
              ?.map((e) => ReturnItem.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      images: (json['images'] as List<dynamic>?)
              ?.map((e) => ReturnImage.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'returnNumber': returnNumber,
    'status': status,
    'reason': reason,
    'customerNote': customerNote,
    'adminNote': adminNote,
    'refundAmount': refundAmount,
    'refundMethod': refundMethod,
  };
}

class ReturnItem {
  final int id;
  final int quantity;
  final double price;
  final String? reason;
  final int productId;
  final String? productName;
  final String? productImage;

  ReturnItem({
    required this.id,
    this.quantity = 1,
    this.price = 0,
    this.reason,
    required this.productId,
    this.productName,
    this.productImage,
  });

  factory ReturnItem.fromJson(Map<String, dynamic> json) {
    final product = json['product'] as Map<String, dynamic>?;
    return ReturnItem(
      id: json['id'] as int,
      quantity: json['quantity'] as int? ?? 1,
      price: (json['price'] as num?)?.toDouble() ?? 0,
      reason: json['reason'] as String?,
      productId: json['productId'] as int,
      productName: product?['name'] as String?,
      productImage: product?['imageUrl'] as String?,
    );
  }
}

class ReturnImage {
  final int id;
  final String url;

  ReturnImage({required this.id, required this.url});

  factory ReturnImage.fromJson(Map<String, dynamic> json) =>
      ReturnImage(id: json['id'] as int, url: json['url'] as String? ?? '');
}
