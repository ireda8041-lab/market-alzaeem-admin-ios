import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

final _wishlistProvider = FutureProvider.autoDispose<List<Product>>((ref) {
  return ref.watch(wishlistServiceProvider).getWishlist();
});

class WishlistScreen extends ConsumerWidget {
  const WishlistScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final wishlistAsync = ref.watch(_wishlistProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: Text('المفضلة')),
      body: wishlistAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Icon(Icons.favorite_border, size: 64, color: theme.colorScheme.onSurface.withValues(alpha: 0.2)),
            const SizedBox(height: 16),
            Text('خطأ في تحميل المفضلة', style: TextStyle(color: Colors.grey.shade600)),
            const SizedBox(height: 16),
            ElevatedButton.icon(onPressed: () => ref.invalidate(_wishlistProvider), icon: const Icon(Icons.refresh), label: const Text('إعادة المحاولة')),
          ]),
        ),
        data: (items) {
          if (items.isEmpty) {
            return Center(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                Icon(Icons.favorite_border, size: 64, color: theme.colorScheme.onSurface.withValues(alpha: 0.2)),
                const SizedBox(height: 16),
                Text('المفضلة فاضية', style: theme.textTheme.titleMedium?.copyWith(color: theme.colorScheme.onSurface.withValues(alpha: 0.5))),
                const SizedBox(height: 8),
                Text('أضف منتجات للمفضلة عشان ترجع ليها بسرعة', style: theme.textTheme.bodySmall?.copyWith(color: theme.colorScheme.onSurface.withValues(alpha: 0.4))),
              ]),
            );
          }

          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(_wishlistProvider),
            child: ListView.builder(
              padding: const EdgeInsets.all(12),
              itemCount: items.length,
              itemBuilder: (_, i) {
                final p = items[i];
                return Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    leading: Container(width: 56, height: 56, decoration: BoxDecoration(borderRadius: BorderRadius.circular(8), color: Colors.grey.shade100),
                      child: p.imageUrl != null ? ClipRRect(borderRadius: BorderRadius.circular(8), child: CachedNetworkImage(imageUrl: p.imageUrl!, fit: BoxFit.cover)) : Icon(Icons.image, color: Colors.grey.shade400)),
                    title: Text(p.name, maxLines: 1, overflow: TextOverflow.ellipsis, textDirection: TextDirection.rtl),
                    subtitle: Text(p.formattedPrice, style: TextStyle(color: theme.colorScheme.primary)),
                    trailing: Row(mainAxisSize: MainAxisSize.min, children: [
                      IconButton(
                        icon: const Icon(Icons.shopping_cart_outlined),
                        onPressed: () async {
                          try {
                            await ref.read(cartServiceProvider).addToCart(p.id, 1);
                            ref.read(cartRefreshProvider.notifier).state++;
                            if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('تمت إضافة ${p.name} للسلة'), behavior: SnackBarBehavior.floating, duration: const Duration(seconds: 2)));
                          } catch (_) {
                            if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('فشل الإضافة'), behavior: SnackBarBehavior.floating));
                          }
                        },
                      ),
                      IconButton(
                        icon: const Icon(Icons.favorite, color: Colors.red),
                        onPressed: () async {
                          await ref.read(wishlistServiceProvider).remove(p.id);
                          ref.invalidate(_wishlistProvider);
                        },
                      ),
                    ]),
                  ),
                );
              },
            ),
          );
        },
      ),
    );
  }
}
