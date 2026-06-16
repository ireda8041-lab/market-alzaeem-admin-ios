import '../models/product.dart';
import '../network/api_client.dart';

class ProductService {
  final ApiClient _client;

  ProductService(this._client);

  Future<({List<Product> products, int total, int totalPages})> getProducts({
    int page = 1,
    int limit = 20,
    int? categoryId,
    String? search,
    String sort = 'createdAt',
    String order = 'desc',
    bool? featured,
    bool? hasSpecialPrice,
  }) async {
    final queryParams = <String, dynamic>{
      'page': page,
      'limit': limit,
      if (categoryId != null) 'categoryId': categoryId,
      if (search != null && search.isNotEmpty) 'search': search,
      'sort': sort,
      'order': order,
      if (featured == true) 'featured': 'true',
      if (hasSpecialPrice == true) 'hasSpecialPrice': 'true',
    };

    final response = await _client.get('/api/products', queryParameters: queryParams);
    if (response.data['success'] != true) {
      throw Exception('Failed to load products');
    }

    final data = response.data['data'] as Map<String, dynamic>?;
    final products = (data?['products'] as List?)?.map((e) => Product.fromJson(e as Map<String, dynamic>)).toList() ?? [];

    final pagination = data?['pagination'];
    return (
      products: products,
      total: (pagination is Map) ? (pagination['total'] as int? ?? 0) : 0,
      totalPages: (pagination is Map) ? (pagination['totalPages'] as int? ?? 0) : 0,
    );
  }

  Future<Product> getProduct(dynamic idOrSlug) async {
    final response = await _client.get('/api/products/$idOrSlug');
    if (response.data['success'] != true) {
      throw Exception('Product not found');
    }
    final productResponse = response.data['data'] as Map<String, dynamic>?;
    final productData = productResponse?['product'];
    if (productData == null) throw Exception('Product not found');
    return Product.fromJson(productData as Map<String, dynamic>);
  }

  Future<List<Product>> getRecentlyViewed({int limit = 6}) async {
    try {
      final response = await _client.get('/api/products/recently-viewed', queryParameters: {'limit': limit});
      if (response.data['success'] == true) {
        final data = response.data['data'] as List?;
        return data?.map((e) => Product.fromJson(e as Map<String, dynamic>)).toList() ?? [];
      }
    } catch (_) {}
    return [];
  }

}
