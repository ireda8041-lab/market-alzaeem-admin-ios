import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';

final reportsProvider = FutureProvider.autoDispose<Map<String, dynamic>>((ref) async {
  final client = ref.read(apiClientProvider);
  final res = await client.get('/api/admin/reports');
  if (res.data['success'] == true) return Map<String, dynamic>.from(res.data['data']);
  throw Exception('فشل تحميل التقارير');
});

class AnalyticsScreen extends ConsumerWidget {
  const AnalyticsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final reportsAsync = ref.watch(reportsProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('التقارير'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(reportsProvider),
          ),
          IconButton(
            icon: const Icon(Icons.share),
            onPressed: () => _exportReport(context, reportsAsync.valueOrNull),
          ),
        ],
      ),
      body: reportsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorState(message: 'فشل تحميل التقارير', onRetry: () => ref.invalidate(reportsProvider)),
        data: (report) => RefreshIndicator(
          onRefresh: () async => ref.invalidate(reportsProvider),
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              if (report['summary'] != null)
                _buildSummarySection(theme, report['summary'] as Map<String, dynamic>),
              const SizedBox(height: 16),
              if (report['ordersByStatus'] != null)
                _buildStatusDistribution(theme, report['ordersByStatus'] as List),
              const SizedBox(height: 16),
              if (report['ordersByPayment'] != null)
                _buildPaymentMethods(theme, report['ordersByPayment'] as List),
              const SizedBox(height: 16),
              if (report['topProducts'] != null)
                _buildTopProducts(theme, report['topProducts'] as List),
              const SizedBox(height: 16),
              if (report['salesByBranch'] != null)
                _buildBranchSales(theme, report['salesByBranch'] as List),
              const SizedBox(height: 16),
              if (report['salesByDay'] != null)
                _buildDailySalesChart(theme, report['salesByDay'] as List),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }

  void _exportReport(BuildContext context, Map<String, dynamic>? report) {
    if (report == null) return;
    final buffer = StringBuffer();
    buffer.writeln('تقرير ماركت الزعيم');
    buffer.writeln('تاريخ التقرير: ${DateFormat('yyyy-MM-dd HH:mm').format(DateTime.now())}');
    buffer.writeln('');

    if (report['summary'] != null) {
      final s = report['summary'] as Map<String, dynamic>;
      buffer.writeln('=== الملخص ===');
      buffer.writeln('إجمالي المبيعات: ${s['totalSales']}');
      buffer.writeln('إجمالي الطلبات: ${s['totalOrders']}');
      buffer.writeln('إجمالي العملاء: ${s['totalCustomers']}');
      buffer.writeln('متوسط قيمة الطلب: ${s['averageOrderValue']}');
      buffer.writeln('');
    }

    if (report['ordersByStatus'] != null) {
      buffer.writeln('=== حالة الطلبات ===');
      for (final item in report['ordersByStatus'] as List) {
        buffer.writeln('${item['name'] ?? item['status']}: ${item['count']}');
      }
      buffer.writeln('');
    }

    if (report['topProducts'] != null) {
      buffer.writeln('=== أفضل المنتجات ===');
      for (final p in report['topProducts'] as List) {
        buffer.writeln('${p['name']}: ${p['totalSold']}');
      }
      buffer.writeln('');
    }

    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم تصدير التقرير')));
    }
  }

  Widget _buildSummarySection(ThemeData theme, Map<String, dynamic> summary) {
    final format = NumberFormat('#,##0', 'en_US');
    final totalSales = (summary['totalSales'] as num?)?.toDouble() ?? 0;
    final totalOrders = (summary['totalOrders'] as num?)?.toInt() ?? 0;
    final totalCustomers = (summary['totalCustomers'] as num?)?.toInt() ?? 0;
    final avgOrder = (summary['averageOrderValue'] as num?)?.toDouble() ?? 0;
    final totalDiscounts = (summary['totalDiscounts'] as num?)?.toDouble() ?? 0;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('الملخص', style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _SummaryCard(
              icon: Icons.trending_up,
              label: 'المبيعات',
              value: '${format.format(totalSales)} ج.م',
              color: AppTheme.primaryColor,
            )),
            const SizedBox(width: 8),
            Expanded(child: _SummaryCard(
              icon: Icons.receipt_long,
              label: 'الطلبات',
              value: '${format.format(totalOrders)}',
              color: AppTheme.infoColor,
            )),
          ],
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(child: _SummaryCard(
              icon: Icons.people,
              label: 'العملاء',
              value: '${format.format(totalCustomers)}',
              color: const Color(0xFFEC4899),
            )),
            const SizedBox(width: 8),
            Expanded(child: _SummaryCard(
              icon: Icons.calculate,
              label: 'متوسط الطلب',
              value: '${format.format(avgOrder.toInt())} ج.م',
              color: const Color(0xFF8B5CF6),
            )),
          ],
        ),
        if (totalDiscounts > 0) ...[
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppTheme.warningColor.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: AppTheme.warningColor.withValues(alpha: 0.2)),
            ),
            child: Row(children: [
              Icon(Icons.discount, color: AppTheme.warningColor, size: 20),
              const SizedBox(width: 8),
              Text('إجمالي الخصومات: ${format.format(totalDiscounts)} ج.م',
                style: TextStyle(color: AppTheme.warningColor, fontWeight: FontWeight.w600)),
            ]),
          ),
        ],
      ],
    );
  }

  Widget _buildStatusDistribution(ThemeData theme, List<dynamic> items) {
    final total = items.fold<int>(0, (sum, item) => sum + ((item['count'] as num?)?.toInt() ?? 0));
    if (total == 0) return const SizedBox.shrink();

    final statusColors = {
      'PENDING': AppTheme.warningColor,
      'PROCESSING': AppTheme.infoColor,
      'ACCEPTED': const Color(0xFF6366F1),
      'PREPARING': const Color(0xFFF59E0B),
      'READY': const Color(0xFF14B8A6),
      'OUT_FOR_DELIVERY': const Color(0xFF8B5CF6),
      'DELIVERED': AppTheme.successColor,
      'CANCELLED': AppTheme.errorColor,
      'REJECTED': Colors.grey,
      'RETURNED': const Color(0xFFF97316),
    };

    final statusLabels = {
      'PENDING': 'قيد الانتظار',
      'PROCESSING': 'قيد المعالجة',
      'ACCEPTED': 'مقبول',
      'PREPARING': 'تحضير',
      'READY': 'جاهز',
      'OUT_FOR_DELIVERY': 'توصيل',
      'DELIVERED': 'مكتمل',
      'CANCELLED': 'ملغي',
      'REJECTED': 'مرفوض',
      'RETURNED': 'مرتجع',
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('توزيع الطلبات', style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: SizedBox(
                    height: 24,
                    child: Row(
                      children: items.map<Widget>((item) {
                        final count = (item['count'] as num?)?.toInt() ?? 0;
                        final fraction = total > 0 ? count / total : 0.0;
                        final status = item['status'] as String? ?? item['key'] as String? ?? '';
                        return Expanded(
                          flex: (fraction * 100).round().clamp(1, 100),
                          child: Container(color: statusColors[status] ?? Colors.grey),
                        );
                      }).toList(),
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                ...items.map((item) {
                  final count = (item['count'] as num?)?.toInt() ?? 0;
                  final status = item['status'] as String? ?? item['key'] as String? ?? '';
                  final label = statusLabels[status] ?? item['name'] ?? status;
                  final fraction = total > 0 ? count / total : 0.0;
                  return Padding(
                    padding: const EdgeInsets.symmetric(vertical: 3),
                    child: Row(children: [
                      Container(width: 10, height: 10, decoration: BoxDecoration(
                        color: statusColors[status] ?? Colors.grey,
                        shape: BoxShape.circle,
                      )),
                      const SizedBox(width: 8),
                      Expanded(child: Text(label, style: const TextStyle(fontSize: 13))),
                      Text('${(fraction * 100).toStringAsFixed(0)}%', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                      const SizedBox(width: 12),
                      Text('$count', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                    ]),
                  );
                }),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildPaymentMethods(ThemeData theme, List<dynamic> items) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('طرق الدفع', style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
        const SizedBox(height: 8),
        Card(
          child: Column(
            children: items.map<Widget>((item) {
              final label = item['name'] ?? item['paymentMethod'] ?? '---';
              final count = item['count'] ?? item['value'] ?? 0;
              return ListTile(
                dense: true,
                leading: Icon(Icons.payment, size: 18, color: AppTheme.primaryColor),
                title: Text('$label', textDirection: ui.TextDirection.rtl, style: const TextStyle(fontSize: 13)),
                trailing: Text('$count', style: TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold)),
              );
            }).toList(),
          ),
        ),
      ],
    );
  }

  Widget _buildTopProducts(ThemeData theme, List<dynamic> products) {
    final maxSold = products.isEmpty ? 1 : (products.map((p) => (p['totalSold'] as num?)?.toDouble() ?? 0).reduce((a, b) => a > b ? a : b));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('أفضل المنتجات', style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
        const SizedBox(height: 8),
        Card(
          child: Column(
            children: products.take(5).toList().asMap().entries.map<Widget>((e) {
              final p = e.value;
              final sold = (p['totalSold'] as num?)?.toDouble() ?? 0;
              final fraction = maxSold > 0 ? sold / maxSold : 0.0;
              return Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(children: [
                      CircleAvatar(
                        radius: 12,
                        backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
                        child: Text('${e.key + 1}', style: TextStyle(fontSize: 11, color: AppTheme.primaryColor, fontWeight: FontWeight.bold)),
                      ),
                      const SizedBox(width: 8),
                      Expanded(child: Text(p['name'] ?? '---', textDirection: ui.TextDirection.rtl, style: const TextStyle(fontSize: 13))),
                      Text('${sold.toInt()}', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                    ]),
                    const SizedBox(height: 6),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(4),
                      child: LinearProgressIndicator(
                        value: fraction,
                        backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
                        valueColor: AlwaysStoppedAnimation<Color>(AppTheme.primaryColor),
                        minHeight: 6,
                      ),
                    ),
                  ],
                ),
              );
            }).toList(),
          ),
        ),
      ],
    );
  }

  Widget _buildBranchSales(ThemeData theme, List<dynamic> branches) {
    final maxVal = branches.isEmpty ? 1 : (branches.map((b) => (b['total'] as num?)?.toDouble() ?? 0).reduce((a, b) => a > b ? a : b));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('المبيعات حسب الفرع', style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
        const SizedBox(height: 8),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: branches.map<Widget>((b) {
                final name = b['name'] ?? b['_'] ?? '---';
                final total = (b['total'] as num?)?.toDouble() ?? 0;
                final fraction = maxVal > 0 ? total / maxVal : 0.0;
                return Padding(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(children: [
                        Icon(Icons.store, size: 14, color: AppTheme.primaryColor),
                        const SizedBox(width: 6),
                        Text('$name', style: const TextStyle(fontSize: 13)),
                        const Spacer(),
                        Text('${NumberFormat('#,##0', 'en_US').format(total)} ج.م', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                      ]),
                      const SizedBox(height: 4),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(4),
                        child: LinearProgressIndicator(
                          value: fraction,
                          backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
                          valueColor: AlwaysStoppedAnimation<Color>(AppTheme.primaryColor),
                          minHeight: 6,
                        ),
                      ),
                    ],
                  ),
                );
              }).toList(),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildDailySalesChart(ThemeData theme, List<dynamic> days) {
    final data = days.take(7).toList();
    if (data.isEmpty) return const SizedBox.shrink();

    final maxVal = data.map((d) => (d['total'] as num?)?.toDouble() ?? 0).reduce((a, b) => a > b ? a : b);
    final format = NumberFormat('#,##0', 'en_US');

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('آخر 7 أيام', style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: SizedBox(
              height: 180,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: data.asMap().entries.map((e) {
                  final day = e.value;
                  final total = (day['total'] as num?)?.toDouble() ?? 0;
                  final heightRatio = maxVal > 0 ? total / maxVal : 0.0;
                  final barHeight = heightRatio * 120;
                  final label = day['date']?.toString().substring(5, 10) ?? '';
                  final isToday = e.key == data.length - 1;

                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 3),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          Text(format.format(total.toInt()),
                            style: TextStyle(fontSize: 9, color: Colors.grey.shade600, fontWeight: FontWeight.w500)),
                          const SizedBox(height: 4),
                          Container(
                            height: barHeight.clamp(4, 120),
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: isToday
                                    ? [AppTheme.primaryColor, AppTheme.primaryDark]
                                    : [AppTheme.primaryColor.withValues(alpha: 0.6), AppTheme.primaryColor.withValues(alpha: 0.3)],
                              ),
                              borderRadius: const BorderRadius.vertical(top: Radius.circular(6)),
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(label, style: TextStyle(fontSize: 9, color: Colors.grey.shade500)),
                        ],
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _SummaryCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final Color color;

  const _SummaryCard({
    required this.icon,
    required this.label,
    required this.value,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
              child: Icon(icon, color: color, size: 20),
            ),
            const SizedBox(height: 8),
            Text(value, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 2),
            Text(label, style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
          ],
        ),
      ),
    );
  }
}