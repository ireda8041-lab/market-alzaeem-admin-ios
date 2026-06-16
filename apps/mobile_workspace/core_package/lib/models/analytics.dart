import 'package:flutter/material.dart';

class AppLocale {
  final String code;
  final String name;
  final Locale locale;
  final TextDirection textDirection;

  const AppLocale({
    required this.code,
    required this.name,
    required this.locale,
    required this.textDirection,
  });

  static const arabic = AppLocale(
    code: 'ar',
    name: 'العربية',
    locale: Locale('ar'),
    textDirection: TextDirection.rtl,
  );

  static const english = AppLocale(
    code: 'en',
    name: 'English',
    locale: Locale('en'),
    textDirection: TextDirection.ltr,
  );

  static const List<AppLocale> supported = [arabic, english];

  static AppLocale fromCode(String code) {
    return supported.firstWhere((l) => l.code == code, orElse: () => arabic);
  }
}

class AnalyticsEvent {
  final String name;
  final Map<String, dynamic> parameters;
  final DateTime timestamp;

  AnalyticsEvent({
    required this.name,
    this.parameters = const {},
    DateTime? timestamp,
  }) : timestamp = timestamp ?? DateTime.now();

  Map<String, dynamic> toJson() => {
    'name': name,
    'parameters': parameters,
    'timestamp': timestamp.toIso8601String(),
  };
}

class DeepLink {
  final String path;
  final Map<String, String> params;

  DeepLink({required this.path, required this.params});

  factory DeepLink.parse(String uri) {
    final u = Uri.parse(uri);
    final path = u.path;
    final params = <String, String>{};
    u.queryParameters.forEach((k, v) => params[k] = v);
    return DeepLink(path: path, params: params);
  }
}

enum DeepLinkRoute {
  home,
  productDetail,
  category,
  orderDetail,
  cart,
  checkout,
  wallet,
  notifications,
  profile,
  settings,
  b2bApply,
  search,
  wishlist,
  trackOrder,
}

DeepLinkRoute parseDeepLinkRoute(String path) {
  if (path == '/' || path == '/home') return DeepLinkRoute.home;
  if (path.startsWith('/product')) return DeepLinkRoute.productDetail;
  if (path.startsWith('/category')) return DeepLinkRoute.category;
  if (path.startsWith('/order')) return DeepLinkRoute.orderDetail;
  if (path == '/cart') return DeepLinkRoute.cart;
  if (path == '/checkout') return DeepLinkRoute.checkout;
  if (path == '/wallet') return DeepLinkRoute.wallet;
  if (path == '/notifications') return DeepLinkRoute.notifications;
  if (path == '/profile') return DeepLinkRoute.profile;
  if (path == '/settings') return DeepLinkRoute.settings;
  if (path == '/b2b-apply') return DeepLinkRoute.b2bApply;
  if (path == '/search') return DeepLinkRoute.search;
  if (path == '/wishlist') return DeepLinkRoute.wishlist;
  if (path == '/track-order') return DeepLinkRoute.trackOrder;
  return DeepLinkRoute.home;
}