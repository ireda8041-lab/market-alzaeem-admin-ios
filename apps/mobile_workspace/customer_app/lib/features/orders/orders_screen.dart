import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';
import 'order_detail_screen.dart';
import '../../services/order_status_service.dart' as order_status;

class OrdersScreen extends ConsumerStatefulWidget {
  const OrdersScreen({super.key});

  @override
  ConsumerState<OrdersScreen> createState() => _OrdersScreenState();
}

class _OrdersScreenState extends ConsumerState<OrdersScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final _tabs = ['النشطة', 'السابقة'];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: _tabs.length, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('طلباتي'),
        bottom: TabBar(
          controller: _tabController,
          tabs: _tabs.map((t) => Tab(text: t)).toList(),
          indicatorColor: AppTheme.primaryColor,
          labelColor: AppTheme.primaryColor,
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _OrderListView(statusFilter: 'active'),
          _OrderListView(statusFilter: 'history'),
        ],
      ),
    );
  }
}

class _OrderListView extends ConsumerStatefulWidget {
  final String statusFilter;
  const _OrderListView({required this.statusFilter});

  @override
  ConsumerState<_OrderListView> createState() => __OrderListViewState();
}

class __OrderListViewState extends ConsumerState<_OrderListView> {
  List<Order> _orders = [];
  bool _loading = true;
  String? _error;
  int _page = 1;
  int _totalPages = 1;
  bool _loadingMore = false;
  int? _expandedIndex;
  final _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _loadOrders();
    _scrollController.addListener(_onScroll);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    ref.listen(order_status.orderPollingProvider, (previous, next) {
      if (previous != next && next > 0) {
        _loadOrders();
      }
    });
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

  List<String> get _activeStatuses => ['PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'];

  Future<void> _loadOrders() async {
    setState(() {
      _loading = true;
      _error = null;
      _page = 1;
    });
    try {
      final service = ref.read(orderServiceProvider);
      final statuses = widget.statusFilter == 'active' ? _activeStatuses : null;
      final result = await service.getMyOrders(page: 1, limit: 20, statuses: statuses);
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
      final service = ref.read(orderServiceProvider);
      final nextPage = _page + 1;
      final statuses = widget.statusFilter == 'active' ? _activeStatuses : null;
      final result = await service.getMyOrders(page: nextPage, limit: 20, statuses: statuses);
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

  Future<void> _cancelOrder(int orderId) async {
    final service = ref.read(orderServiceProvider);
    final localContext = context;
    try {
      await service.cancelOrder(orderId);
      _loadOrders();
    } catch (_) {
      ScaffoldMessenger.of(localContext).showSnackBar(
        const SnackBar(content: Text('فشل إلغاء الطلب'), backgroundColor: Colors.red),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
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
        onRetry: _loadOrders,
      );
    }

    if (_orders.isEmpty) {
      return const EmptyState(
        icon: Icons.receipt_long_outlined,
        title: 'لا توجد طلبات',
        subtitle: 'ستظهر طلباتك هنا بعد إتمام أول عملية شراء',
      );
    }

    return RefreshIndicator(
      onRefresh: _loadOrders,
      child: ListView.builder(
        controller: _scrollController,
        padding: const EdgeInsets.all(12),
        itemCount: _orders.length + (_loadingMore ? 1 : 0),
        itemBuilder: (_, index) {
          if (_loadingMore && index == _orders.length) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator()),
            );
          }

          final order = _orders[index];
          final isExpanded = _expandedIndex == index;
          return Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: Column(
              children: [
                InkWell(
                  onTap: () => setState(() => _expandedIndex = isExpanded ? null : index),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    child: Row(children: [
                      CircleAvatar(
                        backgroundColor: AppTheme.getStatusColor(order.status).withValues(alpha: 0.15),
                        child: Icon(Icons.receipt, color: AppTheme.getStatusColor(order.status), size: 20),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text('#${order.orderNumber}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                          const SizedBox(height: 2),
                          Text('${order.items.length} منتجات \u2022 ${order.formattedTotal}', style: const TextStyle(fontSize: 12)),
                        ]),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: AppTheme.getStatusColor(order.status).withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          order.statusLabel,
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppTheme.getStatusColor(order.status)),
                        ),
                      ),
                      const SizedBox(width: 4),
                      AnimatedRotation(
                        turns: isExpanded ? 0.5 : 0,
                        duration: const Duration(milliseconds: 200),
                        child: const Icon(Icons.expand_more, size: 20),
                      ),
                    ]),
                  ),
                ),
                if (isExpanded)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Divider(),
                        ...order.items.map((item) => Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Row(children: [
                            Text('${item.quantity}x', style: const TextStyle(fontWeight: FontWeight.w600)),
                            const SizedBox(width: 8),
                            Expanded(child: Text(item.product.name, style: const TextStyle(fontSize: 13))),
                            Text('${NumberFormat('#,##0.00', 'en_US').format(item.total)} ج.م', style: const TextStyle(fontWeight: FontWeight.w600)),
                          ]),
                        )),
                        const Divider(),
                        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                          const Text('الإجمالي'),
                          Text(order.formattedTotal, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                        ]),
                        const SizedBox(height: 12),
                        SizedBox(
                          width: double.infinity,
                          child: OutlinedButton(
                            onPressed: () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(builder: (_) => OrderDetailScreen(orderId: order.id)),
                              );
                            },
                            style: OutlinedButton.styleFrom(foregroundColor: AppTheme.primaryColor),
                            child: const Text('عرض التفاصيل'),
                          ),
                        ),
                        if (order.status == 'PENDING')
                          Padding(
                            padding: const EdgeInsets.only(top: 8),
                            child: SizedBox(
                              width: double.infinity,
                              child: OutlinedButton(
                                onPressed: () => _cancelOrder(order.id),
                                style: OutlinedButton.styleFrom(foregroundColor: AppTheme.errorColor),
                                child: const Text('إلغاء الطلب'),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}