import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'purchase_order_detail_screen.dart';

final purchaseOrdersProvider = FutureProvider.autoDispose.family<List<PurchaseOrder>, String>((ref, status) async {
  final client = ref.read(apiClientProvider);
  final params = <String, dynamic>{'limit': '50'};
  if (status.isNotEmpty) params['status'] = status;
  final response = await client.get('/api/purchase-orders', queryParameters: params);
  if (response.data['success'] == true) {
    return (response.data['data']['purchaseOrders'] as List)
        .map((e) => PurchaseOrder.fromJson(e))
        .toList();
  }
  return [];
});

final selectedPOStatusProvider = StateProvider<String>((ref) => '');

class PurchaseOrdersScreen extends ConsumerWidget {
  const PurchaseOrdersScreen({super.key});

  static const statuses = ['', 'DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SENT', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'];
  static const labels = {
    '': 'الكل',
    'DRAFT': 'مسودة',
    'PENDING_APPROVAL': 'بانتظار الموافقة',
    'APPROVED': 'تمت الموافقة',
    'SENT': 'تم الإرسال',
    'PARTIALLY_RECEIVED': 'استلام جزئي',
    'RECEIVED': 'تم الاستلام',
    'CANCELLED': 'ملغي',
  };
  static const colors = {
    '': null,
    'DRAFT': Colors.grey,
    'PENDING_APPROVAL': Colors.orange,
    'APPROVED': Colors.green,
    'SENT': Colors.blue,
    'PARTIALLY_RECEIVED': Colors.purple,
    'RECEIVED': Colors.teal,
    'CANCELLED': Colors.red,
  };

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final selectedStatus = ref.watch(selectedPOStatusProvider);
    final posAsync = ref.watch(purchaseOrdersProvider(selectedStatus));

    return Scaffold(
      appBar: AppBar(title: const Text('أوامر الشراء')),
      body: Column(
        children: [
          SizedBox(
            height: 50,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              children: statuses.map((s) {
                final isSelected = selectedStatus == s;
                return Padding(
                  padding: const EdgeInsets.only(left: 8),
                  child: FilterChip(
                    label: Text(labels[s]!, style: TextStyle(fontSize: 12, color: isSelected ? Colors.white : null)),
                    selected: isSelected,
                    onSelected: (_) => ref.read(selectedPOStatusProvider.notifier).state = s,
                    selectedColor: colors[s],
                    checkmarkColor: Colors.white,
                  ),
                );
              }).toList(),
            ),
          ),
          Expanded(
            child: posAsync.when(
              data: (orders) {
                if (orders.isEmpty) {
                  return const Center(child: Text('لا توجد أوامر شراء', style: TextStyle(color: Colors.grey)));
                }
                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(purchaseOrdersProvider(selectedStatus)),
                  child: ListView.builder(
                    itemCount: orders.length,
                    itemBuilder: (context, i) {
                      final po = orders[i];
                      return Card(
                        margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                        child: ListTile(
                          leading: CircleAvatar(
                            backgroundColor: colors[po.status.toJson()]?.withOpacity(0.2) ?? Colors.grey.withOpacity(0.2),
                            child: Text(po.orderNumber.substring(po.orderNumber.length - 4), style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: colors[po.status.toJson()])),
                          ),
                          title: Text(po.orderNumber, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                          subtitle: Text(po.vendorName ?? 'مورد', style: const TextStyle(fontSize: 12)),
                          trailing: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text('${po.totalAmount.toStringAsFixed(0)} ج.م', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                              const SizedBox(height: 2),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: colors[po.status.toJson()]?.withOpacity(0.15),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(labels[po.status.toJson()] ?? '', style: TextStyle(fontSize: 10, color: colors[po.status.toJson()])),
                              ),
                            ],
                          ),
                          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => PurchaseOrderDetailScreen(poId: po.id))),
                        ),
                      );
                    },
                  ),
                );
              },
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => Center(child: Text('خطأ: $e')),
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () {
          Navigator.pushNamed(context, '/purchase-order-create');
        },
        icon: const Icon(Icons.add),
        label: const Text('أمر شراء جديد'),
      ),
    );
  }
}
