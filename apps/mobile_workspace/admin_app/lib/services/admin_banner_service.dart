import 'package:core_package/core_package.dart';

class AdminBannerService {
  final ApiClient _client;

  AdminBannerService(this._client);

  Future<List<Map<String, dynamic>>> getBanners() async {
    final response = await _client.get('/api/admin/banners');
    if (response.data['success'] != true) {
      throw Exception('فشل تحميل البنرات');
    }
    final data = response.data['data'];
    final banners = data['banners'] as List? ?? [];
    return banners.cast<Map<String, dynamic>>();
  }

  Future<void> createBanner(Map<String, dynamic> data) async {
    final response = await _client.post('/api/admin/banners', data: data);
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل إضافة البنر');
    }
  }

  Future<void> updateBanner(int id, Map<String, dynamic> data) async {
    final response = await _client.patch('/api/admin/banners/$id', data: data);
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل تحديث البنر');
    }
  }

  Future<void> deleteBanner(int id) async {
    final response = await _client.delete('/api/admin/banners/$id');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل حذف البنر');
    }
  }

  Future<void> toggleBanner(int id, bool isActive) async {
    final response = await _client.patch('/api/admin/banners/$id/toggle', data: {
      'isActive': isActive,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل تغيير حالة البنر');
    }
  }

  Future<void> reorderBanners(List<int> ids) async {
    final response = await _client.post('/api/admin/banners/reorder', data: {
      'ids': ids,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل إعادة ترتيب البنرات');
    }
  }
}
