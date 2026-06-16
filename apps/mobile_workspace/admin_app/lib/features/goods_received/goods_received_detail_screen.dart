import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

final grnDetailProvider = FutureProvider.autoDispose.family<GoodsReceivedNote, int>((ref, id) async {
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/goods-received-notes/$id');
  if (response.data['success'] == true) {
    return GoodsReceivedNote.fromJson(response.data['data']);
  }
  throw Exception('Failed to load GRN');
});

class GoodsReceivedDetailScreen extends ConsumerWidget {
  final int grnId;
  const GoodsReceivedDetailScreen({super.key, required this.grnId});

  Color _conditionColor(String condition) {
    switch (condition) {
      case 'GOOD': return Colors.green;
      case 'DAMAGED': return Colors.red;
      case 'EXPIRED': return Colors.orange;
      case 'PARTIAL': return Colors.orange;
      default: return Colors.grey;
    }
  }

  String _conditionLabel(String condition) {
    switch (condition) {
      case 'GOOD': return 'سليم';
      case 'DAMAGED': return 'تالف';
      case 'EXPIRED': return 'منتهي';
      case 'PARTIAL': return 'جزئي';
      default: return condition;
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detailAsync = ref.watch(grnDetailProvider(grnId));

    return Scaffold(
      appBar: AppBar(title: const Text('تفاصيل إذن الاستلام')),
      body: detailAsync.when(
        data: (grn) => SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.teal.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.teal.withOpacity(0.3)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(grn.grnNumber, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 4),
                    Text(grn.receivedAt, style: const TextStyle(color: Colors.grey, fontSize: 12)),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              _SectionCard(
                title: 'بيانات الاستلام',
                children: [
                  _InfoRow(label: 'رقم أمر الشراء', value: grn.purchaseOrderNumber ?? '-'),
                  if (grn.receivedByName != null) _InfoRow(label: 'تم الاستلام بواسطة', value: grn.receivedByName!),
                  if (grn.notes != null) _InfoRow(label: 'ملاحظات', value: grn.notes!),
                ],
              ),
              const SizedBox(height: 12),
              if (grn.items.isNotEmpty)
                _SectionCard(
                  title: 'المنتجات (${grn.items.length})',
                  children: [
                    const Divider(),
                    ...grn.items.map((item) => Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      child: Row(
                        children: [
                          Expanded(flex: 3, child: Text(item.productName ?? 'منتج', style: const TextStyle(fontSize: 13))),
                          Expanded(flex: 1, child: Text('${item.quantityReceived}', style: const TextStyle(fontSize: 12), textAlign: TextAlign.center)),
                          Expanded(
                            flex: 2,
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: _conditionColor(item.condition).withOpacity(0.15),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(_conditionLabel(item.condition), style: TextStyle(fontSize: 10, color: _conditionColor(item.condition)), textAlign: TextAlign.center),
                            ),
                          ),
                        ],
                      ),
                    )),
                  ],
                ),
            ],
          ),
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('خطأ: $e')),
      ),
    );
  }
}

class _SectionCard extends StatelessWidget {
  final String title;
  final List<Widget> children;
  const _SectionCard({required this.title, required this.children});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
            const Divider(),
            ...children,
          ],
        ),
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  final String label;
  final String value;
  const _InfoRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(color: Colors.grey, fontSize: 13)),
          Text(value, style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 13)),
        ],
      ),
    );
  }
}
