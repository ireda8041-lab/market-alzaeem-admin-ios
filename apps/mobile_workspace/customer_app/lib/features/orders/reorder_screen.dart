import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'order_detail_screen.dart';

class ReorderScreen extends ConsumerStatefulWidget {
  const ReorderScreen({super.key});

  @override
  ConsumerState<ReorderScreen> createState() => _ReorderScreenState();
}

class _ReorderScreenState extends ConsumerState<ReorderScreen> {
  List<Order> _orders = [];
  bool _loading = true;
  String? _error;
  int _page = 1;
  int _totalPages = 1;
  bool _loadingMore = false;
  final _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _load();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  bool get _hasMore => _page < _totalPages;

  void _onScroll() {
    if (_scrollController.hasClients &&
        _scrollController.position.pixels >= _scrollController.position.maxScrollExtent - 200 &&
        _hasMore &&
        !_loadingMore) {
      _loadMore();
    }
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
      _page = 1;
    });
    try {
      final result = await ref.read(orderServiceProvider).getMyOrders(page: 1, limit: 50);
      if (!mounted) return;
      setState(() {
        _orders = result.orders;
        _totalPages = result.totalPages;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'تعذر تحميل الطلبات';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      setState(() {
        _loading = false;
        _error = errorMessage;
      });
    }
  }

  Future<void> _loadMore() async {
    if (_loadingMore || !_hasMore) return;
    setState(() => _loadingMore = true);
    try {
      final nextPage = _page + 1;
      final result = await ref.read(orderServiceProvider).getMyOrders(page: nextPage, limit: 50);
      if (!mounted) return;
      setState(() {
        _orders.addAll(result.orders);
        _page = nextPage;
        _totalPages = result.totalPages;
        _loadingMore = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loadingMore = false);
    }
  }

  Future<void> _reorder(int orderId) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('إعادة الطلب'),
        content: const Text('سيتم إضافة منتجات هذا الطلب إلى السلة. الاستمرار؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('إلغاء')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('إعادة الطلب')),
        ],
      ),
    );
    if (confirm != true) return;

    try {
      await ref.read(orderServiceProvider).reorder(orderId);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تم النقل إلى السلة!'), backgroundColor: AppTheme.successColor),
      );
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('خطأ في إعادة الطلب'), backgroundColor: Colors.red),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
        appBar: AppBar(title: const Text('إعادة طلب سابق')),
        body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_loading) {
      return ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: 6,
        itemBuilder: (_, __) => const Padding(
          padding: EdgeInsets.only(bottom: 8),
          child: Card(child: ShimmerListTile()),
        ),
      );
    }

    if (_error != null) {
      return ErrorState(
        message: _error!,
        onRetry: _load,
      );
    }

    if (_orders.isEmpty) {
      return const EmptyState(
        icon: Icons.replay_circle_filled_outlined,
        title: 'لا توجد طلبات سابقة',
      );
    }

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.builder(
        controller: _scrollController,
        padding: const EdgeInsets.all(12),
        itemCount: _orders.length + (_loadingMore ? 1 : 0),
        itemBuilder: (_, i) {
          if (_loadingMore && i == _orders.length) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator()),
            );
          }

          final o = _orders[i];
          return Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              leading: CircleAvatar(
                backgroundColor: AppTheme.getStatusColor(o.status).withValues(alpha: 0.15),
                child: Icon(Icons.receipt, color: AppTheme.getStatusColor(o.status), size: 18),
              ),
              title: Text('#${o.orderNumber}', style: const TextStyle(fontWeight: FontWeight.bold)),
              subtitle: Text('${o.items.length} منتج - ${o.formattedTotal} - ${o.createdAt.day}/${o.createdAt.month}/${o.createdAt.year}'),
              trailing: ElevatedButton.icon(
                onPressed: () => _reorder(o.id),
                icon: const Icon(Icons.replay, size: 18),
                label: const Text('إعادة'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.primaryColor,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  minimumSize: Size.zero,
                ),
              ),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => OrderDetailScreen(orderId: o.id))),
            ),
          );
        },
      ),
    );
  }
}
