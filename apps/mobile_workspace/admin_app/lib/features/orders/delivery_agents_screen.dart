import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

final agentsProvider = FutureProvider.autoDispose<List<dynamic>>((ref) async {
  final client = ref.read(apiClientProvider);
  final res = await client.get('/api/admin/users', queryParameters: {'role': 'DELIVERY_AGENT', 'limit': '50'});
  if (res.data['success'] == true) return List.from(res.data['data']['users'] ?? []);
  return [];
});

class DeliveryAgentsScreen extends ConsumerWidget {
  const DeliveryAgentsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final agentsAsync = ref.watch(agentsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('مندوبي التوصيل')),
      body: agentsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorState(message: 'فشل تحميل المندوبين', onRetry: () => ref.invalidate(agentsProvider)),
        data: (agents) {
          if (agents.isEmpty) return const EmptyState(icon: Icons.local_shipping, title: 'لا يوجد مندوبين');
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(agentsProvider),
            child: ListView.builder(
              padding: const EdgeInsets.all(12),
              itemCount: agents.length,
              itemBuilder: (context, index) {
                final agent = agents[index];
                final isActive = agent['isActive'] == true;
                final totalDeliveries = agent['totalDeliveries'] ?? 0;
                return Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    leading: CircleAvatar(
                      radius: 24,
                      backgroundColor: isActive ? AppTheme.successColor.withValues(alpha: 0.15) : Colors.grey.shade200,
                      child: Icon(Icons.person, color: isActive ? AppTheme.successColor : Colors.grey, size: 26),
                    ),
                    title: Text(agent['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w600)),
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(agent['phone'] ?? ''),
                        if (totalDeliveries > 0) Text('توصيلات: $totalDeliveries', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                      ],
                    ),
                    trailing: Switch(
                      value: isActive,
                      activeColor: AppTheme.successColor,
                      onChanged: (_) async {
                        try {
                          final client = ref.read(apiClientProvider);
                          await client.patch('/api/admin/users/${agent['id']}', data: {'isActive': !isActive});
                          ref.invalidate(agentsProvider);
                        } catch (_) {
                          if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('فشل التحديث'), backgroundColor: AppTheme.errorColor));
                        }
                      },
                    ),
                  ),
                );
              },
            ),
          );
        },
      ),
    );
  }
}
