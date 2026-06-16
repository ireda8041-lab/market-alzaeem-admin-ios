import '../models/banner.dart';
import '../network/api_client.dart';

class BannerService {
  final ApiClient _client;

  BannerService(this._client);

  Future<List<Banner>> getActiveBanners() async {
    final response = await _client.get('/api/banners/active');
    if (response.data['success'] != true) {
      throw Exception('Failed to load banners');
    }

    final data = response.data['data'] as List?;
    return data?.map((e) => Banner.fromJson(e as Map<String, dynamic>)).toList() ?? [];
  }
}