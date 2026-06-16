import 'dart:async';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';
import '../../providers.dart';
import 'order_detail_screen.dart';

final _statusFilterProvider = StateProvider<String>((ref) => 'ALL');
final _searchQueryProvider = StateProvider<String>((ref) => '');

class NewOrdersScreen extends ConsumerStatefulWidget {
  const NewOrdersScreen({super.key});

  @override
  ConsumerState<NewOrdersScreen> createState() => _NewOrdersScreenState();
}

class _NewOrdersScreenState extends ConsumerState<NewOrdersScreen> {
  final _branchCtrl = TextEditingController();
  final _searchCtrl = TextEditingController();
  List<Order> _orders = [];
  bool _loading = true;
  String? _error;
  int _page = 1;
  int _totalPages = 1;
  bool _loadingMore = false;
  final _scrollController = ScrollController();
  Timer? _autoRefreshTimer;
  int? _selectedBranchId;

  final _statusOptions = [
    'ALL', 'PENDING', 'ACCEPTED', 'PREPARING', 'READY',
    'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REJECTED',
  ];

  final _statusLabels = {
    'ALL': 'الكل',
    'PENDING': 'قيد الانتظار',
    'ACCEPTED': 'مقبول',
    'PREPARING': 'قيد التحضير',
    'READY': 'جاهز',
    'OUT_FOR_DELIVERY': 'خرج للتوصيل',
    'DELIVERED': 'تم التوصيل',
    'CANCELLED': 'ملغي',
    'REJECTED': 'مرفوض',
  };

  @override
  void initState() {
    super.initState();
    _loadOrders();
    _scrollController.addListener(_onScroll);
    _autoRefreshTimer = Timer.periodic(const Duration(seconds: 30), (_) {
      _loadOrders(silent: true);
    });
  }

  @override
  void dispose() {
    _scrollController.dispose();
    _autoRefreshTimer?.cancel();
    _branchCtrl.dispose();
    _searchCtrl.dispose();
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

  Future<void> _loadOrders({bool silent = false}) async {
    if (!silent) {
      setState(() { _loading = true; _error = null; _page = 1; });
    }
    try {
      final status = ref.read(_statusFilterProvider);
      final search = ref.read(_searchQueryProvider);
      final result = await ref.read(adminOrderServiceProvider).getOrders(
        page: 1,
        limit: 20,
        status: status == 'ALL' ? null : status,
        branchId: _selectedBranchId,
        search: search.isEmpty ? null : search,
      );
      if (!mounted) return;
      setState(() {
        _orders = result.orders;
        _totalPages = result.totalPages;
        _loading = false;
      });
      final pendingCount = status == 'ALL' || status == 'PENDING'
          ? (_orders.where((o) => o.status == 'PENDING').length)
          : 0;
      if (!silent && pendingCount > 0) {
        ref.read(newOrdersCountProvider.notifier).state = pendingCount;
      }
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'تعذر تحميل الطلبات';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      if (!silent) setState(() { _loading = false; _error = errorMessage; });
    }
  }

  Future<void> _loadMore() async {
    if (_loadingMore || !_hasMore) return;
    setState(() => _loadingMore = true);
    try {
      final nextPage = _page + 1;
      final status = ref.read(_statusFilterProvider);
      final search = ref.read(_searchQueryProvider);
      final result = await ref.read(adminOrderServiceProvider).getOrders(
        page: nextPage,
        limit: 20,
        status: status == 'ALL' ? null : status,
        branchId: _selectedBranchId,
        search: search.isEmpty ? null : search,
      );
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

  String _formatTimeAgo(DateTime dt) {
    final diff = DateTime.now().difference(dt);
    if (diff.inMinutes < 1) return 'الآن';
    if (diff.inMinutes < 60) return 'منذ ${diff.inMinutes} دقيقة';
    if (diff.inHours < 24) return 'منذ ${diff.inHours} ساعة';
    if (diff.inDays < 7) return 'منذ ${diff.inDays} يوم';
    return DateFormat('d/M/y').format(dt);
  }

  void _showStatusFilter() {
    showModalBottomSheet(
      context: context,
      builder: (ctx) => Column(
        mainAxisSize: MainAxisSize.min,
        children: _statusOptions.map((s) => ListTile(
          title: Text(_statusLabels[s]!),
          trailing: ref.watch(_statusFilterProvider) == s ? const Icon(Icons.check, color: AppTheme.primaryColor) : null,
          onTap: () {
            ref.read(_statusFilterProvider.notifier).state = s;
            Navigator.pop(ctx);
            _loadOrders();
          },
        )).toList(),
      ),
    );
  }

  void _showBranchFilter() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('اختر الفرع'),
        content: TextField(
          controller: _branchCtrl,
          decoration: const InputDecoration(
            labelText: 'رقم الفرع',
            hintText: 'اترك فارغاً لجميع الفروع',
          ),
          keyboardType: TextInputType.number,
        ),
        actions: [
          TextButton(onPressed: () {
            setState(() { _selectedBranchId = null; });
            Navigator.pop(ctx);
            _loadOrders();
          }, child: const Text('الكل')),
          ElevatedButton(onPressed: () {
            final id = int.tryParse(_branchCtrl.text);
            setState(() { _selectedBranchId = id; });
            Navigator.pop(ctx);
            _loadOrders();
          }, child: const Text('تصفية')),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final currentStatus = ref.watch(_statusFilterProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('الطلبات'),
        actions: [
          IconButton(
            icon: const Icon(Icons.filter_list),
            onPressed: _showStatusFilter,
          ),
          IconButton(
            icon: const Icon(Icons.store),
            onPressed: _showBranchFilter,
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
                hintText: 'بحث برقم الطلب أو رقم العميل',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _searchCtrl.text.isNotEmpty
                    ? IconButton(icon: const Icon(Icons.clear), onPressed: () {
                        _searchCtrl.clear();
                        ref.read(_searchQueryProvider.notifier).state = '';
                        _loadOrders();
                      })
                    : null,
              ),
              onSubmitted: (v) {
                ref.read(_searchQueryProvider.notifier).state = v;
                _loadOrders();
              },
            ),
          ),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Text(
              'الحالة: ${_statusLabels[currentStatus]}',
              style: TextStyle(fontSize: 13, color: Colors.grey.shade600),
            ),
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
                    ? ErrorState(message: _error!, onRetry: _loadOrders)
                    : _orders.isEmpty
                        ? const EmptyState(
                            icon: Icons.receipt_long_outlined,
                            title: 'لا توجد طلبات',
                            subtitle: 'لم يتم العثور على طلبات',
                          )
                        : RefreshIndicator(
                            onRefresh: () => _loadOrders(),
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
                                return _OrderCard(
                                  order: _orders[index],
                                  timeAgo: _formatTimeAgo(_orders[index].createdAt),
                                  onTap: () async {
                                    final result = await Navigator.push<bool>(
                                      context,
                                      MaterialPageRoute(
                                        builder: (_) => OrderDetailScreen(orderId: _orders[index].id),
                                      ),
                                    );
                                    if (result == true) _loadOrders();
                                  },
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

class _OrderCard extends StatelessWidget {
  final Order order;
  final String timeAgo;
  final VoidCallback onTap;

  const _OrderCard({required this.order, required this.timeAgo, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: AppTheme.getStatusColor(order.status).withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(Icons.receipt, color: AppTheme.getStatusColor(order.status), size: 20),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('#${order.orderNumber}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                    const SizedBox(height: 2),
                    Text(timeAgo, style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                  ]),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: AppTheme.getStatusColor(order.status).withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    order.statusLabel,
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppTheme.getStatusColor(order.status)),
                  ),
                ),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Icon(Icons.person_outline, size: 14, color: Colors.grey.shade500),
                const SizedBox(width: 4),
                Text(order.userName ?? 'عميل', style: const TextStyle(fontSize: 13)),
                const SizedBox(width: 16),
                Icon(Icons.phone, size: 14, color: Colors.grey.shade500),
                const SizedBox(width: 4),
                Text(order.userPhone ?? '', style: const TextStyle(fontSize: 13)),
              ]),
              const SizedBox(height: 8),
              Row(children: [
                Text(order.formattedTotal, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                const Spacer(),
                Text('${order.items.length} منتجات', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                if (order.branchName != null) ...[
                  const SizedBox(width: 12),
                  Icon(Icons.store, size: 14, color: Colors.grey.shade500),
                  const SizedBox(width: 4),
                  Text(order.branchName!, style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                ],
              ]),
            ],
          ),
        ),
      ),
    );
  }
}
