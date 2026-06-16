import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'product_screens.dart';

final recommendedProductsProvider = FutureProvider.autoDispose<List<Product>>((ref) async {
  final svc = ref.watch(productServiceProvider);
  final result = await svc.getProducts(page: 1, limit: 10, sort: 'orderCount', order: 'desc');
  return result.products;
});

final _frequentlyBoughtProvider = FutureProvider.autoDispose.family<List<Product>, int>((ref, productId) async {
  final client = ref.read(apiClientProvider);
  try {
    final res = await client.get('/api/products/$productId/frequently-bought');
    if (res.data['success'] == true) {
      final data = res.data['data'];
      final list = data['products'] as List?;
      if (list != null) {
        return list.map((e) => Product.fromJson(e as Map<String, dynamic>)).toList();
      }
    }
  } catch (_) {}
  return [];
});

class RecommendedProductsSection extends ConsumerWidget {
  const RecommendedProductsSection({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(recommendedProductsProvider);
    return async.when(
      loading: () => SizedBox(
        height: 260,
        child: ListView.builder(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          itemCount: 4,
          itemBuilder: (_, __) => const Padding(
            padding: EdgeInsets.only(left: 8),
            child: SizedBox(width: 160, child: ShimmerProductCard()),
          ),
        ),
      ),
      error: (_, __) => const SizedBox.shrink(),
      data: (products) {
        if (products.isEmpty) return const SizedBox.shrink();
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: Row(children: [
              Container(padding: const EdgeInsets.all(6), decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(6)),
                child: const Icon(Icons.recommend, color: Colors.red, size: 18)),
              const SizedBox(width: 8),
              const Text('منتجات قد تعجبك', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              const Spacer(),
              TextButton(
                onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ProductListScreen(sort: 'orderCount', order: 'desc', categoryName: 'منتجات قد تعجبك'))),
                child: const Text('عرض الكل', style: TextStyle(fontSize: 12)),
              ),
            ]),
          ),
          SizedBox(
            height: 260,
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              scrollDirection: Axis.horizontal,
              itemCount: products.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, i) => SizedBox(
                width: 160,
                child: GestureDetector(
                  onLongPress: () => showQuickView(context, ref, products[i]),
                  child: ProductCard(
                    product: products[i],
                    onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ProductDetailScreen(product: products[i]))),
                    onAddToCart: () => _addToCart(context, ref, products[i]),
                  ),
                ),
              ),
            ),
          ),
        ]);
      },
    );
  }

  static void _addToCart(BuildContext context, WidgetRef ref, Product product) async {
    try {
      await ref.read(cartServiceProvider).addToCart(product.id, 1);
      ref.read(cartRefreshProvider.notifier).state++;
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('تمت إضافة ${product.name}'), behavior: SnackBarBehavior.floating, duration: const Duration(seconds: 2)),
        );
      }
    } catch (_) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('فشل الإضافة للسلة'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }

  static void showQuickView(BuildContext context, WidgetRef ref, Product product) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => QuickViewSheet(product: product),
    );
  }
}

class QuickViewSheet extends ConsumerWidget {
  final Product product;

  const QuickViewSheet({super.key, required this.product});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    return DraggableScrollableSheet(
      initialChildSize: 0.7,
      minChildSize: 0.4,
      maxChildSize: 0.9,
      expand: false,
      builder: (_, scrollCtrl) => SingleChildScrollView(
        controller: scrollCtrl,
        child: Padding(
          padding: EdgeInsets.only(
            left: 16, right: 16, top: 12,
            bottom: MediaQuery.of(context).viewInsets.bottom + 16,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(width: 40, height: 4, decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2))),
              ),
              const SizedBox(height: 16),
              ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: CachedNetworkImage(
                  imageUrl: product.imageUrl ?? '',
                  height: 200, width: double.infinity, fit: BoxFit.cover,
                  placeholder: (_, __) => Container(height: 200, color: Colors.grey.shade100),
                  errorWidget: (_, __, ___) => Container(height: 200, color: Colors.grey.shade100, child: const Icon(Icons.image, size: 48, color: Colors.grey)),
                ),
              ),
              const SizedBox(height: 16),
              Text(product.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              if (product.averageRating != null)
                Row(children: [
                  _StarRow(rating: product.averageRating!, size: 16),
                  const SizedBox(width: 6),
                  Text('${product.averageRating!.toStringAsFixed(1)}', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.amber.shade700)),
                  const SizedBox(width: 4),
                  Text('(${product.reviewCount} تقييم)', style: TextStyle(fontSize: 12, color: Colors.grey.shade500)),
                ]),
              const SizedBox(height: 12),
              Text(product.formattedPrice, style: TextStyle(color: theme.primaryColor, fontSize: 22, fontWeight: FontWeight.bold)),
              if (product.wholesalePrice != null) ...[
                const SizedBox(height: 4),
                Text('الجملة: ${product.formattedWholesale}', style: TextStyle(color: theme.primaryColor.withValues(alpha: 0.7), fontWeight: FontWeight.w600)),
              ],
              if (product.shortDescription != null) ...[
                const SizedBox(height: 12),
                Text(product.shortDescription!, style: TextStyle(color: Colors.grey.shade600, fontSize: 14)),
              ],
              const SizedBox(height: 20),
              if (product.description != null && product.description!.isNotEmpty) ...[
                Text('الوصف', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: Colors.grey.shade800)),
                const SizedBox(height: 4),
                Text(product.description!, style: TextStyle(fontSize: 13, height: 1.5, color: Colors.grey.shade600), maxLines: 5, overflow: TextOverflow.ellipsis),
                const SizedBox(height: 12),
              ],
              Row(children: [
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: () {
                      Navigator.of(context).pop();
                      _addToCart(context, ref, product);
                    },
                    icon: const Icon(Icons.shopping_cart),
                    label: const Text('أضف للسلة'),
                    style: ElevatedButton.styleFrom(backgroundColor: Colors.green.shade700, foregroundColor: Colors.white),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () {
                      Navigator.of(context).pop();
                      Navigator.of(context).push(MaterialPageRoute(builder: (_) => ProductDetailScreen(product: product)));
                    },
                    icon: const Icon(Icons.visibility),
                    label: const Text('عرض التفاصيل'),
                  ),
                ),
              ]),
            ],
          ),
        ),
      ),
    );
  }

  void _addToCart(BuildContext context, WidgetRef ref, Product product) async {
    try {
      await ref.read(cartServiceProvider).addToCart(product.id, 1);
      ref.read(cartRefreshProvider.notifier).state++;
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('تمت إضافة ${product.name}'), behavior: SnackBarBehavior.floating),
        );
      }
    } catch (_) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('فشل الإضافة للسلة'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }
}

class FrequentlyBoughtSection extends ConsumerWidget {
  final int productId;

  const FrequentlyBoughtSection({super.key, required this.productId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(_frequentlyBoughtProvider(productId));
    return async.when(
      loading: () => const SizedBox.shrink(),
      error: (_, __) => const SizedBox.shrink(),
      data: (products) {
        if (products.isEmpty) return const SizedBox.shrink();
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Divider(height: 1),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(children: [
              Container(padding: const EdgeInsets.all(6), decoration: BoxDecoration(color: Colors.blue.shade50, borderRadius: BorderRadius.circular(6)),
                child: const Icon(Icons.shopping_bag, color: Colors.blue, size: 18)),
              const SizedBox(width: 8),
              const Text('يتم شراؤها معاً غالباً', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            ]),
          ),
          const SizedBox(height: 8),
          SizedBox(
            height: 220,
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              scrollDirection: Axis.horizontal,
              itemCount: products.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, i) => SizedBox(
                width: 150,
                child: GestureDetector(
                  onLongPress: () => RecommendedProductsSection.showQuickView(context, ref, products[i]),
                  child: ProductCard(
                    product: products[i],
                    showAddButton: false,
                    onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ProductDetailScreen(product: products[i]))),
                    onAddToCart: () => _addToCart(context, ref, products[i]),
                  ),
                ),
              ),
            ),
          ),
        ]);
      },
    );
  }

  static void _addToCart(BuildContext context, WidgetRef ref, Product product) async {
    try {
      await ref.read(cartServiceProvider).addToCart(product.id, 1);
      ref.read(cartRefreshProvider.notifier).state++;
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('تمت إضافة ${product.name}'), behavior: SnackBarBehavior.floating),
        );
      }
    } catch (_) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('فشل الإضافة للسلة'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }
}

class _StarRow extends StatelessWidget {
  final double rating;
  final double size;

  const _StarRow({required this.rating, this.size = 16});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(5, (i) {
        final filled = i < rating.floor();
        final half = !filled && i == rating.floor() && rating - i >= 0.5;
        return Icon(
          half ? Icons.star_half : (filled ? Icons.star : Icons.star_border),
          size: size,
          color: filled || half ? Colors.amber : Colors.grey.shade300,
        );
      }),
    );
  }
}


