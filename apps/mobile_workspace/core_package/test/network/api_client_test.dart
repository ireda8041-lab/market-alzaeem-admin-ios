import 'package:flutter_test/flutter_test.dart';
import 'package:dio/dio.dart';
import 'package:core_package/network/api_client.dart';
import 'package:core_package/storage/auth_storage.dart';

Dio _buildDio({required List<Interceptor> interceptors}) {
  final dio = Dio(BaseOptions(baseUrl: 'http://localhost:3000'));
  dio.interceptors.addAll(interceptors);
  return dio;
}

DioException _makeError(int statusCode, RequestOptions options) {
  return DioException(
    requestOptions: options,
    response: Response(
      requestOptions: options,
      statusCode: statusCode,
      data: {'message': 'error $statusCode'},
    ),
    type: DioExceptionType.badResponse,
  );
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('AuthInterceptor constructor', () {
    test('stores baseUrl correctly', () {
      expect(AuthInterceptor('https://api.example.com').baseUrl, 'https://api.example.com');
    });
  });

  group('AuthInterceptor in Dio chain', () {
    setUp(() async {
      await AuthStorage.clearTokens();
    });

    group('onRequest', () {
      test('passes request to next interceptor when no token', () async {
        final passed = <bool>[];

        final dio = _buildDio(interceptors: [
          AuthInterceptor('http://localhost:3000'),
          InterceptorsWrapper(
            onRequest: (options, handler) {
              passed.add(true);
              handler.resolve(Response(requestOptions: options, data: {'ok': true}, statusCode: 200));
            },
          ),
        ]);

        await dio.get('/api/test');
        expect(passed, [true]);
      });
    });

    group('onError', () {
      test('passes non-401 error through chain', () async {
        final dio = _buildDio(interceptors: [
          AuthInterceptor('http://localhost:3000'),
          InterceptorsWrapper(
            onRequest: (options, handler) {
              handler.reject(_makeError(500, options));
            },
          ),
        ]);

        try {
          await dio.get('/api/test');
          fail('Should have thrown');
        } catch (e) {
          expect(e, isA<DioException>());
          expect((e as DioException).response?.statusCode, 500);
        }
      });

      test('handles 401 error without crashing', () async {
        final dio = _buildDio(interceptors: [
          AuthInterceptor('http://localhost:3000'),
          InterceptorsWrapper(
            onRequest: (options, handler) {
              handler.reject(_makeError(401, options));
            },
          ),
        ]);

        try {
          await dio.get('/api/test');
          fail('Should have thrown');
        } catch (e) {
          expect(e, isA<DioException>());
        }
      });
    });
  });
}
