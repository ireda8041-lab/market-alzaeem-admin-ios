import 'dart:typed_data';
import 'package:core_package/core_package.dart';

class RevenueAnalytics {
  final List<RevenueDataPoint> daily;
  final List<RevenueDataPoint> weekly;
  final List<RevenueDataPoint> monthly;
  final double totalRevenue;
  final double growthRate;

  RevenueAnalytics({
    required this.daily,
    required this.weekly,
    required this.monthly,
    required this.totalRevenue,
    required this.growthRate,
  });

  factory RevenueAnalytics.fromJson(Map<String, dynamic> json) {
    return RevenueAnalytics(
      daily: (json['daily'] as List?)?.map((e) => RevenueDataPoint.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      weekly: (json['weekly'] as List?)?.map((e) => RevenueDataPoint.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      monthly: (json['monthly'] as List?)?.map((e) => RevenueDataPoint.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      totalRevenue: (json['totalRevenue'] as num?)?.toDouble() ?? 0.0,
      growthRate: (json['growthRate'] as num?)?.toDouble() ?? 0.0,
    );
  }
}

class RevenueDataPoint {
  final String period;
  final double revenue;
  final int orders;

  RevenueDataPoint({
    required this.period,
    required this.revenue,
    required this.orders,
  });

  factory RevenueDataPoint.fromJson(Map<String, dynamic> json) {
    return RevenueDataPoint(
      period: json['period'] as String,
      revenue: (json['revenue'] as num?)?.toDouble() ?? 0.0,
      orders: (json['orders'] as num?)?.toInt() ?? 0,
    );
  }
}

class OrderAnalytics {
  final Map<String, int> byStatus;
  final Map<String, int> byPaymentMethod;
  final Map<String, int> byBranch;
  final int total;
  final int cancelled;
  final int returned;

  OrderAnalytics({
    required this.byStatus,
    required this.byPaymentMethod,
    required this.byBranch,
    required this.total,
    required this.cancelled,
    required this.returned,
  });

  factory OrderAnalytics.fromJson(Map<String, dynamic> json) {
    return OrderAnalytics(
      byStatus: Map<String, int>.from(json['byStatus'] as Map? ?? {}),
      byPaymentMethod: Map<String, int>.from(json['byPaymentMethod'] as Map? ?? {}),
      byBranch: Map<String, int>.from(json['byBranch'] as Map? ?? {}),
      total: (json['total'] as num?)?.toInt() ?? 0,
      cancelled: (json['cancelled'] as num?)?.toInt() ?? 0,
      returned: (json['returned'] as num?)?.toInt() ?? 0,
    );
  }
}

class ProductAnalytics {
  final List<TopProduct> topSelling;
  final List<TopProduct> topViewed;
  final List<LowStockProduct> lowStock;
  final int totalProducts;
  final int activeProducts;

  ProductAnalytics({
    required this.topSelling,
    required this.topViewed,
    required this.lowStock,
    required this.totalProducts,
    required this.activeProducts,
  });

  factory ProductAnalytics.fromJson(Map<String, dynamic> json) {
    return ProductAnalytics(
      topSelling: (json['topSelling'] as List?)?.map((e) => TopProduct.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      topViewed: (json['topViewed'] as List?)?.map((e) => TopProduct.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      lowStock: (json['lowStock'] as List?)?.map((e) => LowStockProduct.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      totalProducts: (json['totalProducts'] as num?)?.toInt() ?? 0,
      activeProducts: (json['activeProducts'] as num?)?.toInt() ?? 0,
    );
  }
}

class TopProduct {
  final int productId;
  final String name;
  final String? imageUrl;
  final int quantity;
  final double revenue;

  TopProduct({
    required this.productId,
    required this.name,
    this.imageUrl,
    required this.quantity,
    required this.revenue,
  });

  factory TopProduct.fromJson(Map<String, dynamic> json) {
    return TopProduct(
      productId: json['productId'] as int,
      name: json['name'] as String,
      imageUrl: json['imageUrl'] as String?,
      quantity: (json['quantity'] as num?)?.toInt() ?? 0,
      revenue: (json['revenue'] as num?)?.toDouble() ?? 0.0,
    );
  }
}

class LowStockProduct {
  final int productId;
  final String name;
  final int stock;
  final int minAlert;

  LowStockProduct({
    required this.productId,
    required this.name,
    required this.stock,
    required this.minAlert,
  });

  factory LowStockProduct.fromJson(Map<String, dynamic> json) {
    return LowStockProduct(
      productId: json['productId'] as int,
      name: json['name'] as String,
      stock: (json['stock'] as num?)?.toInt() ?? 0,
      minAlert: (json['minAlert'] as num?)?.toInt() ?? 5,
    );
  }
}

class CustomerAnalytics {
  final int totalCustomers;
  final int newThisMonth;
  final int b2bCustomers;
  final int activeCustomers;
  final List<TopCustomer> topCustomers;
  final Map<String, int> byType;

  CustomerAnalytics({
    required this.totalCustomers,
    required this.newThisMonth,
    required this.b2bCustomers,
    required this.activeCustomers,
    required this.topCustomers,
    required this.byType,
  });

  factory CustomerAnalytics.fromJson(Map<String, dynamic> json) {
    return CustomerAnalytics(
      totalCustomers: (json['totalCustomers'] as num?)?.toInt() ?? 0,
      newThisMonth: (json['newThisMonth'] as num?)?.toInt() ?? 0,
      b2bCustomers: (json['b2bCustomers'] as num?)?.toInt() ?? 0,
      activeCustomers: (json['activeCustomers'] as num?)?.toInt() ?? 0,
      topCustomers: (json['topCustomers'] as List?)?.map((e) => TopCustomer.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      byType: Map<String, int>.from(json['byType'] as Map? ?? {}),
    );
  }
}

class TopCustomer {
  final int userId;
  final String name;
  final String phone;
  final int orders;
  final double totalSpent;

  TopCustomer({
    required this.userId,
    required this.name,
    required this.phone,
    required this.orders,
    required this.totalSpent,
  });

  factory TopCustomer.fromJson(Map<String, dynamic> json) {
    return TopCustomer(
      userId: json['userId'] as int,
      name: json['name'] as String,
      phone: json['phone'] as String,
      orders: (json['orders'] as num?)?.toInt() ?? 0,
      totalSpent: (json['totalSpent'] as num?)?.toDouble() ?? 0.0,
    );
  }
}

class BranchPerformance {
  final int branchId;
  final String branchName;
  final int orders;
  final double revenue;
  final int delivered;
  final int cancelled;
  final double avgOrderValue;

  BranchPerformance({
    required this.branchId,
    required this.branchName,
    required this.orders,
    required this.revenue,
    required this.delivered,
    required this.cancelled,
    required this.avgOrderValue,
  });

  factory BranchPerformance.fromJson(Map<String, dynamic> json) {
    return BranchPerformance(
      branchId: json['branchId'] as int,
      branchName: json['branchName'] as String,
      orders: (json['orders'] as num?)?.toInt() ?? 0,
      revenue: (json['revenue'] as num?)?.toDouble() ?? 0.0,
      delivered: (json['delivered'] as num?)?.toInt() ?? 0,
      cancelled: (json['cancelled'] as num?)?.toInt() ?? 0,
      avgOrderValue: (json['avgOrderValue'] as num?)?.toDouble() ?? 0.0,
    );
  }
}

class AdminAnalyticsService {
  final ApiClient _client;

  AdminAnalyticsService(this._client);

  Future<RevenueAnalytics> getRevenueAnalytics({String period = 'month'}) async {
    final response = await _client.get('/api/admin/reports/revenue', queryParameters: {'period': period});
    if (response.data['success'] != true) {
      throw Exception('Failed to load revenue analytics');
    }
    return RevenueAnalytics.fromJson(response.data['data']);
  }

  Future<OrderAnalytics> getOrderAnalytics({DateTime? from, DateTime? to}) async {
    final params = <String, dynamic>{};
    if (from != null) params['fromDate'] = from.toIso8601String();
    if (to != null) params['toDate'] = to.toIso8601String();
    final response = await _client.get('/api/admin/reports/orders', queryParameters: params);
    if (response.data['success'] != true) {
      throw Exception('Failed to load order analytics');
    }
    return OrderAnalytics.fromJson(response.data['data']);
  }

  Future<ProductAnalytics> getProductAnalytics() async {
    final response = await _client.get('/api/admin/reports/products');
    if (response.data['success'] != true) {
      throw Exception('Failed to load product analytics');
    }
    return ProductAnalytics.fromJson(response.data['data']);
  }

  Future<CustomerAnalytics> getCustomerAnalytics() async {
    final response = await _client.get('/api/admin/reports/customers');
    if (response.data['success'] != true) {
      throw Exception('Failed to load customer analytics');
    }
    return CustomerAnalytics.fromJson(response.data['data']);
  }

  Future<List<BranchPerformance>> getBranchPerformance() async {
    final response = await _client.get('/api/admin/reports/branches');
    if (response.data['success'] != true) {
      throw Exception('Failed to load branch performance');
    }
    final list = response.data['data'] as List? ?? [];
    return list.map((e) => BranchPerformance.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<Uint8List> exportReport(String type, {DateTime? from, DateTime? to, String format = 'xlsx'}) async {
    final params = <String, dynamic>{'format': format};
    if (from != null) params['fromDate'] = from.toIso8601String();
    if (to != null) params['toDate'] = to.toIso8601String();

    final response = await _client.get('/api/admin/reports/export/$type', queryParameters: params);
    final data = response.data['data'];
    if (data is List) {
      return Uint8List.fromList(data.cast<int>());
    }
    throw Exception('Failed to export report');
  }
}