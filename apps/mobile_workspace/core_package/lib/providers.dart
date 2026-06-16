import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'config/app_config.dart';
import 'network/api_client.dart';
import 'realtime/realtime_client.dart';
import 'services/auth_service.dart';
import 'services/cart_service.dart';
import 'services/order_service.dart';
import 'services/product_service.dart';
import 'services/address_service.dart';
import 'services/b2b_service.dart';
import 'services/profile_service.dart';
import 'services/notification_service.dart';
import 'services/wallet_service.dart';
import 'services/wishlist_service.dart';
import 'services/category_service.dart';
import 'services/banner_service.dart';
import 'models/category.dart';
import 'models/banner.dart' as banner_model;
import 'models/user.dart' as user_model;
import 'models/order.dart';
import 'models/analytics.dart';
import 'models/wallet.dart';
import 'models/address.dart';
import 'models/product.dart';
import 'storage/auth_storage.dart';
import 'offline/offline_sync_engine.dart';

final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(baseUrl: AppConfig.apiBaseUrl);
});

final authServiceProvider = Provider<AuthService>((ref) {
  return AuthService(ref.watch(apiClientProvider));
});

final productServiceProvider = Provider<ProductService>((ref) {
  return ProductService(ref.watch(apiClientProvider));
});

final cartServiceProvider = Provider<CartService>((ref) {
  return CartService(ref.watch(apiClientProvider));
});

final orderServiceProvider = Provider<OrderService>((ref) {
  return OrderService(ref.watch(apiClientProvider));
});

final addressServiceProvider = Provider<AddressService>((ref) {
  return AddressService(ref.watch(apiClientProvider));
});

final b2bServiceProvider = Provider<B2BService>((ref) {
  return B2BService(ref.watch(apiClientProvider));
});

final profileServiceProvider = Provider<ProfileService>((ref) {
  return ProfileService(ref.watch(apiClientProvider));
});

final notificationServiceProvider = Provider<NotificationService>((ref) {
  return NotificationService(ref.watch(apiClientProvider));
});

final walletServiceProvider = Provider<WalletService>((ref) {
  return WalletService(ref.watch(apiClientProvider));
});

final categoryServiceProvider = Provider<CategoryService>((ref) {
  return CategoryService(ref.watch(apiClientProvider));
});

final bannerServiceProvider = Provider<BannerService>((ref) {
  return BannerService(ref.watch(apiClientProvider));
});

final wishlistServiceProvider = Provider<WishlistService>((ref) {
  return WishlistService(ref.watch(apiClientProvider));
});

final categoriesProvider = FutureProvider.autoDispose<List<Category>>((ref) {
  return ref.watch(categoryServiceProvider).getCategories();
});

final bannersProvider = FutureProvider.autoDispose<List<banner_model.Banner>>((ref) {
  return ref.watch(bannerServiceProvider).getActiveBanners();
});

final userProfileProvider = FutureProvider.autoDispose<user_model.User?>((ref) async {
  final token = await AuthStorage.getToken();
  if (token == null) return null;
  return ref.watch(profileServiceProvider).getProfile();
});

final myOrdersProvider = FutureProvider.autoDispose<({List<Order> orders, int total, int totalPages})>((ref) async {
  return ref.watch(orderServiceProvider).getMyOrders(page: 1, limit: 20);
});

final selectedTabProvider = StateProvider<int>((ref) => 0);

final cartRefreshProvider = StateProvider<int>((ref) => 0);

final isLoggedInProvider = FutureProvider<bool>((ref) async {
  return AuthStorage.isLoggedIn();
});

final localeProvider = StateProvider<AppLocale>((ref) => AppLocale.arabic);

// Realtime providers
final realtimeClientProvider = Provider<RealtimeClient>((ref) {
  final client = RealtimeClient();
  ref.onDispose(() => client.dispose());
  return client;
});

final realtimeConnectionStateProvider = StreamProvider<RealtimeConnectionState>((ref) {
  return ref.watch(realtimeClientProvider).connectionState;
});

final realtimeMessagesProvider = StreamProvider<RealtimeMessage>((ref) {
  return ref.watch(realtimeClientProvider).messages;
});

// Offline sync
final offlineSyncEngineProvider = Provider<OfflineSyncEngine>((ref) {
  final engine = OfflineSyncEngine();
  ref.onDispose(() => engine.dispose());
  return engine;
});

final syncStatusProvider = StreamProvider<String>((ref) {
  return ref.watch(offlineSyncEngineProvider).syncStatus;
});

// Order polling provider (fallback when realtime not available)
final orderPollingProvider = FutureProvider.autoDispose<({List<Order> orders, int total, int totalPages})>((ref) async {
  return ref.watch(orderServiceProvider).getMyOrders(page: 1, limit: 20);
});

// Wallet providers
final walletProvider = FutureProvider.autoDispose<Wallet>((ref) async {
  return ref.watch(walletServiceProvider).getWallet();
});

final walletTransactionsProvider = FutureProvider.autoDispose<List<WalletTransaction>>((ref) async {
  return ref.watch(walletServiceProvider).getTransactions();
});

// Address providers
final addressesProvider = FutureProvider.autoDispose<List<Address>>((ref) async {
  return ref.watch(addressServiceProvider).getAddresses();
});

// Wishlist providers
final wishlistProvider = FutureProvider.autoDispose<List<Product>>((ref) async {
  return ref.watch(wishlistServiceProvider).getWishlist();
});

// Notification providers
final notificationsProvider = FutureProvider.autoDispose<({List<AppNotification> notifications, int totalPages, int unreadCount})>((ref) async {
  return ref.watch(notificationServiceProvider).getNotifications();
});

final unreadNotificationsCountProvider = FutureProvider.autoDispose<int>((ref) async {
  final result = await ref.watch(notificationServiceProvider).getNotifications(unreadOnly: true);
  return result.unreadCount;
});

// Deep link handler
final deepLinkProvider = StateProvider<String?>((ref) => null);

// Analytics tracking
final analyticsEventsProvider = StateProvider<List<AnalyticsEvent>>((ref) => []);
