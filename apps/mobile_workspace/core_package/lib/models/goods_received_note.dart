class GRNItem {
  final int id;
  final int productId;
  final String? productName;
  final int quantityReceived;
  final String condition;

  GRNItem({
    required this.id,
    required this.productId,
    this.productName,
    this.quantityReceived = 1,
    this.condition = 'GOOD',
  });

  factory GRNItem.fromJson(Map<String, dynamic> json) {
    final product = json['product'] as Map<String, dynamic>?;
    return GRNItem(
      id: json['id'] as int,
      productId: json['productId'] as int,
      productName: product?['name'] as String? ?? json['productName'] as String?,
      quantityReceived: json['quantityReceived'] as int? ?? 1,
      condition: json['condition'] as String? ?? 'GOOD',
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'productId': productId,
    'quantityReceived': quantityReceived,
    'condition': condition,
  };
}

class GoodsReceivedNote {
  final int id;
  final String grnNumber;
  final String? notes;
  final String receivedAt;
  final int purchaseOrderId;
  final String? purchaseOrderNumber;
  final int? receivedById;
  final String? receivedByName;
  final List<GRNItem> items;

  GoodsReceivedNote({
    required this.id,
    required this.grnNumber,
    this.notes,
    required this.receivedAt,
    required this.purchaseOrderId,
    this.purchaseOrderNumber,
    this.receivedById,
    this.receivedByName,
    this.items = const [],
  });

  factory GoodsReceivedNote.fromJson(Map<String, dynamic> json) {
    final purchaseOrder = json['purchaseOrder'] as Map<String, dynamic>?;
    final receivedBy = json['receivedBy'] as Map<String, dynamic>?;

    return GoodsReceivedNote(
      id: json['id'] as int,
      grnNumber: json['grnNumber'] as String? ?? '',
      notes: json['notes'] as String?,
      receivedAt: json['createdAt'] as String? ?? json['receivedAt'] as String? ?? '',
      purchaseOrderId: json['purchaseOrderId'] as int,
      purchaseOrderNumber: purchaseOrder?['orderNumber'] as String? ?? json['purchaseOrderNumber'] as String?,
      receivedById: json['receivedById'] as int?,
      receivedByName: receivedBy?['name'] as String? ?? json['receivedByName'] as String?,
      items: (json['items'] as List<dynamic>?)
              ?.map((e) => GRNItem.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'grnNumber': grnNumber,
    'notes': notes,
    'receivedAt': receivedAt,
    'purchaseOrderId': purchaseOrderId,
    'receivedById': receivedById,
  };
}
