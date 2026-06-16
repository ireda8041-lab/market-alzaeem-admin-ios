import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:dio/dio.dart';
import 'package:core_package/core_package.dart';
import 'package:customer_app/main.dart';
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
    child: const CustomerApp(useNotificationHandler: false),
  );
}

void main() async {
  await setupTestEnvironment();
  testWidgets('App builds successfully', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    expect(find.byType(MaterialApp), findsOneWidget);
    await tester.pumpAndSettle();
  });

  testWidgets('App displays market title', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    final MaterialApp materialApp = tester.widget(find.byType(MaterialApp));
    expect(materialApp.title, 'ماركت الزعيم');
    await tester.pumpAndSettle();
  });

  testWidgets('App has RTL support', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    final MaterialApp materialApp = tester.widget(find.byType(MaterialApp));
    expect(materialApp.supportedLocales, isNotEmpty);
    expect(materialApp.supportedLocales.any((l) => l.languageCode == 'ar'), isTrue);
    expect(materialApp.supportedLocales.any((l) => l.languageCode == 'en'), isTrue);
    await tester.pumpAndSettle();
  });

  testWidgets('App has debug banner disabled', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    final MaterialApp materialApp = tester.widget(find.byType(MaterialApp));
    expect(materialApp.debugShowCheckedModeBanner, false);
    await tester.pumpAndSettle();
  });

  testWidgets('App has defined routes', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    final MaterialApp materialApp = tester.widget(find.byType(MaterialApp));
    expect(materialApp.routes, isNotEmpty);
    expect(materialApp.routes!.containsKey('/splash'), isTrue);
    expect(materialApp.routes!.containsKey('/login'), isTrue);
    expect(materialApp.routes!.containsKey('/home'), isTrue);
    expect(materialApp.routes!.containsKey('/cart'), isTrue);
    expect(materialApp.routes!.containsKey('/orders'), isTrue);
    await tester.pumpAndSettle();
  });

  testWidgets('App uses ProviderScope for state management', (WidgetTester tester) async {
    await tester.pumpWidget(createTestApp());
    expect(find.byType(ProviderScope), findsOneWidget);
    await tester.pumpAndSettle();
  });
}
