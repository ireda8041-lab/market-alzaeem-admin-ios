import 'dart:async';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';
import 'package:customer_app/features/products/product_screens.dart';

class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key});

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen>
    with SingleTickerProviderStateMixin {
  final _searchController = TextEditingController();
  final _focusNode = FocusNode();
  Timer? _debounce;

  late final TabController _tabController;

  List<Product> _products = [];
  List<Category> _categories = [];

  bool _loadingProducts = false;
  bool _loadingCategories = false;

  String? _errorProducts;
  String? _errorCategories;

  bool _hasSearched = false;

  final List<String> _searchHistory = [];
  static const _maxHistoryItems = 10;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchController.dispose();
    _focusNode.dispose();
    _tabController.dispose();
    super.dispose();
  }

  void _onTextChanged(String value) {
    _debounce?.cancel();
    if (value.trim().isEmpty) {
      setState(() {
        _hasSearched = false;
        _products = [];
        _categories = [];
        _errorProducts = null;
        _errorCategories = null;
      });
      return;
    }
    _debounce = Timer(const Duration(milliseconds: 300), () => _search(value));
  }

  Future<void> _search(String query) async {
    if (query.trim().isEmpty) return;
    setState(() {
      _hasSearched = true;
      _loadingProducts = true;
      _loadingCategories = true;
      _errorProducts = null;
      _errorCategories = null;
    });

    await Future.wait([
      _searchProducts(query),
      _searchCategories(query),
    ]);

    if (mounted) {
      _addToHistory(query.trim());
    }
  }

  Future<void> _searchProducts(String query) async {
    try {
      final service = ref.read(productServiceProvider);
      final result = await service.getProducts(search: query);
      if (!mounted) return;
      setState(() {
        _products = result.products;
        _loadingProducts = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _errorProducts = 'حدث خطأ أثناء البحث عن المنتجات';
        _loadingProducts = false;
      });
    }
  }

  Future<void> _searchCategories(String query) async {
    try {
      final service = ref.read(categoryServiceProvider);
      final all = await service.getCategories();
      if (!mounted) return;
      final q = query.toLowerCase();
      final filtered = all.where((c) => c.name.toLowerCase().contains(q)).toList();
      setState(() {
        _categories = filtered;
        _loadingCategories = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _errorCategories = 'حدث خطأ أثناء البحث عن الأقسام';
        _loadingCategories = false;
      });
    }
  }

  void _addToHistory(String query) {
    _searchHistory.remove(query);
    _searchHistory.insert(0, query);
    if (_searchHistory.length > _maxHistoryItems) {
      _searchHistory.removeLast();
    }
  }

  void _clearHistory() => setState(() => _searchHistory.clear());

  void _removeHistoryItem(int index) {
    setState(() => _searchHistory.removeAt(index));
  }

  void _onHistoryTap(String query) {
    _searchController.text = query;
    _search(query);
  }

  bool get _hasAnyResults => _products.isNotEmpty || _categories.isNotEmpty;
  bool get _isLoading => _loadingProducts || _loadingCategories;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final showTabs = _hasSearched || _searchController.text.trim().isNotEmpty;

    return Scaffold(
      body: Column(
        children: [
          _buildSearchBar(theme),
          if (showTabs)
            TabBar(
              controller: _tabController,
              tabs: const [
                Tab(text: 'الكل'),
                Tab(text: 'المنتجات'),
                Tab(text: 'الأقسام'),
              ],
            ),
          Expanded(child: _buildBody(theme)),
        ],
      ),
    );
  }

  Widget _buildSearchBar(ThemeData theme) {
    return Container(
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top + 8,
        bottom: 8,
        left: 16,
        right: 16,
      ),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 4,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        children: [
          IconButton(
            icon: const Icon(Icons.arrow_back_ios),
            onPressed: () => Navigator.of(context).pop(),
          ),
          const SizedBox(width: 4),
          Expanded(
            child: TextField(
              controller: _searchController,
              focusNode: _focusNode,
              autofocus: true,
              textAlign: TextAlign.right,
              onChanged: _onTextChanged,
              onSubmitted: (v) {
                if (v.trim().isNotEmpty) _search(v);
              },
              decoration: InputDecoration(
                hintText: 'ابحث عن منتج أو قسم...',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(28),
                  borderSide: BorderSide.none,
                ),
                filled: true,
                fillColor: theme.colorScheme.surfaceContainerHighest
                    .withValues(alpha: 0.5),
                hintStyle: TextStyle(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
                ),
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 20,
                  vertical: 12,
                ),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear, size: 20),
                        onPressed: () {
                          _searchController.clear();
                          _onTextChanged('');
                        },
                      )
                    : null,
              ),
              style: theme.textTheme.bodyLarge,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBody(ThemeData theme) {
    if (!_hasSearched && _searchController.text.trim().isEmpty) {
      if (_searchHistory.isNotEmpty) {
        return _buildHistoryView(theme);
      }
      return _buildInitialState(theme);
    }

    return TabBarView(
      controller: _tabController,
      physics: const BouncingScrollPhysics(),
      children: [
        _buildAllTab(theme),
        _buildProductsTab(theme),
        _buildCategoriesTab(theme),
      ],
    );
  }

  Widget _buildInitialState(ThemeData theme) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: theme.colorScheme.primary.withValues(alpha: 0.08),
              shape: BoxShape.circle,
            ),
            child: Icon(
              Icons.search_rounded,
              size: 48,
              color: theme.colorScheme.primary.withValues(alpha: 0.5),
            ),
          ),
          const SizedBox(height: 20),
          Text(
            'ابحث عن المنتجات والأقسام',
            style: theme.textTheme.titleMedium?.copyWith(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'استعرض آلاف المنتجات المتوفرة',
            style: theme.textTheme.bodySmall?.copyWith(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.35),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHistoryView(ThemeData theme) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          child: Row(
            children: [
              Icon(
                Icons.history_rounded,
                size: 20,
                color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
              ),
              const SizedBox(width: 8),
              Text(
                'عمليات البحث الأخيرة',
                style: theme.textTheme.titleSmall?.copyWith(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  fontWeight: FontWeight.w600,
                ),
              ),
              const Spacer(),
              TextButton(
                onPressed: _clearHistory,
                style: TextButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  minimumSize: Size.zero,
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                child: Text(
                  'مسح الكل',
                  style: TextStyle(
                    color: theme.colorScheme.error,
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            itemCount: _searchHistory.length,
            separatorBuilder: (_, __) =>
                const Divider(height: 1, indent: 72, endIndent: 16),
            itemBuilder: (_, i) {
              final query = _searchHistory[i];
              return Dismissible(
                key: Key('history_$i'),
                direction: DismissDirection.endToStart,
                background: Container(
                  alignment: Alignment.centerRight,
                  padding: const EdgeInsets.only(right: 24),
                  decoration: BoxDecoration(
                    color: Colors.red.shade50,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(Icons.delete_outline,
                      color: Colors.red.shade400, size: 22),
                ),
                onDismissed: (_) => _removeHistoryItem(i),
                child: ListTile(
                  dense: true,
                  contentPadding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 2),
                  leading: CircleAvatar(
                    radius: 20,
                    backgroundColor:
                        theme.colorScheme.primary.withValues(alpha: 0.08),
                    child: Icon(
                      Icons.history_rounded,
                      size: 20,
                      color: theme.colorScheme.primary.withValues(alpha: 0.5),
                    ),
                  ),
                  title: Text(
                    query,
                    style: theme.textTheme.bodyMedium?.copyWith(
                      fontWeight: FontWeight.w500,
                    ),
                    textAlign: TextAlign.right,
                  ),
                  trailing: Icon(
                    Icons.arrow_back_ios_new_rounded,
                    size: 14,
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.2),
                  ),
                  onTap: () => _onHistoryTap(query),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildSectionHeader(String title, int count, ThemeData theme) {
    return Row(
      children: [
        Text(
          title,
          style: theme.textTheme.titleMedium?.copyWith(
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(width: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
          decoration: BoxDecoration(
            color: theme.colorScheme.primary.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(14),
          ),
          child: Text(
            NumberFormat('#,##0', 'en_US').format(count),
            style: TextStyle(
              color: theme.colorScheme.primary,
              fontSize: 12,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildAllTab(ThemeData theme) {
    if (_loadingProducts && _loadingCategories) {
      return _buildShimmerAll();
    }

    if (!_hasAnyResults && !_isLoading) {
      if (_errorProducts != null && _errorCategories != null) {
        return ErrorState(
          message: _errorProducts!,
          onRetry: () => _search(_searchController.text),
          icon: Icons.cloud_off_rounded,
        );
      }
      if (_errorProducts != null) {
        return ErrorState(
          message: _errorProducts!,
          onRetry: () => _searchProducts(_searchController.text),
          icon: Icons.cloud_off_rounded,
        );
      }
      if (_errorCategories != null) {
        return ErrorState(
          message: _errorCategories!,
          onRetry: () => _searchCategories(_searchController.text),
          icon: Icons.cloud_off_rounded,
        );
      }
      return AnimatedSwitcher(
        duration: const Duration(milliseconds: 300),
        child: const EmptyState(
          key: ValueKey('empty_all'),
          icon: Icons.search_off_rounded,
          title: 'لا توجد نتائج',
          subtitle: 'جرب البحث بكلمات مختلفة',
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () => _search(_searchController.text),
      child: AnimatedSwitcher(
        duration: const Duration(milliseconds: 300),
        child: ListView(
          key: const ValueKey('all_results'),
          padding: const EdgeInsets.all(16),
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            if (_products.isNotEmpty) ...[
              _buildSectionHeader('المنتجات', _products.length, theme),
              const SizedBox(height: 12),
              _buildProductGrid(shrinkWrap: true),
              const SizedBox(height: 28),
            ] else if (_loadingProducts) ...[
              _buildSectionHeader('المنتجات', 0, theme),
              const SizedBox(height: 12),
              _buildInlineShimmerProductGrid(),
              const SizedBox(height: 28),
            ] else if (_errorProducts != null) ...[
              Padding(
                padding: const EdgeInsets.only(bottom: 16),
                child: _buildErrorBanner(
                  message: _errorProducts!,
                  onRetry: () => _searchProducts(_searchController.text),
                ),
              ),
            ],
            if (_categories.isNotEmpty) ...[
              _buildSectionHeader('الأقسام', _categories.length, theme),
              const SizedBox(height: 12),
              _buildCategoryList(shrinkWrap: true),
            ] else if (_loadingCategories) ...[
              _buildSectionHeader('الأقسام', 0, theme),
              const SizedBox(height: 12),
              _buildInlineShimmerCategoryList(),
            ] else if (_errorCategories != null) ...[
              Padding(
                padding: const EdgeInsets.only(bottom: 16),
                child: _buildErrorBanner(
                  message: _errorCategories!,
                  onRetry: () => _searchCategories(_searchController.text),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildProductsTab(ThemeData theme) {
    if (_loadingProducts) {
      return _buildShimmerProductGridPage();
    }

    if (_errorProducts != null) {
      return ErrorState(
        message: _errorProducts!,
        onRetry: () => _searchProducts(_searchController.text),
        icon: Icons.cloud_off_rounded,
      );
    }

    if (_products.isEmpty) {
      return const AnimatedSwitcher(
        duration: Duration(milliseconds: 300),
        child: EmptyState(
          key: ValueKey('empty_products'),
          icon: Icons.inventory_2_outlined,
          title: 'لا توجد منتجات',
          subtitle: 'جرب البحث بكلمات مختلفة',
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () => _search(_searchController.text),
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        child: _buildProductGrid(shrinkWrap: true),
      ),
    );
  }

  Widget _buildCategoriesTab(ThemeData theme) {
    if (_loadingCategories) {
      return _buildShimmerCategoryListPage();
    }

    if (_errorCategories != null) {
      return ErrorState(
        message: _errorCategories!,
        onRetry: () => _searchCategories(_searchController.text),
        icon: Icons.cloud_off_rounded,
      );
    }

    if (_categories.isEmpty) {
      return const AnimatedSwitcher(
        duration: Duration(milliseconds: 300),
        child: EmptyState(
          key: ValueKey('empty_categories'),
          icon: Icons.category_outlined,
          title: 'لا توجد أقسام',
          subtitle: 'جرب البحث بكلمات مختلفة',
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () => _search(_searchController.text),
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        child: _buildCategoryList(shrinkWrap: true),
      ),
    );
  }

  Widget _buildErrorBanner({
    required String message,
    required VoidCallback onRetry,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.red.shade50,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.red.shade100),
      ),
      child: Row(
        children: [
          Icon(Icons.error_outline, color: Colors.red.shade400, size: 22),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              message,
              style: TextStyle(
                color: Colors.red.shade700,
                fontSize: 13,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          TextButton(
            onPressed: onRetry,
            style: TextButton.styleFrom(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              minimumSize: Size.zero,
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            child: Text(
              'إعادة المحاولة',
              style: TextStyle(
                color: Colors.red.shade700,
                fontWeight: FontWeight.bold,
                fontSize: 13,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildProductGrid({bool shrinkWrap = false}) {
    return LayoutBuilder(
      builder: (_, constraints) {
        final crossAxisCount = constraints.maxWidth > 600 ? 3 : 2;
        return GridView.builder(
          shrinkWrap: shrinkWrap,
          physics:
              shrinkWrap ? const NeverScrollableScrollPhysics() : null,
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: crossAxisCount,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            childAspectRatio: 0.62,
          ),
          itemCount: _products.length,
          itemBuilder: (_, i) => _buildProductCard(_products[i]),
        );
      },
    );
  }

  Widget _buildProductCard(Product product) {
    final theme = Theme.of(context);
    final hasDiscount = product.discountPercent != null &&
        product.discountPercent! > 0;

    return Card(
      clipBehavior: Clip.antiAlias,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(
          color: theme.colorScheme.outlineVariant.withValues(alpha: 0.3),
        ),
      ),
      child: InkWell(
        onTap: () {
          Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => ProductDetailScreen(product: product),
            ),
          );
        },
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Stack(
                fit: StackFit.expand,
                children: [
                  _productImage(product.imageUrl),
                  if (hasDiscount)
                    Positioned(
                      top: 8,
                      left: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.red,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          '-${product.discountPercent}%',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                  if (product.isLowStock)
                    Positioned(
                      top: 8,
                      right: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.orange.shade600,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: const Text(
                          'محدود',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                  if (product.averageRating != null &&
                      product.averageRating! > 0)
                    Positioned(
                      bottom: 6,
                      right: 6,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.black.withValues(alpha: 0.6),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.star,
                                size: 12, color: Colors.amber.shade400),
                            const SizedBox(width: 3),
                            Text(
                              product.averageRating!.toStringAsFixed(1),
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 10,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 8, 10, 0),
              child: Text(
                product.name,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  height: 1.3,
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 4, 10, 0),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    NumberFormat('#,##0.00', 'en_US')
                        .format(product.effectivePrice),
                    style: TextStyle(
                      color: theme.colorScheme.primary,
                      fontWeight: FontWeight.bold,
                      fontSize: 14,
                    ),
                  ),
                  const SizedBox(width: 2),
                  Padding(
                    padding: const EdgeInsets.only(bottom: 1),
                    child: Text(
                      'ج.م',
                      style: TextStyle(
                        color: theme.colorScheme.primary,
                        fontWeight: FontWeight.bold,
                        fontSize: 10,
                      ),
                    ),
                  ),
                  if (hasDiscount) ...[
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        NumberFormat('#,##0.00', 'en_US')
                            .format(product.price),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: theme.colorScheme.onSurface
                              .withValues(alpha: 0.35),
                          fontSize: 11,
                          decoration: TextDecoration.lineThrough,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            const Spacer(),
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 4, 10, 10),
              child: SizedBox(
                width: double.infinity,
                height: 36,
                child: ElevatedButton.icon(
                  onPressed: () => _addToCart(product),
                  icon: const Icon(Icons.add_shopping_cart_rounded, size: 16),
                  label: const Text('أضف', style: TextStyle(fontSize: 12)),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: theme.colorScheme.primary,
                    foregroundColor: theme.colorScheme.onPrimary,
                    disabledBackgroundColor:
                        theme.colorScheme.onSurface.withValues(alpha: 0.12),
                    disabledForegroundColor:
                        theme.colorScheme.onSurface.withValues(alpha: 0.38),
                    elevation: 0,
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _productImage(String? imageUrl) {
    if (imageUrl != null) {
      return CachedNetworkImage(
        imageUrl: imageUrl,
        fit: BoxFit.cover,
        placeholder: (_, __) => _imagePlaceholder(),
        errorWidget: (_, __, ___) => _imagePlaceholder(),
      );
    }
    return _imagePlaceholder();
  }

  Widget _imagePlaceholder() {
    return Container(
      color: Colors.grey.shade100,
      child: Center(
        child: Icon(Icons.image_outlined,
            color: Colors.grey.shade300, size: 32),
      ),
    );
  }

  Widget _buildCategoryList({bool shrinkWrap = false}) {
    final theme = Theme.of(context);
    return ListView.separated(
      shrinkWrap: shrinkWrap,
      physics: shrinkWrap ? const NeverScrollableScrollPhysics() : null,
      itemCount: _categories.length,
      separatorBuilder: (_, __) =>
          const Divider(height: 1, indent: 76, endIndent: 16),
      itemBuilder: (_, i) {
        final category = _categories[i];
        return ListTile(
          contentPadding:
              const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          leading: ClipRRect(
            borderRadius: BorderRadius.circular(12),
            child: SizedBox(
              width: 56,
              height: 56,
              child: category.imageUrl != null
                  ? CachedNetworkImage(
                      imageUrl: category.imageUrl!,
                      fit: BoxFit.cover,
                      placeholder: (_, __) => _categoryPlaceholder(),
                      errorWidget: (_, __, ___) => _categoryPlaceholder(),
                    )
                  : _categoryPlaceholder(),
            ),
          ),
          title: Text(
            category.name,
            style: theme.textTheme.bodyMedium?.copyWith(
              fontWeight: FontWeight.w600,
            ),
            textAlign: TextAlign.right,
          ),
          subtitle: Text(
            category.productCount > 0
                ? '${NumberFormat('#,##0', 'en_US').format(category.productCount)} منتج'
                : '',
            style: theme.textTheme.bodySmall?.copyWith(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
            ),
          ),
          trailing: Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: theme.colorScheme.primary.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(
              Icons.arrow_back_ios_new_rounded,
              size: 14,
              color: theme.colorScheme.primary,
            ),
          ),
          onTap: () {
            Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => ProductListScreen(
                  categoryId: category.id,
                  categoryName: category.name,
                ),
              ),
            );
          },
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        );
      },
    );
  }

  Widget _categoryPlaceholder() {
    return Container(
      color: Colors.grey.shade100,
      child: Center(
        child: Icon(Icons.category_outlined,
            color: Colors.grey.shade300, size: 28),
      ),
    );
  }

  Widget _buildShimmerAll() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        ShimmerItem(width: 120, height: 18, borderRadius: 6),
        const SizedBox(height: 12),
        _buildInlineShimmerProductGrid(),
        const SizedBox(height: 28),
        ShimmerItem(width: 100, height: 18, borderRadius: 6),
        const SizedBox(height: 12),
        _buildInlineShimmerCategoryList(),
      ],
    );
  }

  Widget _buildShimmerProductGridPage() {
    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(16),
      child: _buildInlineShimmerProductGrid(),
    );
  }

  Widget _buildShimmerCategoryListPage() {
    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(16),
      child: _buildInlineShimmerCategoryList(),
    );
  }

  Widget _buildInlineShimmerProductGrid() {
    return LayoutBuilder(
      builder: (_, constraints) {
        final crossAxisCount = constraints.maxWidth > 600 ? 3 : 2;
        return GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: crossAxisCount,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            childAspectRatio: 0.62,
          ),
          itemCount: crossAxisCount * 2,
          itemBuilder: (_, __) => const ShimmerProductCard(),
        );
      },
    );
  }

  Widget _buildInlineShimmerCategoryList() {
    return Column(
      children: List.generate(4, (i) => Padding(
        padding: EdgeInsets.only(top: i > 0 ? 4 : 0),
        child: const ListTile(
          contentPadding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          leading: ShimmerItem(width: 56, height: 56, borderRadius: 12),
          title: ShimmerItem(height: 14, width: 140),
          subtitle: ShimmerItem(height: 11, width: 80),
        ),
      )),
    );
  }

  void _addToCart(Product product) async {
    try {
      await ref.read(cartServiceProvider).addToCart(product.id, 1);
      if (!mounted) return;
      ref.read(cartRefreshProvider.notifier).state++;
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('تمت إضافة ${product.name} إلى السلة'),
            behavior: SnackBarBehavior.floating,
            duration: const Duration(seconds: 2),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
          ),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: const Text('فشل الإضافة للسلة'),
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
          ),
        );
      }
    }
  }
}
