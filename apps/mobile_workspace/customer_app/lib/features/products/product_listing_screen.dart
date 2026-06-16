import 'dart:async';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';

class ProductListingScreen extends ConsumerStatefulWidget {
  final int? initialCategoryId;
  final String? initialCategoryName;
  final String? initialSearch;

  const ProductListingScreen({
    super.key,
    this.initialCategoryId,
    this.initialCategoryName,
    this.initialSearch,
  });

  @override
  ConsumerState<ProductListingScreen> createState() => _ProductListingScreenState();
}

class _ProductListingScreenState extends ConsumerState<ProductListingScreen> {
  final _searchController = TextEditingController();
  final _minPriceController = TextEditingController();
  final _maxPriceController = TextEditingController();
  final _scrollController = ScrollController();

  int _page = 1;
  final List<Product> _products = [];
  bool _isLoading = true;
  bool _isLoadingMore = false;
  bool _hasMore = true;
  String? _error;
  bool _showFilters = false;

  int? _selectedCategoryId;
  String? _appliedMinPrice;
  String? _appliedMaxPrice;
  String _selectedSort = 'newest';
  String? _searchQuery;

  Timer? _debounce;

  static const _sortOptions = [
    {'label': 'الأحدث', 'value': 'newest'},
    {'label': 'الأقل سعراً', 'value': 'price_asc'},
    {'label': 'الأعلى سعراً', 'value': 'price_desc'},
    {'label': 'الأكثر تقييماً', 'value': 'rating'},
    {'label': 'الأكثر مبيعاً', 'value': 'popular'},
  ];

  @override
  void initState() {
    super.initState();
    _selectedCategoryId = widget.initialCategoryId;
    _searchController.text = widget.initialSearch ?? '';
    _searchQuery = widget.initialSearch;
    _scrollController.addListener(_onScroll);
    _loadProducts();
  }

  @override
  void dispose() {
    _searchController.dispose();
    _minPriceController.dispose();
    _maxPriceController.dispose();
    _scrollController.dispose();
    _debounce?.cancel();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.position.pixels >= _scrollController.position.maxScrollExtent - 200) {
      _loadMore();
    }
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 500), () {
      setState(() {
        _searchQuery = value.isEmpty ? null : value;
        _page = 1;
        _products.clear();
        _hasMore = true;
        _isLoading = true;
      });
      _loadProducts();
    });
  }

  Future<void> _loadProducts() async {
    if (!_hasMore && _page > 1) return;
    setState(() { _isLoading = true; _error = null; });
    try {
      final client = ref.read(apiClientProvider);
      final res = await client.get('/api/products', queryParameters: {
        'page': _page,
        'limit': 20,
        if (_selectedCategoryId != null) 'categoryId': _selectedCategoryId,
        if (_appliedMinPrice != null && _appliedMinPrice!.isNotEmpty) 'minPrice': _appliedMinPrice,
        if (_appliedMaxPrice != null && _appliedMaxPrice!.isNotEmpty) 'maxPrice': _appliedMaxPrice,
        'sort': _selectedSort,
        if (_searchQuery != null && _searchQuery!.isNotEmpty) 'search': _searchQuery,
      });
      if (res.data['success'] == true) {
        final data = res.data['data'] as Map<String, dynamic>?;
        final productsList = (data?['products'] as List?)?.map((e) => Product.fromJson(e as Map<String, dynamic>)).toList() ?? [];
        final pagination = data?['pagination'] as Map<String, dynamic>?;
        final totalPages = pagination?['totalPages'] as int? ?? 1;
        if (mounted) setState(() {
          _products.addAll(productsList);
          _hasMore = _page < totalPages;
          _isLoading = false;
        });
      } else {
        if (mounted) setState(() { _error = 'فشل تحميل المنتجات'; _isLoading = false; });
      }
    } catch (e) {
      if (mounted) setState(() { _error = 'حدث خطأ في الاتصال'; _isLoading = false; });
    }
  }

  Future<void> _loadMore() async {
    if (_isLoadingMore || !_hasMore) return;
    setState(() => _isLoadingMore = true);
    _page++;
    try {
      final client = ref.read(apiClientProvider);
      final res = await client.get('/api/products', queryParameters: {
        'page': _page,
        'limit': 20,
        if (_selectedCategoryId != null) 'categoryId': _selectedCategoryId,
        if (_appliedMinPrice != null && _appliedMinPrice!.isNotEmpty) 'minPrice': _appliedMinPrice,
        if (_appliedMaxPrice != null && _appliedMaxPrice!.isNotEmpty) 'maxPrice': _appliedMaxPrice,
        'sort': _selectedSort,
        if (_searchQuery != null && _searchQuery!.isNotEmpty) 'search': _searchQuery,
      });
      if (res.data['success'] == true) {
        final data = res.data['data'] as Map<String, dynamic>?;
        final productsList = (data?['products'] as List?)?.map((e) => Product.fromJson(e as Map<String, dynamic>)).toList() ?? [];
        final pagination = data?['pagination'] as Map<String, dynamic>?;
        final totalPages = pagination?['totalPages'] as int? ?? 1;
        if (mounted) setState(() {
          _products.addAll(productsList);
          _hasMore = _page < totalPages;
          _isLoadingMore = false;
        });
      } else {
        if (mounted) setState(() => _isLoadingMore = false);
      }
    } catch (e) {
      if (mounted) setState(() => _isLoadingMore = false);
    }
  }

  Future<void> _onRefresh() async {
    setState(() { _page = 1; _products.clear(); _hasMore = true; _isLoading = true; });
    await _loadProducts();
  }

  void _applyFilters() {
    setState(() {
      _appliedMinPrice = _minPriceController.text;
      _appliedMaxPrice = _maxPriceController.text;
      _page = 1; _products.clear(); _hasMore = true; _isLoading = true; _showFilters = false;
    });
    _loadProducts();
  }

  void _onSortChanged(String? value) {
    if (value == null) return;
    setState(() { _selectedSort = value; _page = 1; _products.clear(); _hasMore = true; _isLoading = true; });
    _loadProducts();
  }

  void _onCategorySelected(int? categoryId) {
    setState(() { _selectedCategoryId = categoryId; _page = 1; _products.clear(); _hasMore = true; _isLoading = true; });
    _loadProducts();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final categoriesAsync = ref.watch(categoriesProvider);
    final title = widget.initialCategoryName ?? widget.initialSearch ?? 'جميع المنتجات';

    return Scaffold(
      appBar: AppBar(
        title: Text(title),
        actions: [
          IconButton(
            icon: Icon(_showFilters ? Icons.filter_list_off : Icons.filter_list),
            onPressed: () => setState(() => _showFilters = !_showFilters),
          ),
        ],
      ),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
          child: TextField(
            controller: _searchController,
            onChanged: _onSearchChanged,
            decoration: InputDecoration(
              hintText: 'ابحث عن منتج...',
              prefixIcon: const Icon(Icons.search, size: 20),
              suffixIcon: _searchController.text.isNotEmpty
                  ? IconButton(icon: const Icon(Icons.clear, size: 18), onPressed: () { _searchController.clear(); _onSearchChanged(''); })
                  : null,
              isDense: true,
              contentPadding: const EdgeInsets.symmetric(vertical: 10),
            ),
          ),
        ),
        categoriesAsync.when(
          loading: () => const SizedBox(height: 8),
          error: (_, __) => const SizedBox(height: 8),
          data: (categories) {
            if (categories.isEmpty) return const SizedBox(height: 8);
            return SizedBox(
              height: 44,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                itemCount: categories.length + 1,
                itemBuilder: (_, i) {
                  final isAll = i == 0;
                  final label = isAll ? 'الكل' : categories[i - 1].name;
                  final isSelected = isAll ? _selectedCategoryId == null : _selectedCategoryId == categories[i - 1].id;
                  return Padding(
                    padding: const EdgeInsets.only(left: 6),
                    child: FilterChip(
                      label: Text(label, style: TextStyle(fontSize: 12, fontWeight: isSelected ? FontWeight.bold : FontWeight.normal)),
                      selected: isSelected,
                      onSelected: (_) => _onCategorySelected(isAll ? null : categories[i - 1].id),
                      selectedColor: AppTheme.primaryLight,
                      checkmarkColor: AppTheme.primaryColor,
                      backgroundColor: Colors.grey.shade100,
                      visualDensity: VisualDensity.compact,
                      materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                  );
                },
              ),
            );
          },
        ),
        if (_showFilters)
          Container(
            color: Colors.grey.shade50,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
              child: Column(children: [
                Row(children: [
                  Expanded(
                    child: TextField(
                      controller: _minPriceController,
                      keyboardType: TextInputType.number,
                      textAlign: TextAlign.start,
                      decoration: const InputDecoration(labelText: 'من سعر', isDense: true, contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10)),
                    ),
                  ),
                  Padding(padding: const EdgeInsets.symmetric(horizontal: 8), child: Text('إلى', style: TextStyle(color: Colors.grey.shade600))),
                  Expanded(
                    child: TextField(
                      controller: _maxPriceController,
                      keyboardType: TextInputType.number,
                      textAlign: TextAlign.start,
                      decoration: const InputDecoration(labelText: 'إلى سعر', isDense: true, contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10)),
                    ),
                  ),
                  const SizedBox(width: 8),
                  FilledButton(
                    onPressed: _applyFilters,
                    style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10), minimumSize: Size.zero),
                    child: const Text('تطبيق', style: TextStyle(fontSize: 13)),
                  ),
                ]),
                const SizedBox(height: 8),
                Row(children: [
                  Text('ترتيب حسب:', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                  const SizedBox(width: 8),
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      value: _selectedSort,
                      isDense: true,
                      decoration: const InputDecoration(isDense: true, contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8)),
                      items: _sortOptions.map((opt) => DropdownMenuItem(
                        value: opt['value'],
                        child: Text(opt['label']!, style: const TextStyle(fontSize: 13)),
                      )).toList(),
                      onChanged: _onSortChanged,
                    ),
                  ),
                ]),
              ]),
            ),
          ),
        Expanded(child: _buildContent(theme)),
      ]),
    );
  }

  Widget _buildContent(ThemeData theme) {
    if (_isLoading && _products.isEmpty) return _buildShimmerGrid();
    if (_error != null && _products.isEmpty) return _buildError();
    if (_products.isEmpty) return _buildEmpty();

    return RefreshIndicator(
      onRefresh: _onRefresh,
      child: GridView.builder(
        controller: _scrollController,
        padding: const EdgeInsets.all(8),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2, mainAxisSpacing: 8, crossAxisSpacing: 8, childAspectRatio: 0.63,
        ),
        itemCount: _products.length + (_isLoadingMore ? 1 : 0),
        itemBuilder: (_, i) {
          if (i == _products.length) {
            return const Center(child: Padding(padding: EdgeInsets.all(16), child: CircularProgressIndicator(strokeWidth: 2)));
          }
          return _buildProductCard(_products[i], theme);
        },
      ),
    );
  }

  Widget _buildProductCard(Product product, ThemeData theme) {
    final fmt = NumberFormat('#,##0.00', 'ar');
    final imageUrl = product.images.isNotEmpty ? product.images.first : product.imageUrl;
    final hasDiscount = product.hasSpecialPrice && product.discountPercent != null && product.discountPercent! > 0;
    final effectivePrice = product.hasSpecialPrice ? product.specialPrice! : product.price;

    return Card(
      clipBehavior: Clip.antiAlias,
      elevation: 1,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: InkWell(
        onTap: () => Navigator.pushNamed(context, '/product-detail', arguments: {'productId': product.id}),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(
            child: Stack(fit: StackFit.expand, children: [
              if (imageUrl != null && imageUrl.isNotEmpty)
                CachedNetworkImage(
                  imageUrl: imageUrl,
                  fit: BoxFit.cover,
                  placeholder: (_, __) => Container(color: Colors.grey.shade100, child: const Center(child: CircularProgressIndicator(strokeWidth: 2))),
                  errorWidget: (_, __, ___) => Container(color: Colors.grey.shade100, child: const Icon(Icons.broken_image, size: 40, color: Colors.grey)),
                )
              else
                Container(color: Colors.grey.shade100, child: const Center(child: Icon(Icons.image, size: 40, color: Colors.grey))),
              if (hasDiscount)
                Positioned(
                  top: 6, left: 6,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(color: AppTheme.errorColor, borderRadius: BorderRadius.circular(4)),
                    child: Text('-${product.discountPercent}%', style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
                  ),
                ),
              if (!product.inStock)
                Positioned.fill(
                  child: Container(
                    color: Colors.black45,
                    child: Center(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                        decoration: BoxDecoration(color: Colors.black87, borderRadius: BorderRadius.circular(6)),
                        child: const Text('غير متوفر', style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold)),
                      ),
                    ),
                  ),
                ),
            ]),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(8, 6, 8, 4),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(product.name, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600), textAlign: TextAlign.right),
              const SizedBox(height: 2),
              if (product.averageRating != null)
                Row(mainAxisSize: MainAxisSize.min, children: [
                  Icon(Icons.star, size: 12, color: Colors.amber.shade600),
                  const SizedBox(width: 2),
                  Text('${product.averageRating!.toStringAsFixed(1)}', style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
                  Text(' (${product.reviewCount})', style: TextStyle(fontSize: 10, color: Colors.grey.shade400)),
                ]),
              const SizedBox(height: 2),
              Row(children: [
                Text('${fmt.format(effectivePrice)} ج.م', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppTheme.primaryColor)),
                if (hasDiscount) ...[
                  const SizedBox(width: 4),
                  Text('${fmt.format(product.price)} ج.م', style: TextStyle(fontSize: 10, color: Colors.grey.shade400, decoration: TextDecoration.lineThrough)),
                ],
              ]),
              const SizedBox(height: 4),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: product.inStock ? () => _addToCart(product) : null,
                  icon: const Icon(Icons.add, size: 14),
                  label: Text(product.inStock ? 'أضف للسلة' : 'غير متوفر', style: const TextStyle(fontSize: 11)),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 2),
                    visualDensity: VisualDensity.compact,
                    side: BorderSide(color: product.inStock ? AppTheme.primaryColor : Colors.grey.shade300),
                  ),
                ),
              ),
            ]),
          ),
        ]),
      ),
    );
  }

  Widget _buildShimmerGrid() {
    return GridView.builder(
      physics: const NeverScrollableScrollPhysics(),
      padding: const EdgeInsets.all(8),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2, mainAxisSpacing: 8, crossAxisSpacing: 8, childAspectRatio: 0.63,
      ),
      itemCount: 6,
      itemBuilder: (_, __) => Card(
        margin: EdgeInsets.zero, elevation: 1,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        child: Padding(
          padding: const EdgeInsets.all(8),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(child: Container(decoration: BoxDecoration(color: Colors.grey.shade200, borderRadius: BorderRadius.circular(8)))),
            const SizedBox(height: 8),
            Container(height: 12, width: double.infinity, decoration: BoxDecoration(color: Colors.grey.shade200, borderRadius: BorderRadius.circular(4))),
            const SizedBox(height: 4),
            Container(height: 10, width: 60, decoration: BoxDecoration(color: Colors.grey.shade200, borderRadius: BorderRadius.circular(4))),
            const SizedBox(height: 4),
            Container(height: 14, width: 80, decoration: BoxDecoration(color: Colors.grey.shade200, borderRadius: BorderRadius.circular(4))),
            const SizedBox(height: 6),
            Container(height: 28, width: double.infinity, decoration: BoxDecoration(color: Colors.grey.shade200, borderRadius: BorderRadius.circular(8))),
          ]),
        ),
      ),
    );
  }

  Widget _buildError() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(Icons.cloud_off_rounded, size: 64, color: Colors.grey.shade400),
          const SizedBox(height: 16),
          Text(_error ?? 'حدث خطأ ما', textAlign: TextAlign.center, style: TextStyle(color: Colors.grey.shade600, fontSize: 15)),
          const SizedBox(height: 20),
          ElevatedButton.icon(
            onPressed: () { setState(() { _page = 1; _products.clear(); _hasMore = true; _isLoading = true; _error = null; }); _loadProducts(); },
            icon: const Icon(Icons.refresh, size: 18),
            label: const Text('إعادة المحاولة'),
          ),
        ]),
      ),
    );
  }

  Widget _buildEmpty() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(Icons.inventory_2_outlined, size: 80, color: Colors.grey.shade300),
          const SizedBox(height: 20),
          const Text('لا توجد منتجات', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w500, color: Colors.grey)),
          const SizedBox(height: 8),
          Text('لم نجد منتجات تطابق بحثك', style: TextStyle(fontSize: 13, color: Colors.grey.shade400), textAlign: TextAlign.center),
          const SizedBox(height: 24),
          ElevatedButton.icon(
            onPressed: () {
              setState(() {
                _selectedCategoryId = null; _searchController.clear(); _searchQuery = null;
                _minPriceController.clear(); _maxPriceController.clear();
                _appliedMinPrice = null; _appliedMaxPrice = null; _selectedSort = 'newest';
                _page = 1; _products.clear(); _hasMore = true; _isLoading = true;
              });
              _loadProducts();
            },
            icon: const Icon(Icons.explore_outlined, size: 18),
            label: const Text('تصفح الأقسام'),
          ),
        ]),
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
