import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

final grnsProvider = FutureProvider.autoDispose<List<GoodsReceivedNote>>((ref) async {
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/goods-received-notes', queryParameters: {'limit': '50'});
  if (response.data['success'] == true) {
    return (response.data['data']['grns'] as List)
        .map((e) => GoodsReceivedNote.fromJson(e))
        .toList();
  }
  return [];
});

class GoodsReceivedScreen extends ConsumerWidget {
  const GoodsReceivedScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final grnsAsync = ref.watch(grnsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('إذونات الاستلام')),
      body: grnsAsync.when(
        data: (grns) {
          if (grns.isEmpty) {
            return const Center(child: Text('لا توجد إذونات استلام', style: TextStyle(color: Colors.grey)));
          }
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(grnsProvider),
            child: ListView.builder(
              itemCount: grns.length,
              itemBuilder: (context, i) {
                final grn = grns[i];
                return Card(
                  margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: Colors.teal.withOpacity(0.2),
                      child: Text(grn.grnNumber.substring(grn.grnNumber.length - 4), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.teal)),
                    ),
                    title: Text(grn.grnNumber, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                    subtitle: Text('${grn.purchaseOrderNumber ?? ''} · ${grn.receivedAt}', style: const TextStyle(fontSize: 12)),
                    trailing: Text('${grn.items.length} عنصر', style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 12)),
                    onTap: () => Navigator.pushNamed(context, '/goods-received-detail', arguments: {'grnId': grn.id}),
                  ),
                );
              },
            ),
          );
        },
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('خطأ: $e')),
      ),
    );
  }
}
