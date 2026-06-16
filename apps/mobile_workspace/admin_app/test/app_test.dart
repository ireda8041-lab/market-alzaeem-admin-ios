import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:dio/dio.dart';
import 'package:core_package/core_package.dart';
import 'package:admin_app/main.dart';
import 'bootstrap.dart';

Widget createTestApp() {
  final mockDio = Dio(BaseOptions(baseUrl: 'http://localhost:3000'));
  mockDio.interceptors.add(InterceptorsWrapper(
    onRequest: (options, handler) {
      handler.reject(DioException(requestOptions: options, type: DioExceptionType.connectionError));
    },
  ));

  return ProviderScope(
    overrides: [
      apiClientProvider.overrideWith(
        (ref) => ApiClient()..dio = mockDio,
      ),
    ],
    child: const AdminApp(),
  );
}

void main() async {
  await setupTestEnvironment();
  testWidgets('Admin app builds successfully', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    expect(find.byType(MaterialApp), findsOneWidget);
    await tester.pumpAndSettle();
  });

  testWidgets('Admin app displays correct title', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    final MaterialApp materialApp = tester.widget(find.byType(MaterialApp));
    expect(materialApp.title, 'ماركت الزعيم - الإدارة');
    await tester.pumpAndSettle();
  });

  testWidgets('Admin app has RTL direction', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    final MaterialApp materialApp = tester.widget(find.byType(MaterialApp));
    expect(materialApp.locale?.languageCode, 'ar');
    await tester.pumpAndSettle();
  });

  testWidgets('Admin app has required routes', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    final MaterialApp materialApp = tester.widget(find.byType(MaterialApp));
    expect(materialApp.routes!.containsKey('/splash'), isTrue);
    expect(materialApp.routes!.containsKey('/login'), isTrue);
    expect(materialApp.routes!.containsKey('/home'), isTrue);
    expect(materialApp.routes!.containsKey('/new-orders'), isTrue);
    expect(materialApp.routes!.containsKey('/products'), isTrue);
    await tester.pumpAndSettle();
  });

  testWidgets('Admin app disables debug banner', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    final MaterialApp materialApp = tester.widget(find.byType(MaterialApp));
    expect(materialApp.debugShowCheckedModeBanner, false);
    await tester.pumpAndSettle();
  });

  testWidgets('Admin app uses ProviderScope', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    expect(find.byType(ProviderScope), findsOneWidget);
    await tester.pumpAndSettle();
  });
}
