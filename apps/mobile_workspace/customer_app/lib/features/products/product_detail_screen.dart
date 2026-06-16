import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:intl/intl.dart';
import '../../services/recently_viewed_provider.dart';

class ProductDetailScreen extends ConsumerStatefulWidget {
  final int productId;
  const ProductDetailScreen({super.key, required this.productId});

  @override
  ConsumerState<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

final _cartItemCountProvider = FutureProvider.autoDispose<int>((ref) async {
  final result = await ref.read(cartServiceProvider).getCart();
  return result.itemCount;
});

class _ProductDetailScreenState extends ConsumerState<ProductDetailScreen> {
  int _currentImageIndex = 0;
  int _quantity = 1;
  String? _selectedVariant;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final productAsync = ref.watch(productDetailProvider(widget.productId));

    return Scaffold(
      body: productAsync.when(
        loading: () => _buildShimmer(theme),
        error: (e, _) => Center(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Icon(Icons.error_outline, size: 64, color: theme.colorScheme.error),
            const SizedBox(height: 16),
            Text('فشل تحميل المنتج', style: theme.textTheme.titleMedium),
            const SizedBox(height: 8),
            ElevatedButton(onPressed: () => ref.invalidate(productDetailProvider(widget.productId)), child: const Text('إعادة المحاولة')),
          ]),
        ),
        data: (product) {
          if (product == null) {
            return const Center(child: Text('المنتج غير موجود'));
          }
          ref.read(recentlyViewedProvider.notifier).addProduct(product.id);
          return _buildContent(product, theme);
        },
      ),
      bottomNavigationBar: _buildBottomBar(productAsync.valueOrNull),
    );
  }

  Widget _buildShimmer(ThemeData theme) {
    return SingleChildScrollView(
      child: Column(children: [
        Container(height: 300, color: theme.colorScheme.onSurface.withValues(alpha: 0.05)),
        Padding(
          padding: const EdgeInsets.all(16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Container(height: 24, width: 200, decoration: BoxDecoration(color: Colors.grey.shade200, borderRadius: BorderRadius.circular(4))),
            const SizedBox(height: 12),
            Container(height: 20, width: 120, decoration: BoxDecoration(color: Colors.grey.shade200, borderRadius: BorderRadius.circular(4))),
            const SizedBox(height: 16),
            Container(height: 16, width: double.infinity, decoration: BoxDecoration(color: Colors.grey.shade200, borderRadius: BorderRadius.circular(4))),
            const SizedBox(height: 8),
            Container(height: 16, width: double.infinity, decoration: BoxDecoration(color: Colors.grey.shade200, borderRadius: BorderRadius.circular(4))),
            const SizedBox(height: 8),
            Container(height: 16, width: 150, decoration: BoxDecoration(color: Colors.grey.shade200, borderRadius: BorderRadius.circular(4))),
          ]),
        ),
      ]),
    );
  }

  Widget _buildContent(Product product, ThemeData theme) {
    final images = product.images.isNotEmpty 
        ? product.images 
        : (product.imageUrl != null ? <String>[product.imageUrl!] : <String>[]);
    final fmt = NumberFormat('#,##0.00', 'ar');
    final effectivePrice = product.hasSpecialPrice ? product.specialPrice! : product.price;
    final hasDiscount = product.hasSpecialPrice && product.discountPercent != null && product.discountPercent! > 0;

    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(productDetailProvider(widget.productId)),
      child: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 320,
            pinned: true,
            flexibleSpace: FlexibleSpaceBar(
              background: _buildImageGallery(images, theme),
            ),
            leading: IconButton(
              icon: const Icon(Icons.arrow_back_rounded),
              onPressed: () => Navigator.pop(context),
            ),
              actions: [
                IconButton(
                  icon: const Icon(Icons.favorite_border),
                  onPressed: () => _toggleWishlist(product),
                ),
                Consumer(builder: (_, ref2, __) {
                  final count = ref2.watch(_cartItemCountProvider);
                  return Stack(children: [
                    IconButton(icon: const Icon(Icons.shopping_cart_outlined), onPressed: () => Navigator.pushNamed(context, '/cart')),
                    if ((count.valueOrNull ?? 0) > 0)
                      Positioned(right: 4, top: 4, child: Container(
                        padding: const EdgeInsets.all(4),
                        decoration: const BoxDecoration(color: Colors.red, shape: BoxShape.circle),
                        child: Text('${count.valueOrNull ?? 0}', style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                      )),
                  ]);
                }),
              ],
          ),
          SliverToBoxAdapter(child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(product.name, style: theme.textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
                  if (product.categoryName != null) ...[
                    const SizedBox(height: 4),
                    GestureDetector(
                      onTap: () {},
                      child: Text(product.categoryName!, style: TextStyle(color: theme.colorScheme.primary, fontSize: 13)),
                    ),
                  ],
                ])),
                if (product.averageRating != null)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(color: Colors.amber.shade50, borderRadius: BorderRadius.circular(8)),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(Icons.star, size: 16, color: Colors.amber),
                      const SizedBox(width: 4),
                      Text('${product.averageRating!.toStringAsFixed(1)} (${product.reviewCount})', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                    ]),
                  ),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Text('${fmt.format(effectivePrice)} ج.م', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: theme.colorScheme.primary)),
                if (hasDiscount) ...[
                  const SizedBox(width: 8),
                  Text('${fmt.format(product.price)} ج.م', style: TextStyle(fontSize: 14, color: Colors.grey.shade500, decoration: TextDecoration.lineThrough)),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(4)),
                    child: Text('-${product.discountPercent}%', style: TextStyle(color: Colors.red.shade700, fontSize: 12, fontWeight: FontWeight.bold)),
                  ),
                ],
              ]),
              if (product.wholesalePrice != null) ...[
                const SizedBox(height: 4),
                Text('الجملة: ${fmt.format(product.wholesalePrice!)} ج.م', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
              ],
              if (product.stock > 0) ...[
                const SizedBox(height: 16),
                Row(children: [
                  Icon(Icons.inventory_2_outlined, size: 16, color: Colors.green),
                  const SizedBox(width: 6),
                  Text('متوفر - ${product.stock} قطعة', style: TextStyle(color: Colors.green.shade700, fontWeight: FontWeight.w500)),
                ]),
              ] else ...[
                const SizedBox(height: 16),
                Row(children: [
                  Icon(Icons.inventory_2_outlined, size: 16, color: Colors.red),
                  const SizedBox(width: 6),
                  Text('غير متوفر', style: TextStyle(color: Colors.red.shade700, fontWeight: FontWeight.w500)),
                ]),
              ],

              if (product.variants.isNotEmpty) ...[
                const SizedBox(height: 20),
                Text('الخيارات المتاحة', style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                Wrap(spacing: 8, runSpacing: 8, children: product.variants.map((v) {
                  final val = v.value ?? '';
                  return ChoiceChip(
                    label: Text(val),
                    selected: _selectedVariant == val,
                    onSelected: (sel) => setState(() => _selectedVariant = sel ? val : null),
                  );
                }).toList()),
              ],

              if (product.shortDescription != null) ...[
                const SizedBox(height: 20),
                Text(product.shortDescription!, style: TextStyle(color: Colors.grey.shade600, height: 1.5)),
              ],

              if (product.description != null) ...[
                const SizedBox(height: 12),
              ],

              const SizedBox(height: 80),
            ]),
          )),
        ],
      ),
    );
  }

  Widget _buildImageGallery(List<String> images, ThemeData theme) {
    if (images.isEmpty) {
      return Container(color: Colors.grey.shade100, child: const Center(child: Icon(Icons.image, size: 80, color: Colors.grey)));
    }
    return Column(children: [
      Expanded(
        child: PageView.builder(
          onPageChanged: (i) => setState(() => _currentImageIndex = i),
          itemCount: images.length,
          itemBuilder: (_, i) => CachedNetworkImage(
            imageUrl: images[i],
            fit: BoxFit.cover,
            placeholder: (_, __) => Container(color: Colors.grey.shade100, child: const Center(child: CircularProgressIndicator(strokeWidth: 2))),
            errorWidget: (_, __, ___) => Container(color: Colors.grey.shade100, child: const Icon(Icons.broken_image, size: 60, color: Colors.grey)),
          ),
        ),
      ),
      if (images.length > 1)
        Container(
          height: 60,
          color: Colors.black.withValues(alpha: 0.05),
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
            itemCount: images.length,
            itemBuilder: (_, i) => GestureDetector(
              onTap: () => setState(() => _currentImageIndex = i),
              child: Container(
                width: 48, height: 48,
                margin: const EdgeInsets.symmetric(horizontal: 4),
                decoration: BoxDecoration(
                  border: Border.all(color: _currentImageIndex == i ? theme.colorScheme.primary : Colors.transparent, width: 2),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: CachedNetworkImage(imageUrl: images[i], fit: BoxFit.cover),
                ),
              ),
            ),
          ),
        ),
    ]);
  }

  Widget _buildBottomBar(Product? product) {
    if (product == null) return const SizedBox.shrink();
    final theme = Theme.of(context);
    final fmt = NumberFormat('#,##0.00', 'ar');
    final effectivePrice = product.hasSpecialPrice ? product.specialPrice! : product.price;
    final total = effectivePrice * _quantity;
    final stock = product.stock;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.08), blurRadius: 8, offset: const Offset(0, -2))],
      ),
      child: SafeArea(
        child: Row(children: [
          Container(
            decoration: BoxDecoration(border: Border.all(color: Colors.grey.shade300), borderRadius: BorderRadius.circular(8)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              _QuantityButton(icon: Icons.remove, onTap: () { if (_quantity > 1) setState(() => _quantity--); }),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Text('$_quantity', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              ),
              _QuantityButton(icon: Icons.add, onTap: () { if (stock < 1 || _quantity < stock) setState(() => _quantity++); }),
            ]),
          ),
          const SizedBox(width: 16),
          Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
            Text('المجموع', style: TextStyle(color: Colors.grey.shade600, fontSize: 11)),
            Text('${fmt.format(total)} ج.م', style: TextStyle(fontWeight: FontWeight.bold, color: theme.colorScheme.primary, fontSize: 16)),
          ]),
          const Spacer(),
          FilledButton.icon(
            onPressed: () => _addToCart(product),
            icon: const Icon(Icons.add_shopping_cart),
            label: const Text('أضف للسلة'),
            style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14)),
          ),
        ]),
      ),
    );
  }

  void _toggleWishlist(Product product) async {
    try {
      await ref.read(wishlistServiceProvider).toggle(product.id);
      ref.invalidate(wishlistProvider);
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم تحديث المفضلة'), duration: Duration(seconds: 1)));
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('فشل: $e')));
    }
  }

  void _addToCart(Product product) async {
    try {
      await ref.read(cartServiceProvider).addToCart(
        product.id,
        _quantity,
      );
      ref.invalidate(_cartItemCountProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تمت الإضافة للسلة'), duration: Duration(seconds: 2)));
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('فشل: $e')));
    }
  }
}

class _QuantityButton extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  const _QuantityButton({required this.icon, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        child: Icon(icon, size: 18),
      ),
    );
  }
}

final productDetailProvider = FutureProvider.autoDispose.family<Product?, int>((ref, id) async {
  final svc = ref.read(productServiceProvider);
  return svc.getProduct(id);
});
