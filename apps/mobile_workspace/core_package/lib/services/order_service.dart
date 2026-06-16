import '../models/order.dart';
import '../network/api_client.dart';

class OrderService {
  final ApiClient _client;

  OrderService(this._client);

  Future<Order> createOrder({
    required int addressId,
    required String paymentMethod,
    String? customerNote,
    String? couponCode,
    int? branchId,
    bool requestInvoice = false,
  }) async {
    final response = await _client.post('/api/orders', data: {
      'addressId': addressId,
      'paymentMethod': paymentMethod,
      'customerNote': customerNote,
      'couponCode': couponCode,
      'branchId': branchId,
      'requestInvoice': requestInvoice,
    });

    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to create order');
    }

    final orderData = response.data['data']['order'];
    if (orderData == null) throw Exception('Order data missing');
    return Order.fromJson(orderData as Map<String, dynamic>);
  }

  Future<({List<Order> orders, int total, int totalPages})> getMyOrders({
    int page = 1,
    int limit = 10,
    List<String>? statuses,
  }) async {
    final queryParams = <String, dynamic>{
      'page': page,
      'limit': limit,
      if (statuses != null && statuses.isNotEmpty) 'status': statuses.join(','),
    };

    final response = await _client.get('/api/orders/my', queryParameters: queryParams);
    if (response.data['success'] != true) {
      throw Exception('Failed to load orders');
    }

    final data = response.data['data'];
    final orders = (data['orders'] as List?)?.map((e) => Order.fromJson(e as Map<String, dynamic>)).toList() ?? [];

    final pagination = data['pagination'];
    return (
      orders: orders,
      total: (pagination is Map) ? (pagination['total'] as int? ?? 0) : 0,
      totalPages: (pagination is Map) ? (pagination['totalPages'] as int? ?? 0) : 0,
    );
  }

  Future<Order> getOrder(int orderId) async {
    final response = await _client.get('/api/orders/$orderId');
    if (response.data['success'] != true) {
      throw Exception('Order not found');
    }
    final orderData = response.data['data']['order'];
    if (orderData == null) throw Exception('Order not found');
    return Order.fromJson(orderData as Map<String, dynamic>);
  }

  Future<void> reorder(int sourceOrderId) async {
    final response = await _client.post('/api/orders/reorder', data: {'sourceOrderId': sourceOrderId});
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to reorder');
    }
  }

  Future<void> cancelOrder(int orderId) async {
    final response = await _client.patch('/api/orders/$orderId', data: {
      'status': 'CANCELLED',
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to cancel order');
    }
  }
}
