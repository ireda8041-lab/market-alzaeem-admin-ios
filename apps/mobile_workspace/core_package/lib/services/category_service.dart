import '../network/api_client.dart';
import '../models/category.dart';

class CategoryService {
  final ApiClient _client;

  CategoryService(this._client);

  Future<List<Category>> getCategories() async {
    final response = await _client.get('/api/categories');
    if (response.data['success'] != true) {
      throw Exception('Failed to load categories');
    }
    final data = response.data['data'] as Map<String, dynamic>?;
    final list = data?['categories'] as List?;
    return list?.map((e) => Category.fromJson(e as Map<String, dynamic>)).toList() ?? [];
  }

  Future<List<Category>> getTopCategories({int limit = 6}) async {
    final response = await _client.get('/api/categories', queryParameters: {'limit': limit, 'sort': 'orderCount', 'order': 'desc'});
    if (response.data['success'] != true) {
      throw Exception('Failed to load top categories');
    }
    final data = response.data['data'] as Map<String, dynamic>?;
    final list = data?['categories'] as List?;
    return list?.map((e) => Category.fromJson(e as Map<String, dynamic>)).toList() ?? [];
  }
}
