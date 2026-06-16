import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'return_detail_screen.dart';

final returnsProvider = FutureProvider.autoDispose.family<List<ReturnRequest>, String>((ref, status) async {
  final client = ref.read(apiClientProvider);
  final params = <String, dynamic>{'limit': '50'};
  if (status.isNotEmpty) params['status'] = status;
  final response = await client.get('/api/returns', queryParameters: params);
  if (response.data['success'] == true) {
    return (response.data['data']['returns'] as List)
        .map((e) => ReturnRequest.fromJson(e))
        .toList();
  }
  return [];
});

final selectedReturnStatusProvider = StateProvider<String>((ref) => '');

class ReturnsScreen extends ConsumerWidget {
  const ReturnsScreen({super.key});

  static const statuses = ['', 'PENDING', 'APPROVED', 'REJECTED', 'REFUNDED'];
  static const labels = {'': 'الكل', 'PENDING': 'قيد الانتظار', 'APPROVED': 'تمت الموافقة', 'REJECTED': 'مرفوض', 'REFUNDED': 'تم الاسترداد'};
  static const colors = {'': null, 'PENDING': Colors.orange, 'APPROVED': Colors.blue, 'REJECTED': Colors.red, 'REFUNDED': Colors.green};

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final selectedStatus = ref.watch(selectedReturnStatusProvider);
    final returnsAsync = ref.watch(returnsProvider(selectedStatus));

    return Scaffold(
      appBar: AppBar(title: const Text('طلبات الإرجاع')),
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
                    onSelected: (_) => ref.read(selectedReturnStatusProvider.notifier).state = s,
                    selectedColor: colors[s],
                    checkmarkColor: Colors.white,
                  ),
                );
              }).toList(),
            ),
          ),
          Expanded(
            child: returnsAsync.when(
              data: (returns) {
                if (returns.isEmpty) {
                  return const Center(child: Text('لا توجد طلبات إرجاع', style: TextStyle(color: Colors.grey)));
                }
                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(returnsProvider(selectedStatus)),
                  child: ListView.builder(
                    itemCount: returns.length,
                    itemBuilder: (context, i) {
                      final r = returns[i];
                      return Card(
                        margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                        child: ListTile(
                          leading: CircleAvatar(
                            backgroundColor: colors[r.status]?.withOpacity(0.2) ?? Colors.grey.withOpacity(0.2),
                            child: Text(r.returnNumber.substring(r.returnNumber.length - 4), style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: colors[r.status])),
                          ),
                          title: Text(r.returnNumber, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                          subtitle: Text('${r.userName ?? "عميل"} · ${r.orderNumber ?? ""}', style: const TextStyle(fontSize: 12)),
                          trailing: Text('${r.refundAmount.toStringAsFixed(0)} ج.م', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ReturnDetailScreen(returnId: r.id))),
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
    );
  }
}
