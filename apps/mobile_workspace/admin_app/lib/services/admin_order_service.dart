import 'package:core_package/core_package.dart';

class DashboardStats {
  final int pendingOrders;
  final int activeOrders;
  final int deliveredToday;
  final double todayRevenue;
  final int totalProducts;
  final int lowStockProducts;
  final int totalUsers;
  final int newUsersToday;

  DashboardStats({
    required this.pendingOrders,
    required this.activeOrders,
    required this.deliveredToday,
    required this.todayRevenue,
    required this.totalProducts,
    required this.lowStockProducts,
    required this.totalUsers,
    required this.newUsersToday,
  });

  factory DashboardStats.fromJson(Map<String, dynamic> json) {
    return DashboardStats(
      pendingOrders: (json['pendingOrders'] as num?)?.toInt() ?? 0,
      activeOrders: (json['activeOrders'] as num?)?.toInt() ?? 0,
      deliveredToday: (json['deliveredToday'] as num?)?.toInt() ?? 0,
      todayRevenue: (json['todayRevenue'] as num?)?.toDouble() ?? 0.0,
      totalProducts: (json['totalProducts'] as num?)?.toInt() ?? 0,
      lowStockProducts: (json['lowStockProducts'] as num?)?.toInt() ?? 0,
      totalUsers: (json['totalUsers'] as num?)?.toInt() ?? 0,
      newUsersToday: (json['newUsersToday'] as num?)?.toInt() ?? 0,
    );
  }
}

class AdminOrderService {
  final ApiClient _client;

  AdminOrderService(this._client);

  Future<DashboardStats> getDashboardStats() async {
    final response = await _client.get('/api/admin/dashboard/stats');
    if (response.data['success'] != true) {
      throw Exception('Failed to load dashboard stats');
    }
    return DashboardStats.fromJson(response.data['data']);
  }

  Future<({List<Order> orders, int total, int totalPages})> getOrders({
    int page = 1,
    int limit = 20,
    String? status,
    String? paymentStatus,
    String? paymentMethod,
    String? customerType,
    int? branchId,
    String? search,
    DateTime? fromDate,
    DateTime? toDate,
  }) async {
    final params = <String, dynamic>{
      'page': page,
      'limit': limit,
      if (status != null) 'status': status,
      if (paymentStatus != null) 'paymentStatus': paymentStatus,
      if (paymentMethod != null) 'paymentMethod': paymentMethod,
      if (customerType != null) 'customerType': customerType,
      if (branchId != null) 'branchId': branchId,
      if (search != null && search.isNotEmpty) 'search': search,
      if (fromDate != null) 'fromDate': fromDate.toIso8601String(),
      if (toDate != null) 'toDate': toDate.toIso8601String(),
    };

    final response = await _client.get('/api/admin/orders', queryParameters: params);
    if (response.data['success'] != true) {
      throw Exception('Failed to load orders');
    }

    final data = response.data['data'];
    final orders = (data['orders'] as List?)?.map((e) => Order.fromJson(e as Map<String, dynamic>)).toList() ?? [];
    final pagination = data['pagination'];

    return (
      orders: orders,
      total: (pagination['total'] as int? ?? 0),
      totalPages: (pagination['totalPages'] as int? ?? 0),
    );
  }

  Future<Order> getOrder(int orderId) async {
    final response = await _client.get('/api/admin/orders/$orderId');
    if (response.data['success'] != true) {
      throw Exception('Order not found');
    }
    return Order.fromJson(response.data['data']['order']);
  }

  Future<void> updateStatus(int orderId, String status, {String? note, int? deliveryAgentId}) async {
    final response = await _client.patch('/api/admin/orders/$orderId', data: {
      'status': status,
      if (note != null) 'adminNote': note,
      if (deliveryAgentId != null) 'deliveryAgentId': deliveryAgentId,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to update order');
    }
  }

  Future<void> assignBranch(int orderId, int branchId) async {
    final response = await _client.post('/api/admin/orders/$orderId/assign-branch', data: {
      'branchId': branchId,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to assign branch');
    }
  }

  Future<void> assignDeliveryAgent(int orderId, int agentId) async {
    final response = await _client.post('/api/admin/orders/$orderId/assign-delivery', data: {
      'deliveryAgentId': agentId,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to assign delivery agent');
    }
  }

  Future<void> printInvoice(int orderId) async {
    final response = await _client.get('/api/admin/orders/$orderId/print');
    if (response.data['success'] != true) {
      throw Exception('Failed to generate invoice');
    }
  }

  Future<List<Map<String, dynamic>>> getAdminNotifications() async {
    final response = await _client.get('/api/admin/notifications');
    if (response.data['success'] != true) {
      return [];
    }
    final data = response.data['data'];
    final notifications = data['notifications'] as List? ?? [];
    return notifications.cast<Map<String, dynamic>>();
  }
}