import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import '../config/app_config.dart';
import '../storage/auth_storage.dart';

class ApiClient {
  late Dio dio;
  final String baseUrl;

  ApiClient({String? baseUrl}) : baseUrl = baseUrl ?? AppConfig.apiBaseUrl {
    dio = Dio(BaseOptions(
      baseUrl: this.baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
      sendTimeout: const Duration(seconds: 10),
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      validateStatus: (status) => status != null && status < 500,
    ));

    dio.interceptors.add(AuthInterceptor(this.baseUrl));
  }

  Future<Response> get(String path, {Map<String, dynamic>? queryParameters}) {
    return dio.get(path, queryParameters: queryParameters);
  }

  Future<Response> post(String path, {dynamic data}) {
    return dio.post(path, data: data);
  }

  Future<Response> patch(String path, {dynamic data}) {
    return dio.patch(path, data: data);
  }

  Future<Response> delete(String path, {dynamic data}) {
    return dio.delete(path, data: data);
  }
}

class AuthInterceptor extends Interceptor {
  final String baseUrl;

  AuthInterceptor(this.baseUrl);

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    AuthStorage.getAccessToken().then((token) {
      if (token != null && token.isNotEmpty) {
        options.headers['Authorization'] = 'Bearer $token';
      }
      handler.next(options);
    }).catchError((_) {
      handler.next(options);
    });
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    try {
      if (err.response?.statusCode == 401) {
        debugPrint('AuthInterceptor: 401 received, attempting token refresh...');
        final refreshed = await _tryRefreshToken();
        if (refreshed) {
          debugPrint('AuthInterceptor: Token refresh successful, retrying request');
          try {
            final retryResponse = await _retryRequest(err.requestOptions);
            return handler.resolve(retryResponse);
          } catch (e) {
            debugPrint('AuthInterceptor: Retry failed: $e');
            await AuthStorage.clearTokens();
          }
        } else {
          debugPrint('AuthInterceptor: Token refresh failed, clearing tokens');
          await AuthStorage.clearTokens();
        }
      }
      handler.next(err);
    } catch (e) {
      debugPrint('AuthInterceptor error: $e');
      handler.next(err);
    }
  }

  Future<bool> _tryRefreshToken() async {
    try {
      final refreshToken = await AuthStorage.getRefreshToken();
      if (refreshToken == null || refreshToken.isEmpty) {
        debugPrint('AuthInterceptor: No refresh token available');
        return false;
      }

      final dio = Dio(BaseOptions(
        baseUrl: baseUrl,
        validateStatus: (status) => status != null && status < 500,
      ));

      final response = await dio.post('/api/auth/refresh', data: {
        'refreshToken': refreshToken,
      });

      if (response.statusCode == 200 && response.data['success'] == true) {
        final data = response.data['data'] as Map<String, dynamic>;
        final newAccess = data['accessToken'] as String;
        await AuthStorage.setAccessToken(newAccess);
        if (data['refreshToken'] != null) {
          await AuthStorage.setRefreshToken(data['refreshToken'] as String);
        }
        return true;
      }
      debugPrint('AuthInterceptor: Refresh failed with status ${response.statusCode}');
      return false;
    } catch (e) {
      debugPrint('AuthInterceptor: Token refresh exception: $e');
      return false;
    }
  }

  Future<Response> _retryRequest(RequestOptions options) async {
    final dio = Dio(BaseOptions(
      baseUrl: baseUrl,
      validateStatus: (status) => status != null && status < 500,
    ));

    final token = await AuthStorage.getAccessToken();
    options.headers['Authorization'] = 'Bearer $token';

    return dio.fetch(options);
  }
}
