import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import '../../services/recently_viewed_provider.dart';
import 'reviews_screen.dart';
import 'add_review_screen.dart';
import 'recommended_products_screen.dart';

final _homeProductsProvider = FutureProvider.autoDispose<({List<Product> latest, List<Product> featured, List<Product> bestSellers})>((ref) async {
  final svc = ref.watch(productServiceProvider);
  final results = await Future.wait([
    svc.getProducts(page: 1, limit: 8, sort: 'createdAt', order: 'desc').timeout(const Duration(seconds: 12)),
    svc.getProducts(page: 1, limit: 8, featured: true).timeout(const Duration(seconds: 12)),
    svc.getProducts(page: 1, limit: 10, sort: 'orderCount', order: 'desc').timeout(const Duration(seconds: 12)),
  ]);
  return (latest: results[0].products, featured: results[1].products, bestSellers: results[2].products);
});

class ProductListScreen extends ConsumerStatefulWidget {
  final int? categoryId;
  final String? categoryName;
  final String? searchQuery;
  final bool featured;
  final int? productId;
  final String? sort;
  final String? order;

  const ProductListScreen({
    super.key,
    this.categoryId,
    this.categoryName,
    this.searchQuery,
    this.featured = false,
    this.productId,
    this.sort,
    this.order,
  });

  @override
  ConsumerState<ProductListScreen> createState() => _ProductListScreenState();
}

class _ProductListScreenState extends ConsumerState<ProductListScreen> {
  late final TextEditingController _searchController;
  int _page = 1;
  final List<Product> _products = [];
  bool _isLoading = false;
  bool _hasMore = true;

  @override
  void initState() {
    super.initState();
    _searchController = TextEditingController(text: widget.searchQuery);
    _loadProducts();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadProducts() async {
    if (_isLoading) return;
    setState(() => _isLoading = true);
    try {
      final result = await ref.read(productServiceProvider).getProducts(
            page: _page,
            limit: 20,
            categoryId: widget.categoryId,
            search: widget.searchQuery?.isEmpty == true ? null : widget.searchQuery,
            featured: widget.featured ? true : null,
            sort: widget.sort ?? 'createdAt',
            order: widget.order ?? 'desc',
          );
      setState(() {
        _products.addAll(result.products);
        _hasMore = result.products.length == 20;
        _page++;
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('خطأ في تحميل المنتجات: $e'), behavior: SnackBarBehavior.floating),
        );
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final title = widget.categoryName ?? widget.searchQuery ?? 'المنتجات';
    return Scaffold(
      appBar: AppBar(
        title: Text(title),
        centerTitle: true,
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(56),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: 'بحث...',
                prefix: const Icon(Icons.search, size: 20),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
              ),
onChanged: (value) {
                  if (value.isEmpty) ref.invalidate(_homeProductsProvider);
                },
            ),
          ),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          _page = 1;
          _products.clear();
          await _loadProducts();
        },
        child: _products.isEmpty && _isLoading
            ? const Center(child: CircularProgressIndicator())
            : _products.isEmpty
                ? EmptyState(icon: Icons.search, title: 'لا توجد منتجات')
                : ListView.builder(
                    padding: const EdgeInsets.all(8),
                    itemCount: _products.length + (_hasMore ? 1 : 0),
                    itemBuilder: (context, index) {
                      if (index == _products.length) {
                        return const Padding(
                          padding: EdgeInsets.all(16),
                          child: Center(child: CircularProgressIndicator()),
                        );
                      }
                      final product = _products[index];
                      return ProductCard(
                        product: product,
                        onTap: () => Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => ProductDetailScreen(product: product)),
                        ),
                        onAddToCart: () => _addToCart(product),
                      );
                    },
                  ),
      ),
    );
  }

  void _addToCart(Product product) async {
    try {
      await ref.read(cartServiceProvider).addToCart(product.id, 1);
      ref.read(cartRefreshProvider.notifier).state++;
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('تمت إضافة ${product.name}'), behavior: SnackBarBehavior.floating, duration: const Duration(seconds: 2)),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('فشل الإضافة للسلة'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }
}

class ProductDetailScreen extends ConsumerStatefulWidget {
  final Product? product;
  final int? productId;

  const ProductDetailScreen({super.key, this.product, this.productId});

  @override
  ConsumerState<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends ConsumerState<ProductDetailScreen> {
  late Future<Product> _productFuture;
  int? _selectedVariantIndex;
  int _currentImageIndex = 0;

  @override
  void initState() {
    super.initState();
    _productFuture = _loadProduct();
  }

  Future<Product> _loadProduct() async {
    Product product;
    if (widget.product != null) {
      product = widget.product!;
    } else if (widget.productId != null) {
      product = await ref.read(productServiceProvider).getProduct(widget.productId!);
    } else {
      throw Exception('No product or productId provided');
    }
    ref.read(recentlyViewedProvider.notifier).addProduct(product.id);
    return product;
  }

  ProductVariant? get _selectedVariant {
    if (_selectedVariantIndex == null) return null;
    final product = _currentProduct;
    if (product == null || _selectedVariantIndex! >= product.variants.length) return null;
    return product.variants[_selectedVariantIndex!];
  }

  Product? _currentProduct;

  String _displayPrice(Product product, bool isB2B) {
    if (_selectedVariant != null) {
      return '${_selectedVariant!.price.toStringAsFixed(2)} ج.م';
    }
    return product.formattedPrice;
  }

  String _displayImage(Product product) {
    if (_selectedVariant?.imageUrl != null) return _selectedVariant!.imageUrl!;
    final images = product.images;
    if (images.isNotEmpty && _currentImageIndex < images.length) return images[_currentImageIndex];
    if (product.imageUrl != null) return product.imageUrl!;
    return '';
  }

  int _displayStock(Product product) {
    if (_selectedVariant != null) return _selectedVariant!.stock;
    return product.stock;
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Product>(
      future: _productFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Scaffold(body: Center(child: CircularProgressIndicator()));
        }
        if (snapshot.hasError) {
          return Scaffold(body: ErrorState(message: snapshot.error.toString(), onRetry: () {}));
        }
        final product = snapshot.data!;
        _currentProduct = product;
        return _buildProductDetail(product);
      },
    );
  }

  Widget _buildProductDetail(Product product) {
    final userAsync = ref.watch(userProfileProvider);
    final isB2B = userAsync.valueOrNull?.isB2B ?? false;
    final inStock = _displayStock(product) > 0;
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: Text(product.name), centerTitle: true),
      body: SingleChildScrollView(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Stack(children: [
            CachedNetworkImage(
              imageUrl: _displayImage(product),
              height: 280, width: double.infinity, fit: BoxFit.cover,
              placeholder: (_, __) => Container(height: 280, color: Colors.grey.shade100, child: const Center(child: CircularProgressIndicator(strokeWidth: 2))),
              errorWidget: (_, __, ___) => Container(height: 280, color: Colors.grey.shade100, child: Icon(Icons.image, size: 64, color: Colors.grey.shade300)),
            ),
            if (!inStock)
              Positioned.fill(
                child: Container(color: Colors.black45, child: Center(
                  child: Container(padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12), decoration: BoxDecoration(color: Colors.black87, borderRadius: BorderRadius.circular(8)),
                    child: const Text('غير متوفر', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold))),
                )),
              ),
          ]),
          if (product.images.length > 1)
            SizedBox(
              height: 64,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                itemCount: product.images.length,
                itemBuilder: (_, i) => GestureDetector(
                  onTap: () => setState(() => _currentImageIndex = i),
                  child: Container(
                    width: 52, height: 52, margin: const EdgeInsets.only(right: 8),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: _currentImageIndex == i ? AppTheme.primaryColor : Colors.grey.shade300, width: 2),
                    ),
                    child: ClipRRect(borderRadius: BorderRadius.circular(6), child: CachedNetworkImage(imageUrl: product.images[i], fit: BoxFit.cover)),
                  ),
                ),
              ),
            ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(product.name, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
              const SizedBox(height: 6),
              if (product.averageRating != null) ...[
                Row(children: [
                  _StarRow(rating: product.averageRating!, size: 18),
                  const SizedBox(width: 6),
                  Text('${product.averageRating!.toStringAsFixed(1)}', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.amber.shade700)),
                  const SizedBox(width: 4),
                  Text('(${product.reviewCount} تقييم)', style: TextStyle(fontSize: 12, color: Colors.grey.shade500)),
                  const Spacer(),
                  TextButton.icon(
                    onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ReviewsScreen(productId: product.id))),
                    icon: const Icon(Icons.star, size: 16),
                    label: const Text('عرض التقييمات', style: TextStyle(fontSize: 12)),
                  ),
                ]),
              ] else
                Row(children: [
                  TextButton.icon(
                    onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ReviewsScreen(productId: product.id))),
                    icon: const Icon(Icons.star_border, size: 16),
                    label: const Text('التقييمات', style: TextStyle(fontSize: 12)),
                  ),
                ]),
              const SizedBox(height: 8),
              if (isB2B && product.wholesalePrice != null) ...[
                Row(children: [
                  Text(_displayPrice(product, isB2B), style: const TextStyle(color: Colors.grey, fontSize: 16, decoration: TextDecoration.lineThrough)),
                  const SizedBox(width: 8),
                  Container(padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2), decoration: BoxDecoration(color: Colors.green.shade50, borderRadius: BorderRadius.circular(4)),
                    child: Text('سعر الجملة', style: TextStyle(color: Colors.green.shade700, fontSize: 11, fontWeight: FontWeight.bold))),
                ]),
                const SizedBox(height: 4),
                Text(product.formattedWholesale, style: TextStyle(color: theme.primaryColor, fontSize: 22, fontWeight: FontWeight.bold)),
              ] else
                Row(children: [
                  Text(_displayPrice(product, isB2B), style: TextStyle(color: theme.primaryColor, fontSize: 20, fontWeight: FontWeight.bold)),
                  if (_selectedVariant != null)
                    Text(' / ${_selectedVariant!.name}', style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                ]),
              if (product.stock > 0 && product.stock <= 5 && _selectedVariant == null)
                Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text('تبقى ${product.stock} قطع فقط', style: TextStyle(fontSize: 12, color: Colors.red.shade600, fontWeight: FontWeight.w500)),
                ),
              if (_selectedVariant != null && _selectedVariant!.stock <= 5)
                Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text('تتبقى ${_selectedVariant!.stock} قطع فقط', style: TextStyle(fontSize: 12, color: Colors.red.shade600, fontWeight: FontWeight.w500)),
                ),
              const SizedBox(height: 8),
              if (product.shortDescription != null) Text(product.shortDescription!, style: const TextStyle(color: Colors.grey)),
              const SizedBox(height: 16),

              if (product.hasVariants) ...[
                const Text('المواصفات', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8, runSpacing: 8,
                  children: List.generate(product.variants.length, (i) {
                    final v = product.variants[i];
                    final selected = _selectedVariantIndex == i;
                    return ChoiceChip(
                      label: Text(v.name),
                      selected: selected,
                      onSelected: !v.inStock ? null : (val) => setState(() => _selectedVariantIndex = val ? i : null),
                      selectedColor: AppTheme.primaryLight,
                      disabledColor: Colors.grey.shade200,
                      backgroundColor: Colors.grey.shade100,
                      avatar: !v.inStock ? const Icon(Icons.close, size: 14, color: Colors.grey) : null,
                    );
                  }),
                ),
                const SizedBox(height: 16),
              ],

              // Long press gesture for quick view (already wrapped in GestureDetector context)
              FrequentlyBoughtSection(productId: product.id),

              const Divider(height: 1),
              const SizedBox(height: 16),
              const Text('الوصف', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              Text(product.description ?? 'لا يوجد وصف', style: const TextStyle(height: 1.5)),
              const SizedBox(height: 16),

              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: inStock ? () => _addToCart(product) : null,
                  icon: const Icon(Icons.shopping_cart),
                  label: Text(inStock ? 'أضف للسلة' : 'غير متوفر'),
                ),
              ),
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => AddReviewScreen(productId: product.id))),
                  icon: const Icon(Icons.rate_review_outlined),
                  label: const Text('أضف تقييم'),
                ),
              ),
              const SizedBox(height: 24),
            ]),
          ),
        ]),
      ),
    );
  }

  void _addToCart(Product product) async {
    try {
      final variantId = _selectedVariant?.id;
      await ref.read(cartServiceProvider).addToCart(product.id, 1, variantId: variantId);
      ref.read(cartRefreshProvider.notifier).state++;
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('تمت إضافة ${product.name}'), behavior: SnackBarBehavior.floating),
        );
      }
    } catch (_) {
      if (mounted) {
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