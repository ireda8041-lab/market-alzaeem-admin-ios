import 'package:flutter_test/flutter_test.dart';
import 'package:dio/dio.dart';
import 'package:core_package/network/api_client.dart';

class MockDioHttp {
  final List<RequestOptions> _requests = [];
  Map<String, Response> _responses = {};
  DioException? _error;

  void onGet(String path, {Map<String, dynamic>? data, int statusCode = 200}) {
    _responses['GET:$path'] = Response(
      requestOptions: RequestOptions(path: path),
      data: data ?? {'success': true, 'data': {}},
      statusCode: statusCode,
    );
  }

  void onPost(String path, {Map<String, dynamic>? data, int statusCode = 200}) {
    _responses['POST:$path'] = Response(
      requestOptions: RequestOptions(path: path),
      data: data ?? {'success': true, 'data': {}},
      statusCode: statusCode,
    );
  }

  void throwOn(String method, String path, DioException error) {
    _error = error;
  }

  RequestOptions? lastRequest() => _requests.isNotEmpty ? _requests.last : null;

  Dio createDio() {
    final dio = Dio(BaseOptions(baseUrl: 'http://localhost:3000'));
    dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) {
        _requests.add(options);
        final key = '${options.method.toUpperCase()}:${options.path}';
        final response = _responses[key];
        if (_error != null && _error!.requestOptions.path == options.path) {
          handler.reject(_error!);
        } else if (response != null) {
          handler.resolve(response);
        } else {
          handler.resolve(Response(
            requestOptions: options,
            data: {'success': true, 'data': {}},
            statusCode: 200,
          ));
        }
      },
    ));
    return dio;
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('ApiClient GET', () {
    test('builds correct URL and returns response data', () async {
      final mock = MockDioHttp();
      final responseData = {'success': true, 'data': {'key': 'value'}};
      mock.onGet('/api/test', data: responseData);

      final client = ApiClient(baseUrl: 'http://localhost:3000')
        ..dio = mock.createDio();

      final response = await client.get('/api/test');
      expect(response.data, responseData);
      expect(response.statusCode, 200);

      final req = mock.lastRequest();
      expect(req?.path, '/api/test');
      expect(req?.method, 'GET');
    });

    test('passes query parameters', () async {
      final mock = MockDioHttp();
      mock.onGet('/api/products', data: {'success': true, 'data': []});

      final client = ApiClient(baseUrl: 'http://localhost:3000')
        ..dio = mock.createDio();

      await client.get('/api/products', queryParameters: {
        'page': 1,
        'limit': 20,
        'search': 'test',
      });

      final req = mock.lastRequest();
      expect(req?.queryParameters['page'], 1);
      expect(req?.queryParameters['limit'], 20);
      expect(req?.queryParameters['search'], 'test');
    });
  });

  group('ApiClient POST', () {
    test('sends body correctly', () async {
      final mock = MockDioHttp();
      final body = {'name': 'Test', 'price': 100};
      mock.onPost('/api/products', data: {'success': true, 'data': body});

      final client = ApiClient(baseUrl: 'http://localhost:3000')
        ..dio = mock.createDio();

      final response = await client.post('/api/products', data: body);
      expect(response.statusCode, 200);

      final req = mock.lastRequest();
      expect(req?.path, '/api/products');
      expect(req?.method, 'POST');
      expect(req?.data, body);
    });
  });

  group('ApiClient PATCH', () {
    test('sends data correctly', () async {
      final mock = MockDioHttp();
      mock.onPost('/api/items/1', data: {'success': true});

      final client = ApiClient(baseUrl: 'http://localhost:3000')
        ..dio = mock.createDio();

      final response = await client.patch('/api/items/1', data: {'name': 'Updated'});
      expect(response.statusCode, 200);

      final req = mock.lastRequest();
      expect(req?.method, 'PATCH');
    });
  });

  group('ApiClient DELETE', () {
    test('sends delete request', () async {
      final mock = MockDioHttp();
      final client = ApiClient(baseUrl: 'http://localhost:3000')
        ..dio = mock.createDio();

      await client.delete('/api/items/1');
      final req = mock.lastRequest();
      expect(req?.path, '/api/items/1');
      expect(req?.method, 'DELETE');
    });
  });

  group('ApiClient error handling', () {
    test('throws DioException on network error', () async {
      final mock = MockDioHttp();
      final error = DioException(
        requestOptions: RequestOptions(path: '/api/test'),
        type: DioExceptionType.connectionTimeout,
        message: 'Connection timed out',
      );
      mock.throwOn('GET', '/api/test', error);

      final client = ApiClient(baseUrl: 'http://localhost:3000')
        ..dio = mock.createDio();

      expect(
        () => client.get('/api/test'),
        throwsA(isA<DioException>()),
      );
    });

    test('returns error response for 4xx status codes', () async {
      final mock = MockDioHttp();
      mock.onGet('/api/not-found', data: {
        'success': false,
        'message': 'Not found',
      }, statusCode: 404);

      final client = ApiClient(baseUrl: 'http://localhost:3000')
        ..dio = mock.createDio();

      final response = await client.get('/api/not-found');
      expect(response.statusCode, 404);
      expect(response.data['success'], isFalse);
    });
  });

  group('ApiClient default headers', () {
    test('sets Content-Type and Accept headers', () {
      final client = ApiClient(baseUrl: 'http://localhost:3000');
      expect(client.dio.options.headers['Content-Type'], 'application/json');
      expect(client.dio.options.headers['Accept'], 'application/json');
    });

    test('sets timeouts', () {
      final client = ApiClient(baseUrl: 'http://localhost:3000');
      expect(client.dio.options.connectTimeout, const Duration(seconds: 10));
      expect(client.dio.options.receiveTimeout, const Duration(seconds: 10));
      expect(client.dio.options.sendTimeout, const Duration(seconds: 10));
    });
  });
}
