import 'package:core_package/core_package.dart';

class InventoryItem {
  final int id;
  final int productId;
  final String productName;
  final String? productImage;
  final String? sku;
  final int branchId;
  final String branchName;
  final int stock;
  final int reserved;
  final int available;
  final int minStockAlert;
  final double price;
  final bool isActive;

  InventoryItem({
    required this.id,
    required this.productId,
    required this.productName,
    this.productImage,
    this.sku,
    required this.branchId,
    required this.branchName,
    required this.stock,
    required this.reserved,
    required this.available,
    required this.minStockAlert,
    required this.price,
    required this.isActive,
  });

  factory InventoryItem.fromJson(Map<String, dynamic> json) {
    return InventoryItem(
      id: json['id'] as int,
      productId: json['productId'] as int,
      productName: json['product'] is Map ? json['product']['name'] as String? ?? '' : '',
      productImage: json['product'] is Map ? json['product']['imageUrl'] as String? : null,
      sku: json['product'] is Map ? json['product']['sku'] as String? : null,
      branchId: json['branchId'] as int,
      branchName: json['branch'] is Map ? json['branch']['name'] as String? ?? '' : '',
      stock: json['stock'] as int,
      reserved: json['reserved'] as int? ?? 0,
      available: json['available'] as int? ?? 0,
      minStockAlert: json['minStockAlert'] as int? ?? 5,
      price: (json['price'] as num?)?.toDouble() ?? 0,
      isActive: json['isActive'] as bool? ?? true,
    );
  }

  bool get isLowStock => available <= minStockAlert;
  bool get isOutOfStock => available <= 0;
}

class StockTransfer {
  final int id;
  final int productId;
  final String productName;
  final int fromBranchId;
  final String fromBranchName;
  final int toBranchId;
  final String toBranchName;
  final int quantity;
  final String status;
  final String? notes;
  final DateTime createdAt;
  final DateTime? completedAt;

  StockTransfer({
    required this.id,
    required this.productId,
    required this.productName,
    required this.fromBranchId,
    required this.fromBranchName,
    required this.toBranchId,
    required this.toBranchName,
    required this.quantity,
    required this.status,
    this.notes,
    required this.createdAt,
    this.completedAt,
  });

  factory StockTransfer.fromJson(Map<String, dynamic> json) {
    return StockTransfer(
      id: json['id'] as int,
      productId: json['productId'] as int,
      productName: json['product'] is Map ? json['product']['name'] as String? ?? '' : '',
      fromBranchId: json['fromBranchId'] as int,
      fromBranchName: json['fromBranch'] is Map ? json['fromBranch']['name'] as String? ?? '' : '',
      toBranchId: json['toBranchId'] as int,
      toBranchName: json['toBranch'] is Map ? json['toBranch']['name'] as String? ?? '' : '',
      quantity: json['quantity'] as int,
      status: json['status'] as String,
      notes: json['notes'] as String?,
      createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ?? DateTime.now(),
      completedAt: json['completedAt'] != null ? DateTime.tryParse(json['completedAt'] as String) : null,
    );
  }
}

class Branch {
  final int id;
  final String name;
  final String phone;
  final String city;
  final String address;
  final int userCount;
  final int orderCount;
  final int inventoryCount;
  final bool isActive;

  Branch({
    required this.id,
    required this.name,
    required this.phone,
    required this.city,
    required this.address,
    this.userCount = 0,
    this.orderCount = 0,
    this.inventoryCount = 0,
    this.isActive = true,
  });

  factory Branch.fromJson(Map<String, dynamic> json) {
    return Branch(
      id: json['id'] as int,
      name: json['name'] as String,
      phone: json['phone'] as String,
      city: json['city'] as String,
      address: json['address'] as String,
      userCount: (json['_count'] as Map<String, dynamic>?)?['users'] as int? ?? 0,
      orderCount: (json['_count'] as Map<String, dynamic>?)?['orders'] as int? ?? 0,
      inventoryCount: (json['_count'] as Map<String, dynamic>?)?['inventory'] as int? ?? 0,
      isActive: json['isActive'] as bool? ?? true,
    );
  }
}

class AdminInventoryService {
  final ApiClient _client;

  AdminInventoryService(this._client);

  Future<({List<InventoryItem> items, int total, int totalPages})> getInventory({
    int page = 1,
    int limit = 20,
    int? branchId,
    String? search,
    bool? lowStockOnly,
    String? status,
  }) async {
    final params = <String, dynamic>{
      'page': page,
      'limit': limit,
      if (branchId != null) 'branchId': branchId,
      if (search != null) 'search': search,
      if (lowStockOnly != null && lowStockOnly) 'lowStock': 'true',
      if (status != null) 'status': status,
    };

    final response = await _client.get('/api/admin/inventory', queryParameters: params);
    if (response.data['success'] != true) {
      throw Exception('Failed to load inventory');
    }

    final data = response.data['data'];
    final items = (data['inventory'] as List?)?.map((e) => InventoryItem.fromJson(e as Map<String, dynamic>)).toList() ?? [];
    final pagination = data['pagination'];

    return (
      items: items,
      total: (pagination['total'] as int? ?? 0),
      totalPages: (pagination['totalPages'] as int? ?? 0),
    );
  }

  Future<({List<Branch> branches, int total})> getBranches() async {
    final response = await _client.get('/api/admin/branches', queryParameters: {'limit': 100});
    if (response.data['success'] != true) {
      throw Exception('Failed to load branches');
    }

    final data = response.data['data'];
    final branches = (data['branches'] as List?)?.map((e) => Branch.fromJson(e as Map<String, dynamic>)).toList() ?? [];

    return (branches: branches, total: branches.length);
  }

  Future<void> adjustStock({
    required int inventoryId,
    required int quantity,
    required String type,
    String? notes,
  }) async {
    final response = await _client.post('/api/admin/inventory/adjust', data: {
      'inventoryId': inventoryId,
      'quantity': quantity,
      'type': type, // 'add', 'remove', 'set'
      if (notes != null) 'notes': notes,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to adjust stock');
    }
  }

  Future<void> transferStock({
    required int productId,
    required int fromBranchId,
    required int toBranchId,
    required int quantity,
    String? notes,
  }) async {
    final response = await _client.post('/api/admin/inventory/transfer', data: {
      'productId': productId,
      'fromBranchId': fromBranchId,
      'toBranchId': toBranchId,
      'quantity': quantity,
      if (notes != null) 'notes': notes,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to transfer stock');
    }
  }

  Future<({List<StockTransfer> transfers, int total})> getTransfers({
    int page = 1,
    int limit = 20,
    String? status,
  }) async {
    final params = <String, dynamic>{
      'page': page,
      'limit': limit,
      if (status != null) 'status': status,
    };

    final response = await _client.get('/api/admin/inventory/transfers', queryParameters: params);
    if (response.data['success'] != true) {
      throw Exception('Failed to load transfers');
    }

    final data = response.data['data'];
    final transfers = (data['transfers'] as List?)?.map((e) => StockTransfer.fromJson(e as Map<String, dynamic>)).toList() ?? [];
    final pagination = data['pagination'];

    return (
      transfers: transfers,
      total: (pagination['total'] as int? ?? 0),
    );
  }

  Future<void> approveTransfer(int transferId) async {
    final response = await _client.patch('/api/admin/inventory/transfers/$transferId/approve');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to approve transfer');
    }
  }

  Future<void> rejectTransfer(int transferId, String reason) async {
    final response = await _client.patch('/api/admin/inventory/transfers/$transferId/reject', data: {
      'reason': reason,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to reject transfer');
    }
  }
}