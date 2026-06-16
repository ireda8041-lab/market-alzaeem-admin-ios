import 'package:flutter_test/flutter_test.dart';
import 'package:dio/dio.dart';
import 'package:core_package/core_package.dart';

class MockDio {
  final Map<String, dynamic> _responses = {};
  DioException? _error;
  List<Map<String, dynamic>> _callHistory = [];

  void setResponse(String path, {Map<String, dynamic>? data, int statusCode = 200}) {
    _responses[path] = {
      'data': data ?? {'success': true, 'data': {}},
      'statusCode': statusCode,
    };
  }

  void setError(DioException error) {
    _error = error;
  }

  Map<String, dynamic>? lastCall() => _callHistory.isNotEmpty ? _callHistory.last : null;

  Dio createDio() {
    final dio = Dio(BaseOptions(baseUrl: 'http://localhost:3000'));
    dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) {
        _callHistory.add({'path': options.path, 'method': options.method, 'data': options.data});
        final response = _responses[options.path];
        if (_error != null) {
          handler.reject(_error!);
        } else if (response != null) {
          handler.resolve(Response(
            requestOptions: options,
            data: response['data'],
            statusCode: response['statusCode'],
          ));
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

  group('AuthService', () {
    test('login returns user and accessToken on success', () async {
      final mock = MockDio();
      mock.setResponse('/api/auth/login', data: {
        'success': true,
        'data': {
          'user': {'id': 1, 'name': 'Test', 'phone': '01000000000', 'role': 'CUSTOMER', 'customerType': 'RETAIL'},
          'accessToken': 'test-token',
          'refreshToken': 'test-refresh',
        },
      });

      final client = ApiClient()..dio = mock.createDio();
      final authService = AuthService(client);

      final result = await authService.login('01000000000', 'password123');
      expect(result.user.name, 'Test');
      expect(result.accessToken, 'test-token');
    });

    test('login throws on failure', () async {
      final mock = MockDio();
      mock.setResponse('/api/auth/login', data: {
        'success': false,
        'message': 'Invalid credentials',
      });

      final client = ApiClient()..dio = mock.createDio();
      final authService = AuthService(client);

      expect(
        () => authService.login('01000000000', 'wrong'),
        throwsException,
      );
    });
  });

  group('ProductService', () {
    test('getProducts returns paginated products', () async {
      final mock = MockDio();
      mock.setResponse('/api/products', data: {
        'success': true,
        'data': {
          'products': [
            {'id': 1, 'name': 'Product 1', 'price': 100, 'slug': 'product-1', 'stock': 50, 'categoryId': 1},
            {'id': 2, 'name': 'Product 2', 'price': 200, 'slug': 'product-2', 'stock': 30, 'categoryId': 1},
          ],
          'pagination': {'page': 1, 'limit': 20, 'total': 2, 'totalPages': 1},
        },
      });

      final client = ApiClient()..dio = mock.createDio();
      final service = ProductService(client);

      final result = await service.getProducts(page: 1, limit: 20);
      expect(result.products.length, 2);
      expect(result.products[0].name, 'Product 1');
    });
  });

  group('CategoryService', () {
    test('getCategories returns category list', () async {
      final mock = MockDio();
      mock.setResponse('/api/categories', data: {
        'success': true,
        'data': {
          'categories': [
            {'id': 1, 'name': 'Dairy', 'slug': 'dairy', 'productCount': 10},
            {'id': 2, 'name': 'Bakery', 'slug': 'bakery', 'productCount': 5},
          ],
        },
      });

      final client = ApiClient()..dio = mock.createDio();
      final service = CategoryService(client);

      final categories = await service.getCategories();
      expect(categories.length, 2);
      expect(categories[0].name, 'Dairy');
    });
  });

  group('OrderService', () {
    test('getMyOrders returns paginated orders', () async {
      final mock = MockDio();
      mock.setResponse('/api/orders/my', data: {
        'success': true,
        'data': {
          'orders': [
            {'id': 1, 'orderNumber': 'ORD-001', 'totalAmount': 200, 'subtotal': 180, 'status': 'PENDING', 'paymentStatus': 'UNPAID', 'paymentMethod': 'COD', 'addressToShip': 'Cairo', 'userId': 1, 'createdAt': '2025-01-01T00:00:00Z', 'updatedAt': '2025-01-01T00:00:00Z', 'items': []},
          ],
          'pagination': {'page': 1, 'limit': 10, 'total': 1, 'totalPages': 1},
        },
      });

      final client = ApiClient()..dio = mock.createDio();
      final service = OrderService(client);

      final result = await service.getMyOrders(page: 1, limit: 10);
      expect(result.orders.length, 1);
      expect(result.orders[0].orderNumber, 'ORD-001');
      expect(result.total, 1);
    });
  });
}
