import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:url_launcher/url_launcher.dart';

final readyOrdersProvider = FutureProvider.autoDispose<List<Order>>((ref) async {
  final client = ref.read(apiClientProvider);
  final res = await client.get('/api/admin/orders', queryParameters: {'status': 'READY', 'limit': '50'});
  if (res.data['success'] == true) {
    return (res.data['data']['orders'] as List).map((e) => Order.fromJson(e)).toList();
  }
  return [];
});

final deliveryAgentsProvider = FutureProvider.autoDispose<List<dynamic>>((ref) async {
  final client = ref.read(apiClientProvider);
  final res = await client.get('/api/admin/users', queryParameters: {'role': 'DELIVERY_AGENT', 'limit': '100'});
  if (res.data['success'] == true) return List.from(res.data['data']['users'] ?? []);
  return [];
});

class DeliveryAssignmentScreen extends ConsumerWidget {
  const DeliveryAssignmentScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final ordersAsync = ref.watch(readyOrdersProvider);
    final agentsAsync = ref.watch(deliveryAgentsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('تسليم الطلبات')),
      body: ordersAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorState(message: 'فشل التحميل', onRetry: () => ref.invalidate(readyOrdersProvider)),
        data: (orders) {
          if (orders.isEmpty) return const EmptyState(icon: Icons.check_circle, title: 'كل الطلبات تم تسليمها');
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(readyOrdersProvider),
            child: ListView.builder(
              padding: const EdgeInsets.all(12),
              itemCount: orders.length,
              itemBuilder: (context, index) {
                final order = orders[index];
                return _DeliveryOrderCard(order: order, agentsAsync: agentsAsync);
              },
            ),
          );
        },
      ),
    );
  }
}

class _DeliveryOrderCard extends ConsumerWidget {
  final Order order;
  final AsyncValue<List<dynamic>> agentsAsync;

  const _DeliveryOrderCard({required this.order, required this.agentsAsync});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Expanded(child: Text('#${order.orderNumber}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15))),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(color: Colors.orange.shade50, borderRadius: BorderRadius.circular(8), border: Border.all(color: Colors.orange.shade200)),
                child: Text('جاهز', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.orange.shade800)),
              ),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              const Icon(Icons.person, size: 16, color: Colors.grey),
              const SizedBox(width: 6), Text(order.userName ?? '', style: const TextStyle(fontSize: 13)),
              const Spacer(),
              const Icon(Icons.phone, size: 16, color: Colors.grey),
              const SizedBox(width: 6), Text(order.userPhone ?? '', style: const TextStyle(fontSize: 13)),
            ]),
            const SizedBox(height: 4),
            Row(children: [
              const Icon(Icons.location_on, size: 16, color: Colors.grey),
              const SizedBox(width: 6),
              Expanded(child: Text(order.addressToShip, style: TextStyle(fontSize: 12, color: Colors.grey.shade600))),
            ]),
            const SizedBox(height: 4),
            Text('المبلغ: ${order.formattedTotal}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
            if (order.userPhone != null) ...[
              const SizedBox(height: 8),
              SizedBox(width: double.infinity, child: OutlinedButton.icon(
                onPressed: () async {
                  final uri = Uri.parse('tel:${order.userPhone}');
                  if (await canLaunchUrl(uri)) await launchUrl(uri);
                },
                icon: const Icon(Icons.phone, size: 16),
                label: const Text('اتصال بالعميل'),
                style: OutlinedButton.styleFrom(foregroundColor: AppTheme.successColor),
              )),
            ],
            const SizedBox(height: 8),
            const Text('تعيين مندوب:', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500)),
            const SizedBox(height: 6),
            agentsAsync.when(
              data: (agents) {
                if (agents.isEmpty) return Text('لا يوجد مندوبين متاحين', style: TextStyle(fontSize: 12, color: Colors.grey.shade500));
                return Wrap(spacing: 6, runSpacing: 6, children: agents.map((agent) {
                  final isActive = agent['isActive'] == true;
                  return ActionChip(
                    avatar: Icon(Icons.delivery_dining, size: 14, color: isActive ? AppTheme.successColor : Colors.grey),
                    label: Text(agent['name'] ?? '', style: const TextStyle(fontSize: 11)),
                    onPressed: isActive ? () async {
                      try {
                        final client = ref.read(apiClientProvider);
                        await client.patch('/api/admin/orders/${order.id}', data: {'status': 'OUT_FOR_DELIVERY', 'deliveryAgentId': agent['id']});
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('تم تعيين ${agent['name']}'), backgroundColor: AppTheme.successColor));
                        }
                        ref.invalidate(readyOrdersProvider);
                      } catch (_) {
                        if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('فشل التعيين'), backgroundColor: AppTheme.errorColor));
                      }
                    } : null,
                  );
                }).toList());
              },
              loading: () => const CircularProgressIndicator(strokeWidth: 2),
              error: (_, __) => const Text('خطأ في تحميل المندوبين'),
            ),
          ],
        ),
      ),
    );
  }
}
