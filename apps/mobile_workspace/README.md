# Market Al Zaeem - Mobile App Development Guide

## Prerequisites

- Flutter SDK 3.4+
- Dart 3.4+
- Melos (`dart pub global activate melos`)
- Android Studio / Xcode
- Firebase project configured

## Getting Started

```bash
cd apps/mobile_workspace

# Bootstrap melos workspace
melos bootstrap

# Generate code (freezed, json_serializable, riverpod)
melos build_runner

# Run customer app
cd customer_app
flutter run

# Run admin app
cd admin_app
flutter run
```

## Core Package

The `core_package` contains shared code:

- **Models**: User, Product, Category, Cart, Order, Address, ApiResponse
- **Services**: AuthService, ProductService, CartService, OrderService
- **Network**: Dio-based ApiClient with auth interceptor & token refresh
- **Storage**: FlutterSecureStorage for tokens & user data
- **Theme**: AppTheme with RTL support, status colors
- **UI**: Reusable widgets, loading states, empty states

## Customer App Structure

```
customer_app/lib/
├── main.dart                    # App entry with Firebase init
├── features/
│   ├── auth/
│   │   ├── login_screen.dart
│   │   └── register_screen.dart
│   ├── home/
│   │   └── home_screen.dart     # Categories, featured products, search
│   ├── products/
│   │   ├── product_list_screen.dart
│   │   └── product_detail_screen.dart
│   ├── cart/
│   │   └── cart_screen.dart
│   ├── checkout/
│   │   └── checkout_screen.dart
│   ├── orders/
│   │   ├── orders_screen.dart
│   │   └── order_detail_screen.dart
│   ├── profile/
│   │   └── profile_screen.dart
│   ├── notifications/
│   │   └── notifications_screen.dart
│   └── b2b/
│       └── b2b_application_screen.dart
```

## Admin App Structure

```
admin_app/lib/
├── main.dart                    # App entry with FCM handler for ringtone
├── features/
│   ├── auth/
│   │   └── login_screen.dart
│   ├── orders/
│   │   ├── orders_screen.dart   # Tab-based order management
│   │   └── order_detail_screen.dart
│   ├── products/
│   │   └── products_screen.dart # Quick controls (toggle, stock update)
│   ├── inventory/
│   │   └── inventory_screen.dart
│   ├── notifications/
│   │   └── notifications_screen.dart
│   └── settings/
│       └── settings_screen.dart
```

## Notification System

The admin app uses Firebase Cloud Messaging with high-priority data messages:

1. Backend sends FCM data message on new order
2. Admin app receives foreground/background message
3. App triggers `flutter_local_notifications` with custom sound
4. Sound continues until admin acknowledges order
5. Android `@raw/cash_register` sound, iOS `cash_register.aiff`

## API Base URL

Update the base URL in `main.dart` for both apps:
```dart
ApiClient(baseUrl: 'https://marketalzaeem.com')
```
