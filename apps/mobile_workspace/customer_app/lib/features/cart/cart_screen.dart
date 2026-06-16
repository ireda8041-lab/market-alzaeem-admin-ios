import 'dart:async';
import 'dart:io';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import '../checkout/checkout_screen.dart';

class CartScreen extends ConsumerStatefulWidget {
  const CartScreen({super.key});

  @override
  ConsumerState<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends ConsumerState<CartScreen> {
  Cart? _cart;
  double _subtotal = 0;
  int _itemCount = 0;
  bool _loading = true;
  bool _hasError = false;
  String? _errorMessage;
  Set<int> _unavailableItems = {};
  Set<int> _priceChangedItems = {};
  Set<int> _lowStockItems = {};
  Set<int> _outOfStockItems = {};
  Timer? _debounceTimer;

  @override
  void initState() {
    super.initState();
    _loadCart();
    ref.listen<int>(cartRefreshProvider, (_, __) {
      if (mounted) _loadCart();
    });
  }

  @override
  void dispose() {
    _debounceTimer?.cancel();
    super.dispose();
  }

  Future<void> _loadCart() async {
    setState(() => _loading = true);
    try {
      final service = ref.read(cartServiceProvider);
      final result = await service.getCart();
      if (!mounted) return;
      setState(() {
        _cart = result.cart;
        _subtotal = result.subtotal;
        _itemCount = result.itemCount;
        _loading = false;
      });
      _validateCartItems();
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'حدث خطأ في تحميل العربة. حاول مرة أخرى';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      } else if (e.toString().contains('Unauthorized')) {
        errorMessage = 'يرجى تسجيل الدخول أولاً';
      }
      setState(() {
        _loading = false;
        _hasError = true;
        _errorMessage = errorMessage;
      });
    }
  }

  void _validateCartItems() {
    if (_cart == null) return;
    final unavailable = <int>{};
    final lowStock = <int>{};
    final outOfStock = <int>{};
    final priceChanged = <int>{};
    for (final item in _cart!.items) {
      if (!item.product.isActive) unavailable.add(item.id);
      if (!item.product.inStock) outOfStock.add(item.id);
      if (item.product.isLowStock) lowStock.add(item.id);
      if (item.unitPrice != null && (item.unitPrice! - item.product.price).abs() > 0.005) {
        priceChanged.add(item.id);
      }
    }
    setState(() {
      _unavailableItems = unavailable;
      _outOfStockItems = outOfStock;
      _priceChangedItems = priceChanged;
      _lowStockItems = lowStock;
    });
  }

  void _debouncedUpdate(int itemId, int newQty) {
    _debounceTimer?.cancel();
    _debounceTimer = Timer(const Duration(milliseconds: 300), () {
      _updateQuantity(itemId, newQty);
    });
  }

  Future<void> _updateQuantity(int itemId, int newQty) async {
    try {
      final service = ref.read(cartServiceProvider);
      if (newQty <= 0) {
        await service.removeFromCart(itemId);
      } else {
        await service.updateCartItem(itemId, newQty);
      }
      if (!mounted) return;
      await _loadCart();
      ref.read(cartRefreshProvider.notifier).state++;
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('فشل تحديث الكمية: ${e.toString().replaceAll('Exception: ', '')}'), behavior: SnackBarBehavior.floating),
      );
    }
  }

  Future<void> _removeItem(int itemId) async {
    try {
      await ref.read(cartServiceProvider).removeFromCart(itemId);
      if (!mounted) return;
      await _loadCart();
      ref.read(cartRefreshProvider.notifier).state++;
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('فشل حذف المنتج: ${e.toString().replaceAll('Exception: ', '')}'), behavior: SnackBarBehavior.floating),
      );
    }
  }

  Future<void> _clearCart() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('تفريغ السلة'),
        content: const Text('هل تريد إزالة جميع المنتجات من السلة؟'),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('إلغاء')),
          ElevatedButton(onPressed: () => Navigator.of(ctx).pop(true), child: const Text('تفريغ')),
        ],
      ),
    );
    if (confirmed == true) {
      try {
        await ref.read(cartServiceProvider).clearCart();
        if (!mounted) return;
        await _loadCart();
        ref.read(cartRefreshProvider.notifier).state++;
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('فشل تفريغ السلة: ${e.toString().replaceAll('Exception: ', '')}'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return Scaffold(appBar: AppBar(title: const Text('السلة')), body: const Center(child: CircularProgressIndicator()));
    }

    if (_hasError) {
      return Scaffold(
        appBar: AppBar(title: const Text('السلة')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(32),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.cloud_off_rounded, size: 64, color: Colors.grey.shade300),
                const SizedBox(height: 16),
                Text(_errorMessage!, textAlign: TextAlign.center, style: TextStyle(color: Colors.grey.shade600, fontSize: 16)),
                const SizedBox(height: 24),
                ElevatedButton.icon(
                  onPressed: () {
                    setState(() { _hasError = false; _loading = true; });
                    _loadCart();
                  },
                  icon: const Icon(Icons.refresh),
                  label: const Text('إعادة المحاولة'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final items = _cart?.items ?? [];
    final hasIssues = _unavailableItems.isNotEmpty || _priceChangedItems.isNotEmpty || _lowStockItems.isNotEmpty || _outOfStockItems.isNotEmpty;

    return Scaffold(
      appBar: AppBar(
        title: Text(items.isEmpty ? 'السلة' : 'السلة ($_itemCount)'),
        actions: items.isNotEmpty ? [IconButton(icon: const Icon(Icons.delete_outline), onPressed: _clearCart, tooltip: 'تفريغ الكل')] : [],
      ),
      body: items.isEmpty
          ? RefreshIndicator(
              onRefresh: _loadCart,
              child: ListView(physics: const AlwaysScrollableScrollPhysics(), children: [
                SizedBox(height: MediaQuery.of(context).size.height * 0.25),
                Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.shopping_cart_outlined, size: 80, color: Colors.grey.shade300),
                      const SizedBox(height: 16),
                      Text('سلتك فارغة', style: TextStyle(fontSize: 16, color: Colors.grey.shade500)),
                      const SizedBox(height: 8),
                      Text('أضف منتجات لبدء التسوق', style: TextStyle(fontSize: 13, color: Colors.grey.shade400)),
                      const SizedBox(height: 24),
                      ElevatedButton.icon(
                        onPressed: () => ref.read(selectedTabProvider.notifier).state = 0,
                        icon: const Icon(Icons.shopping_bag_outlined),
                        label: const Text('ابدأ التسوق'),
                      ),
                    ],
                  ),
                ),
              ]),
            )
            : Column(
              children: [
                if (hasIssues)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    color: Colors.orange.shade50,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (_unavailableItems.isNotEmpty || _outOfStockItems.isNotEmpty)
                          Text('بعض المنتجات غير متوفرة', style: TextStyle(color: Colors.red.shade700, fontSize: 13)),
                        if (_priceChangedItems.isNotEmpty)
                          Text('تغيرت أسعار بعض المنتجات', style: TextStyle(color: Colors.orange.shade700, fontSize: 13)),
                        if (_lowStockItems.isNotEmpty)
                          Text('بعض المنتجات أوشكت على النفاد', style: TextStyle(color: Colors.orange.shade700, fontSize: 13)),
                      ],
                    ),
                  ),
                Expanded(
                  child: RefreshIndicator(
                    onRefresh: _loadCart,
                    child: ListView.builder(
                    padding: const EdgeInsets.all(12),
                    itemCount: items.length,
                    itemBuilder: (context, index) {
                      final item = items[index];
                      final isUnavailable = _unavailableItems.contains(item.id) || _outOfStockItems.contains(item.id);
                      final isPriceChanged = _priceChangedItems.contains(item.id);
                      final isLowStock = _lowStockItems.contains(item.id);
                      final isOutOfStock = _outOfStockItems.contains(item.id);

                      return Dismissible(
                        key: Key(item.id.toString()),
                        direction: DismissDirection.endToStart,
                        background: Container(
                          color: Colors.red, alignment: Alignment.centerRight, padding: const EdgeInsets.only(right: 20),
                          child: const Icon(Icons.delete, color: Colors.white),
                        ),
                        onDismissed: (_) {
                          _removeItem(item.id);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('تم حذف ${item.product.name}'), behavior: SnackBarBehavior.floating, duration: const Duration(seconds: 2)),
                          );
                        },
                        child: Card(
                          margin: const EdgeInsets.only(bottom: 8),
                          color: isUnavailable ? Colors.grey.shade100 : null,
                          child: ListTile(
                            leading: Container(
                              width: 56, height: 56,
                              decoration: BoxDecoration(borderRadius: BorderRadius.circular(8), color: Colors.grey.shade100),
                              child: item.product.imageUrl != null
                                  ? ClipRRect(borderRadius: BorderRadius.circular(8), child: CachedNetworkImage(imageUrl: item.product.imageUrl!, fit: BoxFit.cover))
                                  : Icon(Icons.image, color: Colors.grey.shade400),
                            ),
                            title: Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    item.product.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 14, fontWeight: FontWeight.w500,
                                      decoration: isUnavailable ? TextDecoration.lineThrough : null,
                                    ),
                                  ),
                                ),
                                if (isOutOfStock)
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                    decoration: BoxDecoration(color: Colors.red.shade100, borderRadius: BorderRadius.circular(4)),
                                    child: Text('غير متوفر', style: TextStyle(fontSize: 10, color: Colors.red.shade700)),
                                  )
                                else if (isLowStock)
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                    decoration: BoxDecoration(color: Colors.orange.shade100, borderRadius: BorderRadius.circular(4)),
                                    child: Text('مخزون محدود', style: TextStyle(fontSize: 10, color: Colors.orange.shade700)),
                                  ),
                                if (isPriceChanged)
                                  Padding(
                                    padding: const EdgeInsets.only(right: 4),
                                    child: Icon(Icons.warning_amber_rounded, size: 18, color: Colors.orange.shade700),
                                  ),
                              ],
                            ),
                            subtitle: Row(
                              children: [
                                Text(
                                  '${(item.product.price * item.quantity).toStringAsFixed(2)} ج.م',
                                  style: TextStyle(
                                    color: isUnavailable ? Colors.grey : AppTheme.primaryColor,
                                    fontWeight: FontWeight.bold,
                                    decoration: isPriceChanged ? TextDecoration.lineThrough : null,
                                  ),
                                ),
                                if (isUnavailable) ...[
                                  const SizedBox(width: 8),
                                  Text('غير متوفر', style: TextStyle(fontSize: 11, color: Colors.red.shade500)),
                                ],
                                const Spacer(),
                                if (!isUnavailable) ...[
                                  IconButton(
                                    icon: const Icon(Icons.remove, size: 18),
                                    onPressed: () => _debouncedUpdate(item.id, item.quantity - 1),
                                    padding: EdgeInsets.zero, constraints: const BoxConstraints(),
                                  ),
                                  Text('${item.quantity}', style: const TextStyle(fontWeight: FontWeight.w600)),
                                  IconButton(
                                    icon: const Icon(Icons.add, size: 18),
                                    onPressed: () => _debouncedUpdate(item.id, item.quantity + 1),
                                    padding: EdgeInsets.zero, constraints: const BoxConstraints(),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),
              Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 10, offset: const Offset(0, -2))],
                  ),
                  child: SafeArea(
                    child: Column(
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text('المجموع', style: TextStyle(fontSize: 16)),
                            Text('${_subtotal.toStringAsFixed(2)} ج.م', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text('العدد', style: TextStyle(fontSize: 13, color: Colors.grey.shade500)),
                            Text('$_itemCount منتجات', style: TextStyle(fontSize: 13, color: Colors.grey.shade500)),
                          ],
                        ),
                        const Divider(height: 24),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            onPressed: hasIssues ? null : () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const CheckoutScreen())),
                            style: ElevatedButton.styleFrom(disabledBackgroundColor: Colors.grey.shade300),
                            child: Text(hasIssues ? 'مراجعة مشاكل السلة' : 'متابعة الشراء'),
                          ),
                        ),
                        if (hasIssues)
                          Padding(
                            padding: const EdgeInsets.only(top: 6),
                            child: Text('الرجاء إزالة أو تحديث المنتجات المتأثرة', style: TextStyle(fontSize: 11, color: Colors.orange.shade600)),
                          ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
    );
  }
}
