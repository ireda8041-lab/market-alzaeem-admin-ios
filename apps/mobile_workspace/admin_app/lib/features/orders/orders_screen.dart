import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:url_launcher/url_launcher.dart';

 
final ordersFilterProvider = StateProvider.autoDispose((ref) => _OrderFilter());
final ordersProvider = FutureProvider.autoDispose.family<List<Order>, String>((ref, status) async {
  final filter = ref.watch(ordersFilterProvider);
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/admin/orders', queryParameters: {
    'status': status,
    'page': filter.page.toString(),
    'limit': '20',
    if (filter.search.isNotEmpty) 'search': filter.search,
    if (filter.branchId != null) 'branchId': filter.branchId.toString(),
  });
  if (response.data['success'] == true) {
    return (response.data['data']['orders'] as List)
        .map((e) => Order.fromJson(e))
        .toList();
  }
  return [];
});

final branchesProvider = FutureProvider.autoDispose<List<Branch>>((ref) async {
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/admin/branches');
  if (response.data['success'] == true) {
    return (response.data['data']['branches'] as List)
        .map((e) => Branch.fromJson(e))
        .toList();
  }
  return [];
});

class _OrderFilter {
  final int page;
  final String search;
  final int? branchId;

  _OrderFilter({this.page = 1, this.search = '', this.branchId});

  _OrderFilter copyWith({int? page, String? search, int? branchId}) {
    return _OrderFilter(
      page: page ?? this.page,
      search: search ?? this.search,
      branchId: branchId ?? this.branchId,
    );
  }
}

// -------- Branch Model --------
class Branch {
  final int id;
  final String name;

  Branch({required this.id, required this.name});

  factory Branch.fromJson(Map<String, dynamic> json) => Branch(
    id: json['id'],
    name: json['name'] ?? '',
  );
}

// -------- Status Config --------
class _StatusConfig {
  final String status;
  final String label;
  final Color color;

  const _StatusConfig({required this.status, required this.label, required this.color});
}

const _statuses = [
  _StatusConfig(status: 'PENDING', label: 'جديد', color: Color(0xFFF59E0B)),
  _StatusConfig(status: 'ACCEPTED', label: 'مقبول', color: Color(0xFF3B82F6)),
  _StatusConfig(status: 'PREPARING', label: 'قيد التحضير', color: Color(0xFF8B5CF6)),
  _StatusConfig(status: 'READY', label: 'جاهز', color: Color(0xFF10B981)),
  _StatusConfig(status: 'OUT_FOR_DELIVERY', label: 'قيد التوصيل', color: Color(0xFF6366F1)),
  _StatusConfig(status: 'DELIVERED', label: 'تم التوصيل', color: Color(0xFF059669)),
  _StatusConfig(status: 'CANCELLED', label: 'ملغي', color: Color(0xFFEF4444)),
];

// -------- Main Screen --------
class OrdersScreen extends ConsumerStatefulWidget {
  const OrdersScreen({super.key});

  @override
  ConsumerState<OrdersScreen> createState() => _OrdersScreenState();
}

class _OrdersScreenState extends ConsumerState<OrdersScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final _searchController = TextEditingController();
  final _noteController = TextEditingController();
  String _searchQuery = '';
  int? _selectedBranchId;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: _statuses.length, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    _searchController.dispose();
    _noteController.dispose();
    super.dispose();
  }

  void _search(String query) {
    _searchQuery = query;
    ref.read(ordersFilterProvider.notifier).update((state) => state.copyWith(search: query, page: 1));
  }

  void _filterByBranch(int? branchId) {
    _selectedBranchId = branchId;
    ref.read(ordersFilterProvider.notifier).update((state) => state.copyWith(branchId: branchId, page: 1));
  }

  void _confirmAction(int orderId, String newStatus) {
    final labels = {
      'ACCEPTED': 'قبول',
      'REJECTED': 'رفض',
      'PREPARING': 'بدء التحضير',
      'CANCELLED': 'إلغاء',
    };
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('${labels[newStatus] ?? newStatus} الطلب؟'),
        content: TextField(
          controller: _noteController,
          decoration: const InputDecoration(labelText: 'ملاحظة (اختياري)', border: OutlineInputBorder()),
          maxLines: 2,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              _updateStatus(orderId, newStatus, _noteController.text);
              _noteController.clear();
            },
            child: Text(labels[newStatus] ?? newStatus),
          ),
        ],
      ),
    );
  }

  Future<void> _updateStatus(int orderId, String status, [String? note]) async {
    try {
      final client = ref.read(apiClientProvider);
      final data = <String, dynamic>{'status': status};
      if (note != null && note.isNotEmpty) data['adminNote'] = note;
      await client.patch('/api/admin/orders/$orderId', data: data);
      ref.invalidate(ordersProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('تم تحديث الطلب')));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('فشل التحديث: $e'), backgroundColor: Colors.red));
      }
    }
  }

  void _callCustomer(String phone) async {
    final uri = Uri.parse('tel:$phone');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('الطلبات', style: TextStyle(fontWeight: FontWeight.bold)),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(100),
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: TextField(
                  controller: _searchController,
                  decoration: InputDecoration(
                    hintText: 'بحث برقم الطلب أو رقم العميل...',
                    prefixIcon: const Icon(Icons.search, size: 20),
                    suffixIcon: _searchQuery.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear, size: 18),
                            onPressed: () { _searchController.clear(); _search(''); },
                          )
                        : null,
                    filled: true,
                    fillColor: Colors.grey.shade100,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                    contentPadding: const EdgeInsets.symmetric(vertical: 10),
                  ),
                  style: const TextStyle(fontSize: 14),
                  onSubmitted: _search,
                ),
              ),
              const SizedBox(height: 8),
              ref.watch(branchesProvider).when(
                data: (branches) => SizedBox(
                  height: 36,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    children: [
                      _BranchChip(label: 'الكل', selected: _selectedBranchId == null, onTap: () => _filterByBranch(null)),
                      ...branches.map((b) => _BranchChip(
                        label: b.name,
                        selected: _selectedBranchId == b.id,
                        onTap: () => _filterByBranch(b.id == _selectedBranchId ? null : b.id),
                      )),
                    ],
                  ),
                ),
                loading: () => const SizedBox(height: 36),
                error: (_, __) => const SizedBox(height: 36),
              ),
              const SizedBox(height: 4),
              TabBar(
                controller: _tabController,
                isScrollable: true,
                tabAlignment: TabAlignment.start,
                tabs: _statuses.map((s) => Tab(text: s.label)).toList(),
                indicatorColor: const Color(0xFF1F2937),
                labelColor: const Color(0xFF1F2937),
                unselectedLabelColor: Colors.grey,
                labelStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: _statuses.map((s) => _OrderListView(
          status: s.status,
          statusConfig: s,
          onStatusChange: _confirmAction,
          onCall: _callCustomer,
        )).toList(),
      ),
    );
  }
}

class _BranchChip extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _BranchChip({required this.label, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(left: 6),
      child: Material(
        color: selected ? const Color(0xFF1F2937) : Colors.grey.shade200,
        borderRadius: BorderRadius.circular(20),
        child: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            child: Text(label, style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w500,
              color: selected ? Colors.white : Colors.grey.shade700,
            )),
          ),
        ),
      ),
    );
  }
}

// -------- Order List View --------
class _OrderListView extends ConsumerWidget {
  final String status;
  final _StatusConfig statusConfig;
  final Function(int, String) onStatusChange;
  final Function(String) onCall;

  const _OrderListView({
    required this.status,
    required this.statusConfig,
    required this.onStatusChange,
    required this.onCall,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final ordersAsync = ref.watch(ordersProvider(status));

    return ordersAsync.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerLoading(child: Column(children: [
          ShimmerProductCard(), ShimmerProductCard(), ShimmerProductCard(),
        ])),
      ),
      error: (err, stack) => ErrorState(
        message: 'فشل تحميل الطلبات',
        onRetry: () => ref.invalidate(ordersProvider(status)),
      ),
      data: (orders) {
        if (orders.isEmpty) {
          return EmptyState(
            icon: Icons.receipt_long,
            title: 'لا توجد طلبات',
            subtitle: 'لا توجد طلبات بهذه الحالة',
          );
        }

        return RefreshIndicator(
          onRefresh: () async => ref.invalidate(ordersProvider(status)),
          child: ListView.builder(
            padding: const EdgeInsets.all(12),
            itemCount: orders.length + 1,
            itemBuilder: (context, index) {
              if (index == orders.length) {
                return const Padding(
                  padding: EdgeInsets.all(16),
                  child: Center(child: Text('تم تحميل كل الطلبات', style: TextStyle(color: Colors.grey, fontSize: 12))),
                );
              }
              final order = orders[index];
              return _OrderCard(
                order: order,
                statusConfig: statusConfig,
                onStatusChange: (newStatus) => onStatusChange(order.id, newStatus),
                onCall: () => onCall(order.userPhone ?? ''),
              );
            },
          ),
        );
      },
    );
  }
}

// -------- Order Card --------
class _OrderCard extends StatelessWidget {
  final Order order;
  final _StatusConfig statusConfig;
  final void Function(String) onStatusChange;
  final VoidCallback onCall;

  const _OrderCard({
    required this.order,
    required this.statusConfig,
    required this.onStatusChange,
    required this.onCall,
  });

  Color _statusBgColor(Color c) => c.withValues(alpha: 0.12);

  Widget _actionButton(String label, IconData icon, VoidCallback onTap, {Color? color}) {
    return SizedBox(
      width: 70,
      child: ElevatedButton.icon(
        onPressed: onTap,
        icon: Icon(icon, size: 16),
        label: Text(label, style: const TextStyle(fontSize: 10)),
        style: ElevatedButton.styleFrom(
          foregroundColor: color ?? Colors.white,
          backgroundColor: color ?? const Color(0xFF1F2937),
          padding: const EdgeInsets.symmetric(vertical: 4),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final nextStatus = order.nextStatus;
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      elevation: 1,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: () => _showOrderDetail(context),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header - Order number + status + time
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: _statusBgColor(statusConfig.color),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(statusConfig.label, style: TextStyle(
                      fontSize: 11, fontWeight: FontWeight.bold, color: statusConfig.color,
                    )),
                  ),
                  const Spacer(),
                  Text('#${order.orderNumber}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                ],
              ),
              const SizedBox(height: 10),

              // Customer info
              Row(
                children: [
                  const Icon(Icons.person_outline, size: 16, color: Colors.grey),
                  const SizedBox(width: 6),
                  Expanded(child: Text(order.userName ?? 'عميل', style: const TextStyle(fontSize: 13))),
                ],
              ),
              if (order.userPhone != null) ...[
                const SizedBox(height: 4),
                Row(
                  children: [
                    const Icon(Icons.phone_outlined, size: 16, color: Colors.grey),
                    const SizedBox(width: 6),
                    GestureDetector(
                      onTap: onCall,
                      child: Text(order.userPhone!, style: const TextStyle(fontSize: 13, color: Color(0xFF3B82F6))),
                    ),
                  ],
                ),
              ],
              const SizedBox(height: 6),

              // Items summary
              Row(
                children: [
                  const Icon(Icons.production_quantity_limits, size: 16, color: Colors.grey),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text('${order.items.length} منتج', style: const TextStyle(fontSize: 12, color: Colors.grey)),
                  ),
                  Text(order.formattedTotal, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                ],
              ),

              // Payment method
              if (order.addressToShip.isNotEmpty) ...[
                const SizedBox(height: 4),
                Row(
                  children: [
                    const Icon(Icons.location_on_outlined, size: 16, color: Colors.grey),
                    const SizedBox(width: 6),
                    Expanded(child: Text(order.addressToShip, style: const TextStyle(fontSize: 12, color: Colors.grey), maxLines: 1, overflow: TextOverflow.ellipsis)),
                  ],
                ),
              ],

              // Customer note
              if (order.customerNote != null && order.customerNote!.isNotEmpty) ...[
                const SizedBox(height: 6),
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: Colors.amber.shade50,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.note_alt_outlined, size: 16, color: Colors.amber),
                      const SizedBox(width: 6),
                      Expanded(child: Text(order.customerNote!, style: const TextStyle(fontSize: 12, color: Colors.brown))),
                    ],
                  ),
                ),
              ],

              // Actions
              if (nextStatus != null) ...[
                const SizedBox(height: 10),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    _actionButton(nextStatus.label, nextStatus.icon, () => onStatusChange(nextStatus.status), color: nextStatus.color),
                    if (order.status == 'PENDING')
                      _actionButton('رفض', Icons.close, () => onStatusChange('REJECTED'), color: Colors.red),
                    _actionButton('اتصال', Icons.phone, onCall, color: const Color(0xFF22C55E)),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  void _showOrderDetail(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => DraggableScrollableSheet(
        initialChildSize: 0.7,
        maxChildSize: 0.9,
        minChildSize: 0.4,
        expand: false,
        builder: (_, scrollController) => Padding(
          padding: const EdgeInsets.all(16),
          child: ListView(
            controller: scrollController,
            children: [
              // Order number
              Center(child: Text('#${order.orderNumber}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold))),
              const SizedBox(height: 4),
              Center(child: Text(order.statusLabel, style: TextStyle(color: statusConfig.color, fontWeight: FontWeight.w600))),
              const SizedBox(height: 16),

              // Customer
              _detailRow(Icons.person, 'العميل', order.userName ?? '-'),
              _detailRow(Icons.phone, 'الهاتف', order.userPhone ?? '-'),
              _detailRow(Icons.location_on, 'العنوان', order.addressToShip),
              _detailRow(Icons.payment, 'طريقة الدفع', order.paymentMethod),
              _detailRow(Icons.monetization_on, 'الإجمالي', order.formattedTotal),

              // Payment status
              _detailRow(Icons.check_circle_outline, 'حالة الدفع', order.paymentStatusLabel ?? '-'),
              if (order.deliveryFee > 0)
                _detailRow(Icons.local_shipping, 'رسوم التوصيل', '${order.deliveryFee} ج.م'),
              if (order.discountAmount > 0)
                _detailRow(Icons.discount, 'الخصم', '${order.discountAmount} ج.م'),

              const SizedBox(height: 8),
              const Divider(),
              const Text('المنتجات', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
              const SizedBox(height: 8),

              ...order.items.map((item) => Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Row(
                    children: [
                      Expanded(child: Text(item.product.name, style: const TextStyle(fontSize: 13))),
                      Text('${item.quantity} × ${item.unitPrice ?? item.product.price} ج.م', style: const TextStyle(fontSize: 12, color: Colors.grey)),
                      const SizedBox(width: 8),
                      Text('${item.total} ج.م', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                    ],
                  ),
                )),

              const SizedBox(height: 12),
              const Divider(),

              // Customer note
              if (order.customerNote != null && order.customerNote!.isNotEmpty) ...[
                _detailRow(Icons.note_alt, 'ملاحظة العميل', order.customerNote!),
                const SizedBox(height: 12),
              ],

              // Quick actions
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: () { Navigator.pop(ctx); order.nextStatus != null ? onStatusChange(order.nextStatus!.status) : null; },
                      icon: const Icon(Icons.check, size: 18),
                      label: Text(order.nextStatus?.label ?? 'لا يوجد إجراء'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  if (order.userPhone != null)
                    IconButton.filled(
                      onPressed: () { Navigator.pop(ctx); onCall(); },
                      icon: const Icon(Icons.phone, size: 20),
                      style: IconButton.styleFrom(backgroundColor: const Color(0xFF22C55E)),
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _detailRow(IconData icon, String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Icon(icon, size: 18, color: Colors.grey),
          const SizedBox(width: 8),
          Text('$label: ', style: const TextStyle(fontSize: 13, color: Colors.grey)),
          Expanded(child: Text(value, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500))),
        ],
      ),
    );
  }
}

// -------- Status Extensions --------
extension _OrderStatusExt on Order {
  _NextStatus? get nextStatus {
    switch (status) {
      case 'PENDING': return _NextStatus('ACCEPTED', 'قبول', Icons.check, const Color(0xFF3B82F6));
      case 'ACCEPTED': return _NextStatus('PREPARING', 'تحضير', Icons.restaurant, const Color(0xFF8B5CF6));
      case 'PREPARING': return _NextStatus('READY', 'جاهز', Icons.task_alt, const Color(0xFF10B981));
      case 'READY': return _NextStatus('OUT_FOR_DELIVERY', 'توصيل', Icons.delivery_dining, const Color(0xFF6366F1));
      case 'OUT_FOR_DELIVERY': return _NextStatus('DELIVERED', 'تم التوصيل', Icons.done_all, const Color(0xFF059669));
      default: return null;
    }
  }

  String? get paymentStatusLabel {
    switch (paymentStatus) {
      case 'UNPAID': return 'غير مدفوع';
      case 'PAID': return 'مدفوع';
      case 'PARTIALLY_PAID': return 'مدفوع جزئياً';
      case 'REFUNDED': return 'مسترجع';
      case 'FAILED': return 'فشل الدفع';
      default: return paymentStatus;
    }
  }
}

class _NextStatus {
  final String status;
  final String label;
  final IconData icon;
  final Color color;

  _NextStatus(this.status, this.label, this.icon, this.color);
}