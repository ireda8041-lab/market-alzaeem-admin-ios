import 'package:flutter/material.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:firebase_core/firebase_core.dart';
import 'ringtone_service.dart';

final GlobalKey<NavigatorState> adminNavigatorKey = GlobalKey<NavigatorState>();
final FlutterLocalNotificationsPlugin localNotifications = FlutterLocalNotificationsPlugin();

Future<void> firebaseBackgroundHandler(RemoteMessage message) async {
  await Firebase.initializeApp();
  final data = message.data;
  if (data['type'] == 'ORDER_CREATED') {
    final orderId = data['orderId'] as String?;
    final orderNumber = data['orderNumber'] as String? ?? '';
    debugPrint('Background FCM: New order $orderNumber (ID: $orderId)');
  }
}

class AdminNotificationService {
  static Future<void> initialize() async {
    try {
      await Firebase.initializeApp();

      FirebaseMessaging.onBackgroundMessage(firebaseBackgroundHandler);

      await FirebaseMessaging.instance.requestPermission(
        alert: true,
        badge: true,
        sound: true,
        criticalAlert: true,
        provisional: false,
      );

      await _setupLocalNotifications();
      _setupForegroundHandler();
      _setupNotificationTapHandler();
      _setupOnMessageOpenedAppHandler();
      _checkInitialMessage();

      final fcmToken = await FirebaseMessaging.instance.getToken();
      if (fcmToken != null) {
        debugPrint('FCM Token: $fcmToken');
      }

      FirebaseMessaging.instance.onTokenRefresh.listen((token) {
        debugPrint('FCM Token refreshed: $token');
      });
    } catch (e) {
      debugPrint('AdminNotificationService: Firebase init error: $e');
    }
  }

  static Future<void> _setupLocalNotifications() async {
    const androidChannel = AndroidNotificationChannel(
      'admin_orders_channel',
      'طلبات جديدة',
      description: 'إشعارات الطلبات الجديدة في لوحة الإدارة',
      importance: Importance.high,
      playSound: true,
      enableVibration: true,
      ledColor: Color(0xFF059669),
    );

    final androidPlugin = FlutterLocalNotificationsPlugin();
    await androidPlugin
        .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
        ?.createNotificationChannel(androidChannel);

    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosSettings = DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: true,
      requestSoundPermission: true,
    );
    const initSettings = InitializationSettings(
      android: androidSettings,
      iOS: iosSettings,
    );

    await localNotifications.initialize(
      initSettings,
      onDidReceiveNotificationResponse: _onNotificationTapResponse,
    );
  }

  static void _setupForegroundHandler() {
    FirebaseMessaging.onMessage.listen((RemoteMessage message) {
      final data = message.data;
      debugPrint('Foreground FCM received: ${data['type']}');

      if (data['type'] == 'ORDER_CREATED') {
        final title = data['title'] ?? 'طلب جديد';
        final body = data['body'] ?? 'تم استلام طلب جديد';
        final orderId = data['orderId'] as String?;

        _showLocalNotification(title as String, body as String, orderId: orderId);

        RingtoneService.playNewOrderRingtone();
      }
    });
  }

  static void _setupNotificationTapHandler() {
    localNotifications.initialize(
      const InitializationSettings(
        android: AndroidInitializationSettings('@mipmap/ic_launcher'),
        iOS: DarwinInitializationSettings(),
      ),
      onDidReceiveNotificationResponse: _onNotificationTapResponse,
    );
  }

  static void _setupOnMessageOpenedAppHandler() {
    FirebaseMessaging.onMessageOpenedApp.listen(_handleFcmData);
  }

  static void _checkInitialMessage() async {
    final message = await FirebaseMessaging.instance.getInitialMessage();
    if (message != null) {
      _handleFcmData(message);
    }
  }

  static void _onNotificationTapResponse(NotificationResponse response) {
    final payload = response.payload;
    if (payload != null) {
      final orderId = int.tryParse(payload);
      _navigateToOrder(orderId);
    }
  }

  static void _handleFcmData(RemoteMessage? message) {
    if (message == null) return;
    final data = message.data;
    final type = data['type'] as String?;
    if (type == 'ORDER_CREATED' || type == 'ORDER_STATUS_CHANGED') {
      final orderId = data['orderId'] != null ? int.tryParse(data['orderId']!) : null;
      _navigateToOrder(orderId);
    }
  }

  static void _navigateToOrder(int? orderId) {
    RingtoneService.stopRingtone();
    final navigator = adminNavigatorKey.currentState;
    if (navigator == null) return;
    if (orderId != null) {
      navigator.pushNamed('/order-detail', arguments: {'orderId': orderId});
    } else {
      navigator.pushNamed('/new-orders');
    }
  }

  static Future<void> _showLocalNotification(String title, String body, {String? orderId}) async {
    try {
      await localNotifications.show(
        DateTime.now().millisecondsSinceEpoch ~/ 1000,
        title,
        body,
        NotificationDetails(
          android: AndroidNotificationDetails(
            'admin_orders_channel',
            'طلبات جديدة',
            channelDescription: 'إشعارات الطلبات الجديدة في لوحة الإدارة',
            importance: Importance.high,
            priority: Priority.high,
            playSound: true,
            enableVibration: true,
            icon: '@mipmap/ic_launcher',
            category: AndroidNotificationCategory.alarm,
            visibility: NotificationVisibility.public,
            fullScreenIntent: true,
            ongoing: true,
            autoCancel: true,
          ),
          iOS: const DarwinNotificationDetails(
            presentAlert: true,
            presentBadge: true,
            presentSound: true,
          ),
        ),
        payload: orderId,
      );
    } catch (e) {
      debugPrint('showLocalNotification error: $e');
    }
  }
}
