import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'services/admin_order_service.dart';
import 'services/admin_product_service.dart';
import 'services/admin_inventory_service.dart';
import 'services/admin_delivery_service.dart';
import 'services/admin_analytics_service.dart';
import 'services/admin_notification_service.dart';
import 'services/admin_review_service.dart';
import 'services/admin_banner_service.dart';
import 'services/admin_staff_service.dart';
import 'services/system_settings_service.dart';
import 'services/admin_delivery_zones_service.dart';
import 'services/admin_tickets_service.dart';

final adminOrderServiceProvider = Provider<AdminOrderService>((ref) {
  return AdminOrderService(ref.watch(apiClientProvider));
});

final adminProductServiceProvider = Provider<AdminProductService>((ref) {
  return AdminProductService(ref.watch(apiClientProvider));
});

final adminInventoryServiceProvider = Provider<AdminInventoryService>((ref) {
  return AdminInventoryService(ref.watch(apiClientProvider));
});

final adminDeliveryServiceProvider = Provider<AdminDeliveryService>((ref) {
  return AdminDeliveryService(ref.watch(apiClientProvider));
});

final adminAnalyticsServiceProvider = Provider<AdminAnalyticsService>((ref) {
  return AdminAnalyticsService(ref.watch(apiClientProvider));
});

final selectedBranchIdProvider = StateProvider<int?>((ref) => null);

final notificationSoundEnabledProvider = StateProvider<bool>((ref) => true);

final newOrdersCountProvider = StateProvider<int>((ref) => 0);

final adminRealtimeClientProvider = Provider<RealtimeClient>((ref) {
  final client = ref.watch(realtimeClientProvider);
  return client;
});

final adminDashboardStatsProvider = FutureProvider<DashboardStats?>((ref) async {
  final service = ref.watch(adminOrderServiceProvider);
  try {
    return await service.getDashboardStats();
  } catch (_) {
    return null;
  }
});

final adminNewOrdersProvider = FutureProvider<List<Order>>((ref) async {
  final service = ref.watch(adminOrderServiceProvider);
  try {
    final result = await service.getOrders(status: 'PENDING');
    return result.orders;
  } catch (_) {
    return [];
  }
});

final adminOrderDetailProvider = FutureProvider.family<Order?, int>((ref, orderId) async {
  final service = ref.watch(adminOrderServiceProvider);
  try {
    return await service.getOrder(orderId);
  } catch (_) {
    return null;
  }
});

final adminInventoryProvider = FutureProvider<List<InventoryItem>>((ref) async {
  final service = ref.watch(adminInventoryServiceProvider);
  final branchId = ref.watch(selectedBranchIdProvider);
  try {
    final result = await service.getInventory(branchId: branchId);
    return result.items;
  } catch (_) {
    return [];
  }
});

final adminDeliveryAgentsProvider = FutureProvider<List<DeliveryAgent>>((ref) async {
  final service = ref.watch(adminDeliveryServiceProvider);
  try {
    final result = await service.getAgents();
    return result.agents;
  } catch (_) {
    return [];
  }
});

final adminNotificationServiceProvider = Provider<AdminNotificationService>((ref) {
  return AdminNotificationService(ref.watch(apiClientProvider));
});

final adminReviewServiceProvider = Provider<AdminReviewService>((ref) {
  return AdminReviewService(ref.watch(apiClientProvider));
});

final adminBannerServiceProvider = Provider<AdminBannerService>((ref) {
  return AdminBannerService(ref.watch(apiClientProvider));
});

final adminStaffServiceProvider = Provider<AdminStaffService>((ref) {
  return AdminStaffService(ref.watch(apiClientProvider));
});

final systemSettingsServiceProvider = Provider<SystemSettingsService>((ref) {
  return SystemSettingsService(ref.watch(apiClientProvider));
});

final adminDeliveryZonesServiceProvider = Provider<AdminDeliveryZonesService>((ref) {
  return AdminDeliveryZonesService(ref.watch(apiClientProvider));
});

final adminTicketsServiceProvider = Provider<AdminTicketsService>((ref) {
  return AdminTicketsService(ref.watch(apiClientProvider));
});

final adminNotificationsProvider = FutureProvider<List<AppNotification>>((ref) async {
  final service = ref.watch(adminOrderServiceProvider);
  try {
    final raw = await service.getAdminNotifications();
    return raw.map((e) => AppNotification.fromJson(e)).toList();
  } catch (_) {
    return [];
  }
});


