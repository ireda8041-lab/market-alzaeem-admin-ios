import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

final suppliersProvider = FutureProvider.autoDispose<List<Supplier>>((ref) async {
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/suppliers', queryParameters: {'limit': '100'});
  if (response.data['success'] == true) {
    return (response.data['data']['suppliers'] as List)
        .map((e) => Supplier.fromJson(e))
        .toList();
  }
  return [];
});

final supplierSearchProvider = StateProvider<String>((ref) => '');

class SuppliersScreen extends ConsumerWidget {
  const SuppliersScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final searchQuery = ref.watch(supplierSearchProvider);
    final suppliersAsync = ref.watch(suppliersProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('الموردين')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(12),
            child: TextField(
              decoration: InputDecoration(
                hintText: 'بحث عن مورد...',
                prefixIcon: const Icon(Icons.search),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              ),
              onChanged: (v) => ref.read(supplierSearchProvider.notifier).state = v,
            ),
          ),
          Expanded(
            child: suppliersAsync.when(
              data: (suppliers) {
                final filtered = searchQuery.isEmpty
                    ? suppliers
                    : suppliers.where((s) =>
                        s.companyName.toLowerCase().contains(searchQuery.toLowerCase()) ||
                        (s.contactName?.toLowerCase().contains(searchQuery.toLowerCase()) ?? false) ||
                        (s.phone?.contains(searchQuery) ?? false)).toList();

                if (filtered.isEmpty) {
                  return const Center(child: Text('لا يوجد موردين', style: TextStyle(color: Colors.grey)));
                }
                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(suppliersProvider),
                  child: ListView.builder(
                    itemCount: filtered.length,
                    itemBuilder: (context, i) {
                      final s = filtered[i];
                      return Card(
                        margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                        child: ListTile(
                          leading: CircleAvatar(
                            backgroundColor: s.isActive ? Colors.green.withOpacity(0.2) : Colors.grey.withOpacity(0.2),
                            child: Icon(Icons.business, color: s.isActive ? Colors.green : Colors.grey),
                          ),
                          title: Text(s.companyName, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                          subtitle: Text('${s.contactName ?? ''} · ${s.phone ?? ''}', style: const TextStyle(fontSize: 12)),
                          trailing: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: s.isActive ? Colors.green.withOpacity(0.15) : Colors.grey.withOpacity(0.15),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(s.isActive ? 'نشط' : 'غير نشط', style: TextStyle(fontSize: 11, color: s.isActive ? Colors.green : Colors.grey)),
                          ),
                          onTap: () => Navigator.pushNamed(context, '/supplier-detail', arguments: {'supplierId': s.id}),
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
        onPressed: () => Navigator.pushNamed(context, '/create-supplier'),
        icon: const Icon(Icons.add),
        label: const Text('مورد جديد'),
      ),
    );
  }
}
