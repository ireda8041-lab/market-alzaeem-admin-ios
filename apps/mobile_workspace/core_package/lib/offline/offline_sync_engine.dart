import 'dart:async';
import 'package:flutter/foundation.dart' hide Category;
import 'package:dio/dio.dart';
import 'package:hive/hive.dart';
import '../config/app_config.dart';
import '../models/user.dart';
import '../models/cart.dart';
import '../models/product.dart';
import '../models/category.dart';
import '../models/banner.dart';
import '../models/order.dart';
import '../models/address.dart';
import '../models/wallet.dart';
import '../services/notification_service.dart';
import '../storage/auth_storage.dart';
import 'hive_boxes.dart';
import 'pending_sync.dart';

class SyncStatus {
  final String status;
  final DateTime timestamp;
  final String? error;

  static final syncing = SyncStatus._('syncing');
  static final synced = SyncStatus._('synced');
  static final failed = SyncStatus._('failed');
  static final pending = SyncStatus._('pending');

  SyncStatus._(this.status, {this.error}) : timestamp = DateTime.now();

  factory SyncStatus.error(String error) {
    return SyncStatus._('failed', error: error);
  }
}

class SyncConflict {
  final PendingSync operation;
  final String error;

  SyncConflict({required this.operation, required this.error});
}

class OfflineSyncEngine {
  static final OfflineSyncEngine _instance = OfflineSyncEngine._internal();
  factory OfflineSyncEngine() => _instance;
  OfflineSyncEngine._internal();

  Timer? _syncTimer;
  bool _isSyncing = false;
  final StreamController<String> _statusController = StreamController<String>.broadcast();
  final StreamController<SyncConflict> _conflictController = StreamController<SyncConflict>.broadcast();
  Dio? _dio;

  Stream<String> get syncStatus => _statusController.stream;
  Stream<SyncConflict> get conflicts => _conflictController.stream;

  Future<void> initialize() async {
    await HiveBoxes.init();
    _dio = Dio(BaseOptions(
      baseUrl: AppConfig.apiBaseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
      sendTimeout: const Duration(seconds: 10),
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      validateStatus: (status) => status != null && status < 500,
    ));
    _startPeriodicSync();
  }

  Dio _getDio() {
    if (_dio == null) {
      _dio = Dio(BaseOptions(
        baseUrl: AppConfig.apiBaseUrl,
        connectTimeout: const Duration(seconds: 10),
        receiveTimeout: const Duration(seconds: 10),
        sendTimeout: const Duration(seconds: 10),
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        validateStatus: (status) => status != null && status < 500,
      ));
    }
    return _dio!;
  }

  Future<void> _attachToken(RequestOptions options) async {
    final token = await AuthStorage.getAccessToken();
    if (token != null && token.isNotEmpty) {
      options.headers['Authorization'] = 'Bearer ' + token;
    }
  }

  void _startPeriodicSync() {
    _syncTimer?.cancel();
    _syncTimer = Timer.periodic(const Duration(minutes: 5), (_) => syncAll());
  }

  Future<void> syncAll() async {
    if (_isSyncing) return;
    _isSyncing = true;
    _statusController.add('syncing');

    try {
      await _syncPendingOperations();
      await _pullServerData();
      _statusController.add('synced');
    } catch (e) {
      debugPrint('OfflineSyncEngine: Sync failed: ' + e.toString());
      _statusController.add('failed');
    } finally {
      _isSyncing = false;
    }
  }

  Future<void> _syncPendingOperations() async {
    final box = Hive.box(HiveBoxes.pendingSync);
    final operations = box.values.toList()..sort((a, b) => (a as PendingSync).createdAt.compareTo((b as PendingSync).createdAt));
    final typedOps = operations.cast<PendingSync>();

    for (final op in typedOps) {
      if (op.retryCount >= 5) {
        _conflictController.add(SyncConflict(
          operation: op,
          error: 'Max retries exceeded',
        ));
        continue;
      }

      try {
        await _executeOperation(op);
        await box.delete(op.id);
        debugPrint('OfflineSyncEngine: Operation ' + op.id + ' executed and removed from queue');
      } catch (e) {
        op.retryCount++;
        await box.put(op.id, op);
        debugPrint('OfflineSyncEngine: Operation ' + op.id + ' failed (attempt ' + op.retryCount.toString() + '): ' + e.toString());
      }
    }
  }

  /// Executes a pending offline operation against the real API.
  /// Supports POST, PATCH, PUT, and DELETE methods.
  Future<void> _executeOperation(PendingSync op) async {
    final dio = _getDio();
    final options = RequestOptions(
      method: op.method.toUpperCase(),
      path: op.endpoint,
      data: (op.method.toUpperCase() == 'DELETE') ? null : op.payload,
      queryParameters: (op.method.toUpperCase() == 'DELETE') ? op.payload : null,
    );
    await _attachToken(options);

    final response = await dio.fetch(options);

    if (response.statusCode == null || response.statusCode! >= 400) {
      final msg = response.data?['message']?.toString() ?? 'HTTP ' + response.statusCode.toString();
      throw DioException(
        requestOptions: options,
        response: response,
        message: msg,
      );
    }

    debugPrint('OfflineSyncEngine: Executed ' + op.method + ' ' + op.endpoint + ' -> ' + response.statusCode.toString());
  }

  /// Pulls latest data from the server after reconnection and refreshes the local cache.
  Future<void> _pullServerData() async {
    debugPrint('OfflineSyncEngine: Pulling fresh data from server...');
    final dio = _getDio();
    final token = await AuthStorage.getAccessToken();
    if (token == null) return;

    // Fetch latest products
    try {
      final prodResp = await dio.get('/api/products?limit=50', options: Options(headers: {'Authorization': 'Bearer ' + token}));
      if (prodResp.data['success'] == true) {
        final products = (prodResp.data['data']['products'] as List)
            .map((e) => Product.fromJson(e))
            .toList();
        await cacheProducts(products);
        debugPrint('OfflineSyncEngine: Cached ' + products.length.toString() + ' products');
      }
    } catch (e) {
      debugPrint('OfflineSyncEngine: Failed to pull products: ' + e.toString());
    }

    // Fetch latest categories
    try {
      final catResp = await dio.get('/api/categories?limit=100', options: Options(headers: {'Authorization': 'Bearer ' + token}));
      if (catResp.data['success'] == true) {
        final categories = (catResp.data['data']['categories'] as List)
            .map((e) => Category.fromJson(e))
            .toList();
        await cacheCategories(categories);
        debugPrint('OfflineSyncEngine: Cached ' + categories.length.toString() + ' categories');
      }
    } catch (e) {
      debugPrint('OfflineSyncEngine: Failed to pull categories: ' + e.toString());
    }

    // Fetch latest orders
    try {
      final orderResp = await dio.get('/api/orders?limit=50', options: Options(headers: {'Authorization': 'Bearer ' + token}));
      if (orderResp.data['success'] == true) {
        final orders = (orderResp.data['data']['orders'] as List)
            .map((e) => Order.fromJson(e))
            .toList();
        await cacheOrders(orders);
        debugPrint('OfflineSyncEngine: Cached ' + orders.length.toString() + ' orders');
      }
    } catch (e) {
      debugPrint('OfflineSyncEngine: Failed to pull orders: ' + e.toString());
    }

    // Fetch latest addresses
    try {
      final addrResp = await dio.get('/api/addresses', options: Options(headers: {'Authorization': 'Bearer ' + token}));
      if (addrResp.data['success'] == true) {
        final addresses = (addrResp.data['data']['addresses'] as List)
            .map((e) => Address.fromJson(e))
            .toList();
        await cacheAddresses(addresses);
        debugPrint('OfflineSyncEngine: Cached ' + addresses.length.toString() + ' addresses');
      }
    } catch (e) {
      debugPrint('OfflineSyncEngine: Failed to pull addresses: ' + e.toString());
    }

    // Fetch wallet
    try {
      final walletResp = await dio.get('/api/wallet', options: Options(headers: {'Authorization': 'Bearer ' + token}));
      if (walletResp.data['success'] == true) {
        final wallet = Wallet.fromJson(walletResp.data['data']['wallet'] as Map<String, dynamic>);
        await cacheWallet(wallet);
        debugPrint('OfflineSyncEngine: Cached wallet balance: ' + wallet.balance.toString());
      }
    } catch (e) {
      debugPrint('OfflineSyncEngine: Failed to pull wallet: ' + e.toString());
    }

    // Fetch banners
    try {
      final bannerResp = await dio.get('/api/banners', options: Options(headers: {'Authorization': 'Bearer ' + token}));
      if (bannerResp.data['success'] == true) {
        final banners = (bannerResp.data['data']['banners'] as List)
            .map((e) => Banner.fromJson(e))
            .toList();
        await cacheBanners(banners);
        debugPrint('OfflineSyncEngine: Cached ' + banners.length.toString() + ' banners');
      }
    } catch (e) {
      debugPrint('OfflineSyncEngine: Failed to pull banners: ' + e.toString());
    }

    debugPrint('OfflineSyncEngine: Pull complete');
  }

  Future<void> queueOperation({
    required String endpoint,
    required String method,
    required Map<String, dynamic> payload,
  }) async {
    final box = Hive.box(HiveBoxes.pendingSync);
    final op = PendingSync(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      endpoint: endpoint,
      method: method,
      payload: payload,
      createdAt: DateTime.now(),
    );
    await box.put(op.id, op);
    debugPrint('OfflineSyncEngine: Queued operation ' + op.id);
  }

  Future<void> cacheUser(User user) async {
    final box = Hive.box(HiveBoxes.user);
    await box.put('current_user', user);
  }

  User? getCachedUser() {
    final box = Hive.box(HiveBoxes.user);
    return box.get('current_user') as User?;
  }

  Future<void> cacheCart(Cart cart) async {
    final box = Hive.box(HiveBoxes.cart);
    await box.put('current_cart', cart);
  }

  Cart? getCachedCart() {
    final box = Hive.box(HiveBoxes.cart);
    return box.get('current_cart') as Cart?;
  }

  Future<void> cacheProducts(List<Product> products, {String key = 'products'}) async {
    final box = Hive.box(HiveBoxes.products);
    for (final p in products) {
      await box.put(p.id.toString(), p);
    }
    await box.put('\_list', products);
  }

  List<Product> getCachedProducts({String key = 'products'}) {
    final box = Hive.box(HiveBoxes.products);
    final result = box.get('\_list');
    if (result is List<Product>) return result;
    return [];
  }

  Future<void> cacheCategories(List<Category> categories) async {
    final box = Hive.box(HiveBoxes.categories);
    for (final c in categories) {
      await box.put(c.id.toString(), c);
    }
    await box.put('all', categories);
  }

  List<Category> getCachedCategories() {
    final box = Hive.box(HiveBoxes.categories);
    final result = box.get('all');
    if (result is List<Category>) return result;
    return [];
  }

  Future<void> cacheBanners(List<Banner> banners) async {
    final box = Hive.box(HiveBoxes.banners);
    for (final b in banners) {
      await box.put(b.id.toString(), b);
    }
    await box.put('active', banners);
  }

  List<Banner> getCachedBanners() {
    final box = Hive.box(HiveBoxes.banners);
    final result = box.get('active');
    if (result is List<Banner>) return result;
    return [];
  }

  Future<void> cacheOrders(List<Order> orders) async {
    final box = Hive.box(HiveBoxes.orders);
    for (final o in orders) {
      await box.put(o.id.toString(), o);
    }
    await box.put('my_orders', orders);
  }

  List<Order> getCachedOrders() {
    final box = Hive.box(HiveBoxes.orders);
    final result = box.get('my_orders');
    if (result is List<Order>) return result;
    return [];
  }

  Future<void> cacheAddresses(List<Address> addresses) async {
    final box = Hive.box(HiveBoxes.addresses);
    for (final a in addresses) {
      await box.put(a.id.toString(), a);
    }
    await box.put('all', addresses);
  }

  List<Address> getCachedAddresses() {
    final box = Hive.box(HiveBoxes.addresses);
    final result = box.get('all');
    if (result is List<Address>) return result;
    return [];
  }

  Future<void> cacheWallet(Wallet wallet) async {
    final box = Hive.box(HiveBoxes.wallet);
    await box.put('current_wallet', wallet);
  }

  Wallet? getCachedWallet() {
    final box = Hive.box(HiveBoxes.wallet);
    return box.get('current_wallet') as Wallet?;
  }

  Future<void> cacheNotifications(List<AppNotification> notifications) async {
    final box = Hive.box(HiveBoxes.notifications);
    for (final n in notifications) {
      await box.put(n.id.toString(), n);
    }
    await box.put('all', notifications);
  }

  List<AppNotification> getCachedNotifications() {
    final box = Hive.box(HiveBoxes.notifications);
    final result = box.get('all');
    if (result is List<AppNotification>) return result;
    return [];
  }

  Future<void> saveSetting(String key, dynamic value) async {
    final box = Hive.box(HiveBoxes.settings);
    await box.put(key, value);
  }

  dynamic getSetting(String key) {
    final box = Hive.box(HiveBoxes.settings);
    return box.get(key);
  }

  Future<void> clearCache() async {
    await Hive.deleteBoxFromDisk(HiveBoxes.products);
    await Hive.deleteBoxFromDisk(HiveBoxes.categories);
    await Hive.deleteBoxFromDisk(HiveBoxes.banners);
    await Hive.deleteBoxFromDisk(HiveBoxes.orders);
    await Hive.deleteBoxFromDisk(HiveBoxes.addresses);
    await Hive.deleteBoxFromDisk(HiveBoxes.notifications);
    await HiveBoxes.init();
  }

  void dispose() {
    _syncTimer?.cancel();
    _statusController.close();
    _conflictController.close();
  }
}





