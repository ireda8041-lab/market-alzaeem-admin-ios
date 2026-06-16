import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:core_package/core_package.dart';
import 'services/notification_service.dart';
import 'features/auth/login_screen.dart';
import 'features/auth/forgot_password_screen.dart';
import 'features/auth/reset_password_screen.dart';
import 'features/home/home_screen.dart';
import 'features/orders/new_orders_screen.dart';
import 'features/orders/orders_screen.dart';
import 'features/orders/order_detail_screen.dart';
import 'features/products/products_screen.dart';
import 'features/notifications/notifications_screen.dart';
import 'features/settings/settings_screen.dart';
import 'features/b2b/b2b_screen.dart';
import 'features/delivery/delivery_map_screen.dart';
import 'features/payments/payments_screen.dart';
import 'features/reviews/reviews_screen.dart';
import 'features/analytics/analytics_screen.dart';
import 'features/inventory/inventory_screen.dart';
import 'features/categories/categories_screen.dart';
import 'features/users/users_screen.dart';
import 'features/users/customer_detail_screen.dart';
import 'features/analytics/sales_reports_screen.dart';
import 'features/coupons/coupons_screen.dart';
import 'features/branches/branches_screen.dart';
import 'features/banners/banners_screen.dart';
import 'features/staff/staff_screen.dart';
import 'features/settings/system_settings_screen.dart';
import 'features/delivery/delivery_zones_screen.dart';
import 'features/tickets/tickets_screen.dart';
import 'features/returns/returns_screen.dart';
import 'features/returns/return_detail_screen.dart';
import 'features/purchase_orders/purchase_orders_screen.dart';
import 'features/purchase_orders/purchase_order_detail_screen.dart';
import 'features/purchase_orders/create_purchase_order_screen.dart';
import 'features/goods_received/goods_received_screen.dart';
import 'features/goods_received/goods_received_detail_screen.dart';
import 'features/goods_received/create_grn_screen.dart';
import 'features/suppliers/suppliers_screen.dart';
import 'features/suppliers/supplier_detail_screen.dart';
import 'features/suppliers/create_supplier_screen.dart';
import 'providers.dart';

final FlutterLocalNotificationsPlugin _adminLocalNotifications = FlutterLocalNotificationsPlugin();
final GlobalKey<NavigatorState> adminNavigatorKey = GlobalKey<NavigatorState>();

Future<void> _firebaseBackgroundHandler(RemoteMessage message) async {
  await Firebase.initializeApp();
}

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  FlutterError.onError = (details) {
    FlutterError.presentError(details);
    debugPrint('═══ FLUTTER ERROR ═══\n${details.exception}\n${details.stack}\n══════════════════════');
  };

  try {
    await Firebase.initializeApp();
    FirebaseMessaging.onBackgroundMessage(_firebaseBackgroundHandler);
    await FirebaseMessaging.instance.requestPermission(
      alert: true,
      badge: true,
      sound: true,
    );
    await AdminNotificationService.initialize();
    await _setupAdminNotifications();
  } catch (e) {
    debugPrint('AdminApp: Firebase init error (non-fatal): $e');
  }

  try {
    await OfflineSyncEngine().initialize();
  } catch (_) {}

  final fcmToken = await FirebaseMessaging.instance.getToken();
  if (fcmToken != null) {
    try {
      final authService = AuthService(ApiClient());
      final user = await AuthStorage.getUser();
      if (user != null) {
        await authService.saveFcmToken(fcmToken, platform: 'android', appType: 'admin');
      }
    } catch (_) {}
  }

  runZonedGuarded(() {
    runApp(const ProviderScope(child: AdminApp()));
  }, (error, stack) {
    debugPrint('═══ ZONED ERROR ═══\n$error\n$stack\n═══════════════════');
  });
}

Future<void> _setupAdminNotifications() async {
  const AndroidInitializationSettings androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
  final InitializationSettings initSettings = InitializationSettings(android: androidSettings);
  await _adminLocalNotifications.initialize(
    initSettings,
    onDidReceiveNotificationResponse: (response) {
      if (response.payload != null) {
        _handleAdminNotificationTap(response.payload!);
      }
    },
  );

  FirebaseMessaging.onMessage.listen((RemoteMessage message) {
    final notification = message.notification;
    final android = message.notification?.android;
    if (notification != null && android != null) {
      _adminLocalNotifications.show(
        notification.hashCode,
        notification.title,
        notification.body,
        NotificationDetails(
          android: AndroidNotificationDetails(
            'admin_market_alzaeem_channel',
            'إشعارات الإدارة',
            channelDescription: 'إشعارات الطلبات الجديدة والتحديثات',
            importance: Importance.high,
            priority: Priority.high,
            icon: '@mipmap/ic_launcher',
            sound: RawResourceAndroidNotificationSound('admin_alert'),
            enableVibration: true,
            playSound: true,
            fullScreenIntent: true,
          ),
        ),
        payload: message.data.toString(),
      );
    }
  });
}

void _handleAdminNotificationTap(String payload) {
  final navigator = adminNavigatorKey.currentState;
  if (navigator == null) return;
  try {
    final data = _parsePayload(payload);
    final type = data['type'] as String?;
    switch (type) {
      case 'new_order':
        navigator.pushNamed('/new-orders');
        break;
      case 'order_status':
        final orderId = data['orderId'] != null ? int.tryParse(data['orderId']!) : null;
        if (orderId != null) {
          navigator.pushNamed('/order-detail', arguments: {'orderId': orderId});
        }
        break;
      case 'low_stock':
        navigator.pushNamed('/products');
        break;
      default:
        navigator.pushNamed('/notifications');
    }
  } catch (_) {}
}

Map<String, dynamic> _parsePayload(String payload) {
  if (payload.startsWith('{')) {
    try {
      return Map<String, dynamic>.from(jsonDecode(payload) as Map);
    } catch (_) {
      return {};
    }
  }
  return {};
}

class _AdminRealtimeManager extends ConsumerStatefulWidget {
  final Widget child;
  const _AdminRealtimeManager({required this.child});

  @override
  ConsumerState<_AdminRealtimeManager> createState() => _AdminRealtimeManagerState();
}

class _AdminRealtimeManagerState extends ConsumerState<_AdminRealtimeManager> {
  StreamSubscription? _msgSub;
  StreamSubscription? _stateSub;
  int _reconnectAttempt = 0;

  @override
  void initState() {
    super.initState();
    _initRealtime();
  }

  Future<void> _initRealtime() async {
    final isLoggedIn = await AuthStorage.isLoggedIn();
    if (!isLoggedIn) return;

    final rt = ref.read(adminRealtimeClientProvider);
    await rt.connect();
    rt.subscribe('admin.orders');
    rt.subscribe('admin.inventory');
    rt.subscribe('admin.notifications');
    rt.subscribe('admin.analytics');

    _msgSub = rt.messages.listen(_onRealtimeMessage);
    _stateSub = rt.connectionState.listen((state) {
      if (state == RealtimeConnectionState.disconnected && _reconnectAttempt < 10) {
        _reconnectAttempt++;
        Future.delayed(Duration(seconds: _reconnectAttempt * 2), () {
          rt.connect();
        });
      } else if (state == RealtimeConnectionState.connected) {
        _reconnectAttempt = 0;
      }
    });
  }

  void _onRealtimeMessage(RealtimeMessage msg) {
    switch (msg.event) {
      case 'order.new':
        final orderNumber = msg.data['orderNumber'] as String? ?? '';
        final total = (msg.data['total'] as num?)?.toDouble() ?? 0.0;
        ref.invalidate(adminDashboardStatsProvider);
        ref.invalidate(adminNewOrdersProvider);
        if (mounted) {
          _adminLocalNotifications.show(
            DateTime.now().millisecondsSinceEpoch,
            'طلب جديد #$orderNumber',
            'قيمة الطلب: $total ج.م',
            const NotificationDetails(
              android: AndroidNotificationDetails(
                'admin_market_alzaeem_channel',
                'إشعارات الإدارة',
                importance: Importance.high,
                priority: Priority.high,
                playSound: true,
              ),
            ),
          );
        }
        break;
      case 'order.status_changed':
        ref.invalidate(adminDashboardStatsProvider);
        ref.invalidate(adminNewOrdersProvider);
        ref.invalidate(adminOrderDetailProvider);
        break;
      case 'inventory.low_stock':
        ref.invalidate(adminInventoryProvider);
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('تنبيه: مخزون منخفض - ${msg.data['productName'] ?? 'منتج'}'),
              backgroundColor: Colors.orange,
            ),
          );
        }
        break;
      case 'delivery.agent_update':
        ref.invalidate(adminDeliveryAgentsProvider);
        break;
      case 'analytics.update':
        ref.invalidate(adminDashboardStatsProvider);
        break;
      case 'notification.new':
        ref.invalidate(adminNotificationsProvider);
        break;
    }
  }

  @override
  void dispose() {
    _msgSub?.cancel();
    _stateSub?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

class AdminApp extends ConsumerWidget {
  const AdminApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ref.listen(adminDashboardStatsProvider, (previous, next) {});
    ref.listen(adminNewOrdersProvider, (previous, next) {});

    return _AdminRealtimeManager(
      child: MaterialApp(
        navigatorKey: adminNavigatorKey,
        title: 'ماركت الزعيم - الإدارة',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.lightTheme,
        locale: const Locale('ar'),
        supportedLocales: const [Locale('ar')],
        localizationsDelegates: const [
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        builder: (context, child) {
          return Directionality(
            textDirection: TextDirection.rtl,
            child: Column(
              children: [
                const OfflineIndicator(),
                Expanded(child: child ?? const SizedBox.shrink()),
              ],
            ),
          );
        },
        initialRoute: '/splash',
        routes: {
          '/splash': (_) => const AdminSplashScreen(),
          '/login': (_) => const AdminLoginScreen(),
          '/admin-forgot-password': (_) => const AdminForgotPasswordScreen(),
          '/admin-reset-password': (_) => const AdminResetPasswordScreen(),
          '/home': (_) => const AdminHomeScreen(),
          '/new-orders': (_) => const NewOrdersScreen(),
          '/orders': (_) => const OrdersScreen(),
          '/products': (_) => const AdminProductsScreen(),
          '/notifications': (_) => const AdminNotificationsScreen(),
          '/settings': (_) => const AdminSettingsScreen(),
          '/b2b': (_) => const AdminB2BScreen(),
          '/delivery-map': (_) => const DeliveryMapScreen(),
          '/payments': (_) => const PaymentsScreen(),
          '/analytics': (_) => const AnalyticsScreen(),
          '/inventory': (_) => const InventoryScreen(),
          '/categories': (_) => const CategoriesScreen(),
          '/users': (_) => const UsersScreen(),
          '/coupons': (_) => const CouponsScreen(),
          '/branches': (_) => const BranchesScreen(),
          '/reviews': (_) => const ReviewsScreen(),
          '/banners': (_) => const BannersScreen(),
          '/staff': (_) => const StaffScreen(),
          '/system-settings': (_) => const SystemSettingsScreen(),
          '/delivery-zones': (_) => const DeliveryZonesScreen(),
          '/tickets': (_) => const TicketsScreen(),
          '/returns': (_) => const ReturnsScreen(),
          '/purchase-orders': (_) => const PurchaseOrdersScreen(),
          '/goods-received': (_) => const GoodsReceivedScreen(),
          '/suppliers': (_) => const SuppliersScreen(),
          '/create-supplier': (_) => const CreateSupplierScreen(),
          '/purchase-order-create': (_) => const CreatePurchaseOrderScreen(),
        },
        onGenerateRoute: (settings) {
          final args = settings.arguments as Map<String, dynamic>?;
          switch (settings.name) {
            case '/order-detail':
              final orderId = args?['orderId'] as int? ?? 0;
              return MaterialPageRoute(
                builder: (_) => OrderDetailScreen(orderId: orderId),
              );
            case '/customer-detail':
              final customerId = args?['customerId'] as int? ?? 0;
              return MaterialPageRoute(
                builder: (_) => CustomerDetailScreen(customerId: customerId),
              );
            case '/sales-reports':
              return MaterialPageRoute(
                builder: (_) => const SalesReportsScreen(),
              );
            case '/returns':
              return MaterialPageRoute(
                builder: (_) => const ReturnsScreen(),
              );
            case '/return-detail':
              final returnId = args?['returnId'] as int? ?? 0;
              return MaterialPageRoute(
                builder: (_) => ReturnDetailScreen(returnId: returnId),
              );
            case '/purchase-order-detail':
              final poId = args?['poId'] as int? ?? 0;
              return MaterialPageRoute(
                builder: (_) => PurchaseOrderDetailScreen(poId: poId),
              );
            case '/goods-received-detail':
              final grnId = args?['grnId'] as int? ?? 0;
              return MaterialPageRoute(
                builder: (_) => GoodsReceivedDetailScreen(grnId: grnId),
              );
            case '/create-grn':
              final initialPoId = args?['poId'] as int?;
              return MaterialPageRoute(
                builder: (_) => CreateGRNScreen(initialPoId: initialPoId),
              );
            case '/supplier-detail':
              final supplierId = args?['supplierId'] as int? ?? 0;
              return MaterialPageRoute(
                builder: (_) => SupplierDetailScreen(supplierId: supplierId),
              );
          }
          return null;
        },
      ),
    );
  }
}

class AdminSplashScreen extends StatefulWidget {
  const AdminSplashScreen({super.key});

  @override
  State<AdminSplashScreen> createState() => _AdminSplashScreenState();
}

class _AdminSplashScreenState extends State<AdminSplashScreen> {
  String _diag = '';

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    setState(() => _diag = '1. جاري التحميل...');
    await Future.delayed(const Duration(milliseconds: 1500));
    if (!mounted) return;

    setState(() => _diag = '2. التحقق من الجلسة...');
    try {
      await _checkSessionAndNavigate(context).timeout(const Duration(seconds: 8));
    } catch (_) {
      if (!mounted) return;
      Navigator.of(context).pushReplacementNamed('/login');
    }
  }

  Future<void> _checkSessionAndNavigate(BuildContext context) async {
    try {
      final isLoggedIn = await AuthStorage.isLoggedIn();
      if (!mounted) return;

      if (isLoggedIn) {
        final isSessionExpired = await AuthStorage.isSessionExpired();
        if (isSessionExpired) {
          await AuthStorage.clearTokens();
          if (!mounted) return;
          Navigator.of(context).pushReplacementNamed('/login');
          return;
        }
        Navigator.of(context).pushReplacementNamed('/home');
      } else {
        Navigator.of(context).pushReplacementNamed('/login');
      }
    } catch (_) {
      if (!mounted) return;
      Navigator.of(context).pushReplacementNamed('/login');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.admin_panel_settings, size: 80, color: AppTheme.primaryColor),
            const SizedBox(height: 24),
            Text(
              'ماركت الزعيم',
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                color: AppTheme.primaryColor,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'لوحة الإدارة',
              style: TextStyle(color: Colors.grey.shade600),
            ),
            const SizedBox(height: 32),
            const CircularProgressIndicator(color: AppTheme.primaryColor),
            const SizedBox(height: 24),
            if (_diag.isNotEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 32),
                child: Text(_diag, style: const TextStyle(fontSize: 11, color: Colors.grey), textAlign: TextAlign.center),
              ),
          ],
        ),
      ),
    );
  }
}
