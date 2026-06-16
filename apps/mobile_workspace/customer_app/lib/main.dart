import 'dart:convert';
import 'dart:async';
import 'dart:ui' show PlatformDispatcher;
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:core_package/core_package.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'features/auth/login_screen.dart';
import 'features/auth/register_screen.dart';
import 'features/auth/forgot_password_screen.dart';
import 'features/auth/otp_verification_screen.dart';
import 'features/home/customer_shell.dart';
import 'features/home/onboarding_screen.dart';
import 'features/orders/orders_screen.dart';
import 'features/profile/edit_profile_screen.dart';
import 'features/profile/settings_screen.dart';
import 'features/profile/change_password_screen.dart';
import 'features/address/address_screen.dart';
import 'features/products/reviews_screen.dart';
import 'features/products/add_review_screen.dart';
import 'services/order_status_service.dart' as order_status;
import 'l10n/app_localizations.dart';
import 'features/b2b/b2b_screens.dart';
import 'features/b2b/b2b_status_screen.dart';
import 'features/b2b/b2b_dashboard_screen.dart';
import 'features/notifications/notifications_screen.dart';
import 'features/orders/quotation_screen.dart';
import 'features/orders/reorder_screen.dart';
import 'features/checkout/checkout_screen.dart';
import 'features/checkout/payment_gateway_screen.dart';
import 'features/cart/cart_screen.dart';
import 'features/orders/order_detail_screen.dart';
import 'features/orders/order_tracking_screen.dart';
import 'features/orders/invoice_screen.dart';
import 'features/wishlist/wishlist_screen.dart';
import 'features/support/support_screen.dart';
import 'features/wallet/wallet_screen.dart' as wallet_screen;
import 'features/legal/legal_screens.dart';
import 'features/legal/licenses_screen.dart';
import 'features/products/product_detail_screen.dart';
import 'features/products/product_listing_screen.dart';
import 'features/products/recently_viewed_screen.dart';
import 'features/support/create_ticket_screen.dart';
import 'features/payment/payment_methods_screen.dart';
import 'features/branches/branches_screen.dart';
Future<void> _firebaseBackgroundHandler(RemoteMessage message) async {
  await Firebase.initializeApp();
}

final FlutterLocalNotificationsPlugin _localNotifications = FlutterLocalNotificationsPlugin();
final GlobalKey<NavigatorState> navigatorKey = GlobalKey<NavigatorState>();

Future<void> _setupForegroundNotifications() async {
  const AndroidInitializationSettings androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
  final InitializationSettings initSettings = InitializationSettings(android: androidSettings);
  await _localNotifications.initialize(initSettings, onDidReceiveNotificationResponse: (response) {
    if (response.payload != null) {
      _handleDeepLink(response.payload!);
    }
  });

  FirebaseMessaging.onMessage.listen((RemoteMessage message) {
    final notification = message.notification;
    final android = message.notification?.android;
    if (notification != null && android != null) {
      _localNotifications.show(
        notification.hashCode,
        notification.title,
        notification.body,
        NotificationDetails(
          android: AndroidNotificationDetails(
            'market_alzaeem_channel',
            'إشعارات المتجر',
            channelDescription: 'إشعارات الطلبات والعروض',
            importance: Importance.high,
            priority: Priority.high,
            icon: '@mipmap/ic_launcher',
          ),
        ),
        payload: message.data.toString(),
      );
    }
    _updateUnreadBadge();
  });
}

void _updateUnreadBadge() {}

void _handleDeepLink(String payload) {
  final navigator = navigatorKey.currentState;
  if (navigator == null) return;
  try {
    final data = _parsePayload(payload);
    _handleNotificationNavigation(data);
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

void _handleNotificationNavigation(Map<String, dynamic> data) {
  final type = data['type'] as String?;
  final navigator = navigatorKey.currentState;
  if (navigator == null) return;

  switch (type) {
    case 'ORDER_CREATED':
    case 'ORDER_STATUS_CHANGED':
      final orderId = data['orderId'] != null ? int.tryParse(data['orderId']!) : null;
      if (orderId != null) {
        navigator.pushNamed('/order-detail', arguments: {'orderId': orderId});
      } else {
        navigator.pushNamed('/orders');
      }
      break;
    case 'PROMOTION':
      navigator.pushNamed('/home');
      break;
    case 'LOW_STOCK':
      navigator.pushNamed('/notifications');
      break;
    default:
      navigator.pushNamed('/notifications');
  }
}

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  FlutterError.onError = (details) {
    FlutterError.presentError(details);
    debugPrint('═══ FLUTTER ERROR ═══\n${details.exception}\n${details.stack}\n══════════════════════');
  };

  PlatformDispatcher.instance.onError = (error, stack) {
    debugPrint('═══ PLATFORM ERROR ═══\n$error\n$stack\n═══════════════════════');
    return true;
  };

  try {
    await Firebase.initializeApp();
    FirebaseMessaging.onBackgroundMessage(_firebaseBackgroundHandler);
    await FirebaseMessaging.instance.requestPermission(
      alert: true,
      badge: true,
      sound: true,
    );
    await _setupForegroundNotifications();
  } catch (_) {}

  try {
    await OfflineSyncEngine().initialize();
  } catch (_) {}

  try {
    await LocaleHelper.init();
  } catch (_) {}

  final fcmToken = await FirebaseMessaging.instance.getToken();
  if (fcmToken != null) {
    try {
      final authService = AuthService(ApiClient());
      final user = await AuthStorage.getUser();
      if (user != null) {
        await authService.saveFcmToken(fcmToken, platform: 'android', appType: 'customer');
      }
    } catch (_) {}
  }

  FirebaseMessaging.instance.onTokenRefresh.listen((newToken) async {
    try {
      final authService = AuthService(ApiClient());
      final user = await AuthStorage.getUser();
      if (user != null && newToken.isNotEmpty) {
        await authService.saveFcmToken(newToken, platform: 'android', appType: 'customer');
      }
    } catch (_) {}
  });

  runZonedGuarded(() {
    runApp(const ProviderScope(child: CustomerApp()));
  }, (error, stack) {
    debugPrint('═══ ZONED ERROR ═══\n$error\n$stack\n═══════════════════');
  });
}

class _RealtimeManager extends ConsumerStatefulWidget {
  final Widget child;
  const _RealtimeManager({required this.child});

  @override
  ConsumerState<_RealtimeManager> createState() => _RealtimeManagerState();
}

class _RealtimeManagerState extends ConsumerState<_RealtimeManager> {
  StreamSubscription? _msgSub;
  StreamSubscription? _stateSub;

  @override
  void initState() {
    super.initState();
    _initRealtime();
  }

  Future<void> _initRealtime() async {
    final isLoggedIn = await AuthStorage.isLoggedIn();
    if (!isLoggedIn) return;

    final rt = ref.read(realtimeClientProvider);
    await rt.connect();
    rt.subscribe('orders');
    rt.subscribe('notifications');
    rt.subscribe('wallet');

    _msgSub = rt.messages.listen(_onRealtimeMessage);
    _stateSub = rt.connectionState.listen((state) {
      if (state == RealtimeConnectionState.failed) {
        debugPrint('RealtimeManager: Fallback to polling');
      }
    });
  }

  void _onRealtimeMessage(RealtimeMessage msg) {
    switch (msg.event) {
      case 'order.status_changed':
        final orderId = msg.data['orderId'] as int?;
        if (orderId != null) {
          ref.invalidate(order_status.orderPollingProvider);
          final orderNumber = msg.data['orderNumber'] as String? ?? '';
          final status = msg.data['status'] as String? ?? '';
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text('تم تحديث الطلب $orderNumber: $status'),
                backgroundColor: Colors.green,
                behavior: SnackBarBehavior.floating,
                duration: const Duration(seconds: 3),
              ),
            );
          }
        }
        break;
      case 'order.new':
        ref.invalidate(order_status.orderPollingProvider);
        ref.invalidate(notificationsProvider);
        break;
      case 'notification.new':
        ref.invalidate(notificationsProvider);
        break;
      case 'wallet.updated':
        ref.invalidate(wallet_screen.walletProvider);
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

class _NotificationHandler extends StatefulWidget {
  final Widget child;
  const _NotificationHandler({required this.child});

  @override
  State<_NotificationHandler> createState() => _NotificationHandlerState();
}

class _NotificationHandlerState extends State<_NotificationHandler> {
  @override
  void initState() {
    super.initState();
    _setupNotificationHandlers();
  }

  void _setupNotificationHandlers() {
    FirebaseMessaging.onMessageOpenedApp.listen(_onNotificationTap);
    FirebaseMessaging.instance.getInitialMessage().then(_onNotificationTap);
  }

  void _onNotificationTap(RemoteMessage? message) {
    if (message == null) return;
    _handleNotificationNavigation(message.data);
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

class CustomerApp extends ConsumerWidget {
  final bool useNotificationHandler;
  const CustomerApp({super.key, this.useNotificationHandler = true});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final appLocale = ref.watch(localeProvider);

    ref.listen(order_status.orderPollingProvider, (previous, next) {});

    Widget app = MaterialApp(
        navigatorKey: navigatorKey,
        title: 'ماركت الزعيم',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.lightTheme,
        locale: appLocale.locale,
        supportedLocales: const [Locale('ar'), Locale('en')],
        localizationsDelegates: const [
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        builder: (context, child) {
          return Directionality(
            textDirection: appLocale.textDirection,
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
          '/splash': (_) => const SplashScreen(),
          '/login': (_) => const LoginScreen(),
          '/register': (_) => const RegisterScreen(),
          '/forgot-password': (_) => const ForgotPasswordScreen(),
          '/home': (_) => const CustomerShell(),
          '/onboarding': (_) => const OnboardingScreen(),
          '/orders': (_) => const OrdersScreen(),
          '/edit-profile': (_) => const EditProfileScreen(),
          '/settings': (_) => const SettingsScreen(),
          '/change-password': (_) => const ChangePasswordScreen(),
          '/b2b-apply': (_) => const B2BApplicationScreen(),
          '/b2b-status': (_) => const B2BStatusScreen(),
          '/b2b-dashboard': (_) => const B2BDashboardScreen(),
          '/support': (_) => const SupportScreen(),
          '/notifications': (_) => const NotificationsScreen(),
          '/address': (_) => const AddressScreen(),
          '/reorder': (_) => const ReorderScreen(),
          '/quotation': (_) => const QuotationScreen(),
          '/cart': (_) => const CartScreen(),
          '/checkout': (_) => const CheckoutScreen(),
          '/wallet': (_) => const wallet_screen.WalletScreen(),
          '/payment-methods': (_) => const PaymentMethodsScreen(),
          '/wishlist': (_) => const WishlistScreen(),
          '/terms': (_) => const TermsScreen(),
          '/return-policy': (_) => const ReturnPolicyScreen(),
          '/licenses': (_) => const LicensesScreen(),
          '/branches': (_) => const BranchesScreen(),
          '/recently-viewed': (_) => const RecentlyViewedScreen(),
        },
        onGenerateRoute: (settings) {
          final args = settings.arguments as Map<String, dynamic>?;
          switch (settings.name) {
            case '/order-success':
              return MaterialPageRoute(
                builder: (_) => OrderSuccessScreen(
                  orderNumber: args?['orderNumber'] as String? ?? '',
                  total: (args?['total'] as num?)?.toDouble() ?? 0.0,
                ),
              );
            case '/order-detail':
              final orderId = args?['orderId'] as int? ?? 0;
              return MaterialPageRoute(
                builder: (_) => OrderDetailScreen(orderId: orderId),
              );
            case '/otp-verify':
              final phone = args?['phone'] as String? ?? '';
              return MaterialPageRoute(
                builder: (_) => OtpVerificationScreen(phone: phone),
              );
            case '/reset-password':
              final phone = args?['phone'] as String? ?? '';
              final code = args?['code'] as String? ?? '';
              return MaterialPageRoute(
                builder: (_) => _ResetPasswordFromOtpScreen(phone: phone, code: code),
              );
            case '/product-reviews':
              final productId = args?['productId'] as int? ?? 0;
               return MaterialPageRoute(
                 builder: (_) => ReviewsScreen(productId: productId),
               );
             case '/product-detail':
               final productId = args?['productId'] as int? ?? 0;
               return MaterialPageRoute(
                 builder: (_) => ProductDetailScreen(productId: productId),
               );
             case '/add-review':
              final productId = args?['productId'] as int? ?? 0;
              return MaterialPageRoute(
                builder: (_) => AddReviewScreen(productId: productId),
              );
             case '/order-tracking':
              final orderId = args?['orderId'] as int? ?? 0;
              final orderNumber = args?['orderNumber'] as String? ?? '';
              return MaterialPageRoute(
                builder: (_) => OrderTrackingScreen(orderId: orderId, orderNumber: orderNumber),
              );
              case '/payment':
               final totalAmount = (args?['totalAmount'] as num?)?.toDouble() ?? 0.0;
               final orderNumber = args?['orderNumber'] as String? ?? '';
               final orderId = args?['orderId'] as int?;
               return MaterialPageRoute(
                 builder: (_) => PaymentGatewayScreen(totalAmount: totalAmount, orderNumber: orderNumber, orderId: orderId),
               );
              case '/product-listing':
                return MaterialPageRoute(
                  builder: (_) => ProductListingScreen(
                    initialCategoryId: args?['categoryId'] as int?,
                    initialCategoryName: args?['categoryName'] as String?,
                    initialSearch: args?['search'] as String?,
                  ),
                );
              case '/create-ticket':
                return MaterialPageRoute(
                  builder: (_) => const CreateTicketScreen(),
                );
              case '/invoice':
                final orderId = args?['orderId'] as int? ?? 0;
                return MaterialPageRoute(
                  builder: (_) => InvoiceScreen(orderId: orderId),
                );
             }
             return null;
        },
      );
    app = _RealtimeManager(child: app);
    if (useNotificationHandler) {
      app = _NotificationHandler(child: app);
    }
    return app;
  }
}

class _ResetPasswordFromOtpScreen extends ConsumerStatefulWidget {
  final String phone;
  final String code;
  const _ResetPasswordFromOtpScreen({required this.phone, required this.code});

  @override
  ConsumerState<_ResetPasswordFromOtpScreen> createState() => _ResetPasswordFromOtpScreenState();
}

class _ResetPasswordFromOtpScreenState extends ConsumerState<_ResetPasswordFromOtpScreen> {
  final _formKey = GlobalKey<FormState>();
  final _passwordCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();
  bool _obscurePassword = true;
  bool _obscureConfirm = true;
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    _passwordCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  Future<void> _reset() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() { _saving = true; _error = null; });
    try {
      await ref.read(authServiceProvider).resetPassword(
        phone: widget.phone,
        code: widget.code,
        newPassword: _passwordCtrl.text,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تم إعادة تعيين كلمة المرور بنجاح'), backgroundColor: AppTheme.successColor),
      );
      Navigator.of(context).pushNamedAndRemoveUntil('/login', (route) => false);
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = 'فشل إعادة تعيين كلمة المرور. حاول مرة أخرى');
    }
    if (mounted) setState(() => _saving = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('إعادة تعيين كلمة المرور')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (_error != null) ...[
                  Container(
                    padding: const EdgeInsets.all(12),
                    margin: const EdgeInsets.only(bottom: 16),
                    decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(12)),
                    child: Text(_error!, style: TextStyle(color: Colors.red.shade700)),
                  ),
                ],
                TextFormField(
                  controller: _passwordCtrl,
                  obscureText: _obscurePassword,
                  decoration: InputDecoration(
                    labelText: 'كلمة المرور الجديدة',
                    prefixIcon: const Icon(Icons.lock),
                    suffixIcon: IconButton(
                      icon: Icon(_obscurePassword ? Icons.visibility_off : Icons.visibility),
                      onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                    ),
                  ),
                  validator: (v) {
                    if (v == null || v.isEmpty) return 'كلمة المرور مطلوبة';
                    if (v.length < 8) return 'يجب أن تكون 8 أحرف على الأقل';
                    return null;
                  },
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _confirmCtrl,
                  obscureText: _obscureConfirm,
                  decoration: InputDecoration(
                    labelText: 'تأكيد كلمة المرور',
                    prefixIcon: const Icon(Icons.lock_outline),
                    suffixIcon: IconButton(
                      icon: Icon(_obscureConfirm ? Icons.visibility_off : Icons.visibility),
                      onPressed: () => setState(() => _obscureConfirm = !_obscureConfirm),
                    ),
                  ),
                  validator: (v) {
                    if (v == null || v.isEmpty) return 'تأكيد كلمة المرور مطلوب';
                    if (v != _passwordCtrl.text) return 'كلمتا المرور غير متطابقتين';
                    return null;
                  },
                ),
                const SizedBox(height: 32),
                SizedBox(
                  height: 52,
                  child: ElevatedButton(
                    onPressed: _saving ? null : _reset,
                    child: _saving
                        ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : const Text('إعادة تعيين كلمة المرور'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  String _diag = '';

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    setState(() => _diag = 'جاري التحميل...');
    await Future.delayed(const Duration(milliseconds: 1000));
    if (!mounted) return;

    setState(() => _diag = 'التحقق من الجلسة...');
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
        setState(() => _diag = 'جارٍ تحميل البيانات...');
        Navigator.of(context).pushReplacementNamed('/home');
      } else {
        final hasSeenOnboarding = await AuthStorage.getSetting('onboarding_completed') == 'true';
        if (hasSeenOnboarding) {
          Navigator.of(context).pushReplacementNamed('/login');
        } else {
          Navigator.of(context).pushReplacementNamed('/onboarding');
        }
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
            Icon(Icons.storefront, size: 80, color: AppTheme.primaryColor),
            const SizedBox(height: 24),
            Text('ماركت الزعيم', style: Theme.of(context).textTheme.headlineMedium?.copyWith(color: AppTheme.primaryColor, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            Text('متجرك الموثوق', style: TextStyle(color: Colors.grey.shade600)),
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