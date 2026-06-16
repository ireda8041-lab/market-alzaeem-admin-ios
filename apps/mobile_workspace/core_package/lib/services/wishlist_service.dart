import '../models/product.dart';
import '../network/api_client.dart';

class WishlistService {
  final ApiClient _client;

  WishlistService(this._client);

  Future<List<Product>> getWishlist() async {
    final res = await _client.get('/api/wishlist');
    if (res.data['success'] != true) throw Exception('Failed to load wishlist');
    final wishlistData = res.data['data'] as Map<String, dynamic>?;
    final items = wishlistData?['wishlist'] as List?;
    if (items == null) return [];
    return items.map((e) {
      final productData = (e as Map<String, dynamic>)['product'];
      if (productData == null) return null;
      return Product.fromJson(productData as Map<String, dynamic>);
    }).whereType<Product>().toList();
  }

  Future<void> add(int productId) async {
    final res = await _client.post('/api/wishlist', data: {'productId': productId});
    if (res.data['success'] != true) throw Exception(res.data['message'] ?? 'Failed');
  }

  Future<void> remove(int productId) async {
    await _client.delete('/api/wishlist', data: {'productId': productId});
  }

  Future<bool> isInWishlist(int productId) async {
    try {
      final list = await getWishlist();
      return list.any((p) => p.id == productId);
    } catch (_) {
      return false;
    }
  }

  Future<void> toggle(int productId) async {
    final current = await getWishlist();
    if (current.any((p) => p.id == productId)) {
      await remove(productId);
    } else {
      await add(productId);
    }
  }
}
