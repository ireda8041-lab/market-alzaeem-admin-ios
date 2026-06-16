import 'package:hive_flutter/hive_flutter.dart';
import 'hive_adapters.dart';
import 'pending_sync.dart';

class HiveBoxes {
  static const String user = 'user_box';
  static const String cart = 'cart_box';
  static const String wishlist = 'wishlist_box';
  static const String products = 'products_cache';
  static const String categories = 'categories_cache';
  static const String banners = 'banners_cache';
  static const String orders = 'orders_cache';
  static const String addresses = 'addresses_cache';
  static const String wallet = 'wallet_cache';
  static const String notifications = 'notifications_cache';
  static const String settings = 'settings_box';
  static const String pendingSync = 'pending_sync_box';

  static Future<void> init() async {
    await Hive.initFlutter();
    
    if (!Hive.isAdapterRegistered(0)) {
      Hive.registerAdapter(UserAdapter());
    }
    if (!Hive.isAdapterRegistered(1)) {
      Hive.registerAdapter(CartAdapter());
    }
    if (!Hive.isAdapterRegistered(2)) {
      Hive.registerAdapter(CartItemAdapter());
    }
    if (!Hive.isAdapterRegistered(3)) {
      Hive.registerAdapter(ProductAdapter());
    }
    if (!Hive.isAdapterRegistered(4)) {
      Hive.registerAdapter(ProductVariantAdapter());
    }
    if (!Hive.isAdapterRegistered(5)) {
      Hive.registerAdapter(CategoryAdapter());
    }
    if (!Hive.isAdapterRegistered(6)) {
      Hive.registerAdapter(BannerAdapter());
    }
    if (!Hive.isAdapterRegistered(7)) {
      Hive.registerAdapter(OrderAdapter());
    }
    if (!Hive.isAdapterRegistered(8)) {
      Hive.registerAdapter(AddressAdapter());
    }
    if (!Hive.isAdapterRegistered(9)) {
      Hive.registerAdapter(WalletAdapter());
    }
    if (!Hive.isAdapterRegistered(10)) {
      Hive.registerAdapter(WalletTransactionAdapter());
    }
    if (!Hive.isAdapterRegistered(11)) {
      Hive.registerAdapter(NotificationAdapter());
    }
    if (!Hive.isAdapterRegistered(12)) {
      Hive.registerAdapter(PendingSyncAdapter());
    }

    await Future.wait([
      Hive.openBox(user),
      Hive.openBox(cart),
      Hive.openBox(wishlist),
      Hive.openBox(products),
      Hive.openBox(categories),
      Hive.openBox(banners),
      Hive.openBox(orders),
      Hive.openBox(addresses),
      Hive.openBox(wallet),
      Hive.openBox(notifications),
      Hive.openBox(settings),
      Hive.openBox(pendingSync),
    ]);
  }

  static Future<void> closeAll() async {
    await Future.wait([
      Hive.box(user).close(),
      Hive.box(cart).close(),
      Hive.box(wishlist).close(),
      Hive.box(products).close(),
      Hive.box(categories).close(),
      Hive.box(banners).close(),
      Hive.box(orders).close(),
      Hive.box(addresses).close(),
      Hive.box(wallet).close(),
      Hive.box(notifications).close(),
      Hive.box(settings).close(),
      Hive.box(pendingSync).close(),
    ]);
  }
}