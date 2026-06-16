import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../providers.dart';
import '../../services/admin_product_service.dart';

class AdminProductsScreen extends ConsumerStatefulWidget {
  const AdminProductsScreen({super.key});

  @override
  ConsumerState<AdminProductsScreen> createState() => _AdminProductsScreenState();
}

class _AdminProductsScreenState extends ConsumerState<AdminProductsScreen> {
  final _searchCtrl = TextEditingController();
  List<AdminProduct> _products = [];
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;
  int _page = 1;
  int _totalPages = 1;
  final _scrollController = ScrollController();
  bool _showLowStockOnly = false;

  @override
  void initState() {
    super.initState();
    _load();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  bool get _hasMore => _page < _totalPages;

  void _onScroll() {
    if (_scrollController.hasClients &&
        _scrollController.position.pixels >= _scrollController.position.maxScrollExtent - 200 &&
        _hasMore && !_loadingMore) {
      _loadMore();
    }
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; _page = 1; });
    try {
      final result = await ref.read(adminProductServiceProvider).getProducts(
        page: 1,
        limit: 20,
        search: _searchCtrl.text.isEmpty ? null : _searchCtrl.text,
        lowStock: _showLowStockOnly ? true : null,
      );
      if (!mounted) return;
      setState(() {
        _products = result.products;
        _totalPages = result.totalPages;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'تعذر تحميل المنتجات';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      setState(() { _error = errorMessage; _loading = false; });
    }
  }

  Future<void> _loadMore() async {
    if (_loadingMore || !_hasMore) return;
    setState(() => _loadingMore = true);
    try {
      final nextPage = _page + 1;
      final result = await ref.read(adminProductServiceProvider).getProducts(
        page: nextPage,
        limit: 20,
        search: _searchCtrl.text.isEmpty ? null : _searchCtrl.text,
        lowStock: _showLowStockOnly ? true : null,
      );
      if (!mounted) return;
      setState(() {
        _products.addAll(result.products);
        _page = nextPage;
        _totalPages = result.totalPages;
        _loadingMore = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loadingMore = false);
    }
  }

  Future<void> _toggleActive(AdminProduct product) async {
    try {
      await ref.read(adminProductServiceProvider).toggleActive(product.id);
      _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('فشل تغيير حالة المنتج'), backgroundColor: Colors.red),
      );
    }
  }

  Future<void> _updateStock(AdminProduct product) async {
    final newStock = await showDialog<int>(
      context: context,
      builder: (ctx) {
        final ctrl = TextEditingController(text: '${product.stock}');
        return AlertDialog(
          title: Text('تحديث مخزون: ${product.name}'),
          content: TextField(
            controller: ctrl,
            decoration: const InputDecoration(labelText: 'الكمية'),
            keyboardType: TextInputType.number,
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
            ElevatedButton(onPressed: () {
              final stock = int.tryParse(ctrl.text);
              Navigator.pop(ctx, stock);
            }, child: const Text('حفظ')),
          ],
        );
      },
    );
    if (newStock == null || newStock < 0) return;
    try {
      await ref.read(adminProductServiceProvider).updateStock(product.id, newStock);
      _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('فشل تحديث المخزون'), backgroundColor: Colors.red),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('إدارة المنتجات'),
        actions: [
          IconButton(
            icon: Icon(_showLowStockOnly ? Icons.warning : Icons.inventory_2),
            tooltip: 'المنتجات منخفضة المخزون',
            onPressed: () {
              setState(() => _showLowStockOnly = !_showLowStockOnly);
              _load();
            },
          ),
        ],
      ),
      body: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            child: TextField(
              controller: _searchCtrl,
              decoration: InputDecoration(
                hintText: 'بحث عن منتج...',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _searchCtrl.text.isNotEmpty
                    ? IconButton(icon: const Icon(Icons.clear), onPressed: () {
                        _searchCtrl.clear();
                        _load();
                      })
                    : null,
              ),
              onSubmitted: (_) => _load(),
            ),
          ),
          if (_showLowStockOnly)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              color: AppTheme.warningColor.withValues(alpha: 0.1),
              child: const Row(children: [
                Icon(Icons.warning_amber, size: 16, color: AppTheme.warningColor),
                SizedBox(width: 6),
                Text('عرض المنتجات منخفضة المخزون فقط', style: TextStyle(fontSize: 12, color: AppTheme.warningColor)),
              ]),
            ),
          Expanded(
            child: _loading
                ? ListView.builder(
                    padding: const EdgeInsets.all(12),
                    itemCount: 6,
                    itemBuilder: (_, __) => const Padding(
                      padding: EdgeInsets.only(bottom: 8),
                      child: Card(child: ShimmerListTile()),
                    ),
                  )
                : _error != null
                    ? ErrorState(message: _error!, onRetry: _load)
                    : _products.isEmpty
                        ? const EmptyState(icon: Icons.inventory_2, title: 'لا توجد منتجات')
                        : RefreshIndicator(
                            onRefresh: _load,
                            child: ListView.builder(
                              controller: _scrollController,
                              padding: const EdgeInsets.all(12),
                              itemCount: _products.length + (_loadingMore ? 1 : 0),
                              itemBuilder: (_, index) {
                                if (_loadingMore && index == _products.length) {
                                  return const Padding(
                                    padding: EdgeInsets.all(16),
                                    child: Center(child: CircularProgressIndicator()),
                                  );
                                }
                                final product = _products[index];
                                return _ProductCard(
                                  product: product,
                                  onToggleActive: () => _toggleActive(product),
                                  onUpdateStock: () => _updateStock(product),
                                );
                              },
                            ),
                          ),
          ),
        ],
      ),
    );
  }
}

class _ProductCard extends StatelessWidget {
  final AdminProduct product;
  final VoidCallback onToggleActive;
  final VoidCallback onUpdateStock;

  const _ProductCard({
    required this.product,
    required this.onToggleActive,
    required this.onUpdateStock,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: SizedBox(
              width: 60,
              height: 60,
              child: product.imageUrl != null
                  ? CachedNetworkImage(imageUrl: product.imageUrl!, fit: BoxFit.cover, errorWidget: (_, __, ___) => Container(color: Colors.grey.shade200, child: const Icon(Icons.image, color: Colors.grey)))
                  : Container(color: Colors.grey.shade200, child: const Icon(Icons.image, color: Colors.grey)),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(children: [
                  Expanded(
                    child: Text(product.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14), maxLines: 2, overflow: TextOverflow.ellipsis),
                  ),
                  if (product.isLowStock)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(color: AppTheme.warningColor.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(6)),
                      child: Text('منخفض', style: TextStyle(fontSize: 10, color: AppTheme.warningColor, fontWeight: FontWeight.w600)),
                    ),
                ]),
                const SizedBox(height: 4),
                Text(product.formattedPrice, style: const TextStyle(fontWeight: FontWeight.bold, color: AppTheme.primaryColor)),
                const SizedBox(height: 2),
                Row(children: [
                  Icon(Icons.inventory, size: 12, color: Colors.grey.shade500),
                  const SizedBox(width: 4),
                  Text('المخزون: ${product.stock}', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                  const SizedBox(width: 12),
                  Container(
                    width: 10,
                    height: 10,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: product.isActive ? AppTheme.successColor : AppTheme.errorColor,
                    ),
                  ),
                  const SizedBox(width: 4),
                  Text(product.isActive ? 'نشط' : 'غير نشط', style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
                ]),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Column(children: [
            SizedBox(
              width: 36,
              height: 36,
              child: IconButton(
                onPressed: onToggleActive,
                icon: Icon(
                  product.isActive ? Icons.visibility : Icons.visibility_off,
                  size: 18,
                  color: product.isActive ? AppTheme.primaryColor : Colors.grey,
                ),
                padding: EdgeInsets.zero,
              ),
            ),
            SizedBox(
              width: 36,
              height: 36,
              child: IconButton(
                onPressed: onUpdateStock,
                icon: const Icon(Icons.edit, size: 16),
                padding: EdgeInsets.zero,
                color: AppTheme.infoColor,
              ),
            ),
          ]),
        ]),
      ),
    );
  }
}
