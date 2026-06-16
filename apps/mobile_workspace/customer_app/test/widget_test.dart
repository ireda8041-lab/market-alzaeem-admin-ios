import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:dio/dio.dart';
import 'package:core_package/core_package.dart';
import 'package:customer_app/main.dart';

void main() {
  testWidgets('App builds successfully', (WidgetTester tester) async {
    final mockDio = Dio(BaseOptions(baseUrl: 'http://localhost:3000'));
    mockDio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) {
        handler.reject(DioException(requestOptions: options, type: DioExceptionType.connectionError));
      },
    ));

    await tester.pumpWidget(ProviderScope(
      overrides: [
        apiClientProvider.overrideWith(
          (ref) => ApiClient()..dio = mockDio,
        ),
      ],
      child: const CustomerApp(useNotificationHandler: false),
    ));
    expect(find.byType(MaterialApp), findsOneWidget);
    await tester.pumpAndSettle();
  });
}
