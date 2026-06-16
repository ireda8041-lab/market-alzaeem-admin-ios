import 'goods_received_note.dart';

enum PurchaseOrderStatus {
  draft,
  pendingApproval,
  approved,
  sent,
  partiallyReceived,
  received,
  cancelled;

  String get displayName {
    switch (this) {
      case PurchaseOrderStatus.draft: return 'مسودة';
      case PurchaseOrderStatus.pendingApproval: return 'بانتظار الموافقة';
      case PurchaseOrderStatus.approved: return 'تمت الموافقة';
      case PurchaseOrderStatus.sent: return 'تم الإرسال';
      case PurchaseOrderStatus.partiallyReceived: return 'استلام جزئي';
      case PurchaseOrderStatus.received: return 'تم الاستلام';
      case PurchaseOrderStatus.cancelled: return 'ملغي';
    }
  }

  String toJson() {
    switch (this) {
      case PurchaseOrderStatus.draft: return 'DRAFT';
      case PurchaseOrderStatus.pendingApproval: return 'PENDING_APPROVAL';
      case PurchaseOrderStatus.approved: return 'APPROVED';
      case PurchaseOrderStatus.sent: return 'SENT';
      case PurchaseOrderStatus.partiallyReceived: return 'PARTIALLY_RECEIVED';
      case PurchaseOrderStatus.received: return 'RECEIVED';
      case PurchaseOrderStatus.cancelled: return 'CANCELLED';
    }
  }

  static PurchaseOrderStatus fromJson(String value) {
    switch (value) {
      case 'DRAFT': return PurchaseOrderStatus.draft;
      case 'PENDING_APPROVAL': return PurchaseOrderStatus.pendingApproval;
      case 'APPROVED': return PurchaseOrderStatus.approved;
      case 'SENT': return PurchaseOrderStatus.sent;
      case 'PARTIALLY_RECEIVED': return PurchaseOrderStatus.partiallyReceived;
      case 'RECEIVED': return PurchaseOrderStatus.received;
      case 'CANCELLED': return PurchaseOrderStatus.cancelled;
      default: return PurchaseOrderStatus.draft;
    }
  }
}

class PurchaseOrderItem {
  final int id;
  final int productId;
  final String? productName;
  final int quantity;
  final double unitPrice;
  final double total;
  final int receivedQuantity;

  PurchaseOrderItem({
    required this.id,
    required this.productId,
    this.productName,
    this.quantity = 1,
    this.unitPrice = 0,
    this.total = 0,
    this.receivedQuantity = 0,
  });

  factory PurchaseOrderItem.fromJson(Map<String, dynamic> json) {
    final product = json['product'] as Map<String, dynamic>?;
    return PurchaseOrderItem(
      id: json['id'] as int,
      productId: json['productId'] as int,
      productName: product?['name'] as String? ?? json['productName'] as String?,
      quantity: json['quantity'] as int? ?? 1,
      unitPrice: (json['unitPrice'] as num?)?.toDouble() ?? 0,
      total: (json['total'] as num?)?.toDouble() ?? 0,
      receivedQuantity: json['receivedQuantity'] as int? ?? 0,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'productId': productId,
    'quantity': quantity,
    'unitPrice': unitPrice,
    'total': total,
    'receivedQuantity': receivedQuantity,
  };
}

class PurchaseOrder {
  final int id;
  final String orderNumber;
  final PurchaseOrderStatus status;
  final double totalAmount;
  final String? notes;
  final String? expectedDate;
  final int vendorId;
  final String? vendorName;
  final int? branchId;
  final int? orderedById;
  final String? orderedByName;
  final int? approvedById;
  final String? approvedByName;
  final String createdAt;
  final List<PurchaseOrderItem> items;
  final List<GoodsReceivedNote>? goodsReceivedNotes;

  PurchaseOrder({
    required this.id,
    required this.orderNumber,
    this.status = PurchaseOrderStatus.draft,
    this.totalAmount = 0,
    this.notes,
    this.expectedDate,
    required this.vendorId,
    this.vendorName,
    this.branchId,
    this.orderedById,
    this.orderedByName,
    this.approvedById,
    this.approvedByName,
    required this.createdAt,
    this.items = const [],
    this.goodsReceivedNotes,
  });

  factory PurchaseOrder.fromJson(Map<String, dynamic> json) {
    final vendor = json['vendor'] as Map<String, dynamic>?;
    final orderedBy = json['orderedBy'] as Map<String, dynamic>?;
    final approvedBy = json['approvedBy'] as Map<String, dynamic>?;

    return PurchaseOrder(
      id: json['id'] as int,
      orderNumber: json['orderNumber'] as String? ?? '',
      status: PurchaseOrderStatus.fromJson(json['status'] as String? ?? 'DRAFT'),
      totalAmount: (json['totalAmount'] as num?)?.toDouble() ?? 0,
      notes: json['notes'] as String?,
      expectedDate: json['expectedDate'] as String?,
      vendorId: json['vendorId'] as int,
      vendorName: vendor?['companyName'] as String? ?? json['vendorName'] as String?,
      branchId: json['branchId'] as int?,
      orderedById: json['orderedById'] as int?,
      orderedByName: orderedBy?['name'] as String? ?? json['orderedByName'] as String?,
      approvedById: json['approvedById'] as int?,
      approvedByName: approvedBy?['name'] as String? ?? json['approvedByName'] as String?,
      createdAt: json['createdAt'] as String? ?? '',
      items: (json['items'] as List<dynamic>?)
              ?.map((e) => PurchaseOrderItem.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      goodsReceivedNotes: (json['goodsReceivedNotes'] as List<dynamic>?)
              ?.map((e) => GoodsReceivedNote.fromJson(e as Map<String, dynamic>))
              .toList(),
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'orderNumber': orderNumber,
    'status': status.toJson(),
    'totalAmount': totalAmount,
    'notes': notes,
    'expectedDate': expectedDate,
    'vendorId': vendorId,
    'branchId': branchId,
    'orderedById': orderedById,
    'approvedById': approvedById,
  };
}
