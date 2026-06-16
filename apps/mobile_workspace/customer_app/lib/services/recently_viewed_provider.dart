import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

final recentlyViewedProvider = StateNotifierProvider<RecentlyViewedNotifier, List<int>>((ref) {
  return RecentlyViewedNotifier();
});

class RecentlyViewedNotifier extends StateNotifier<List<int>> {
  RecentlyViewedNotifier() : super([]);

  void addProduct(int productId) {
    state = [productId, ...state.where((id) => id != productId)].take(20).toList();
  }

  void removeProduct(int productId) {
    state = state.where((id) => id != productId).toList();
  }

  void clear() => state = [];
}

final recentlyViewedProductsProvider = FutureProvider.autoDispose<List<Product>>((ref) async {
  final ids = ref.watch(recentlyViewedProvider);
  if (ids.isEmpty) return [];
  final svc = ref.read(productServiceProvider);
  final results = await Future.wait(ids.map((id) async {
    try {
      return await svc.getProduct(id);
    } catch (_) {
      return null;
    }
  }));
  return results.whereType<Product>().toList();
});
