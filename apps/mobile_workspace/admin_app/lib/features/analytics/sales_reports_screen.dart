import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';
import 'package:share_plus/share_plus.dart';

class SalesReportsScreen extends ConsumerStatefulWidget {
  const SalesReportsScreen({super.key});

  @override
  ConsumerState<SalesReportsScreen> createState() => _SalesReportsScreenState();
}

class _SalesReportsScreenState extends ConsumerState<SalesReportsScreen> {
  DateTime _fromDate = DateTime.now().subtract(const Duration(days: 7));
  DateTime _toDate = DateTime.now();
  String _selectedRange = '7d';

  bool _loading = true;
  String? _error;
  Map<String, dynamic>? _report;

  final Map<String, String> _rangeLabels = {
    '7d': 'آخر 7 أيام',
    '30d': 'آخر 30 يوم',
    '3m': 'آخر 3 شهور',
    '1y': 'آخر سنة',
    'custom': 'مخصص',
  };

  @override
  void initState() {
    super.initState();
    _loadReport();
  }

  void _setRange(String range) {
    final now = DateTime.now();
    DateTime from;
    switch (range) {
      case '7d':
        from = now.subtract(const Duration(days: 7));
        break;
      case '30d':
        from = now.subtract(const Duration(days: 30));
        break;
      case '3m':
        from = DateTime(now.year, now.month - 3, now.day);
        break;
      case '1y':
        from = DateTime(now.year - 1, now.month, now.day);
        break;
      default:
        return;
    }
    setState(() {
      _selectedRange = range;
      _fromDate = from;
      _toDate = now;
    });
    _loadReport();
  }

  Future<void> _pickCustomRange() async {
    final picked = await showDateRangePicker(
      context: context,
      firstDate: DateTime(2020),
      lastDate: DateTime.now(),
      initialDateRange: DateTimeRange(start: _fromDate, end: _toDate),
      locale: const Locale('ar'),
    );
    if (picked != null) {
      setState(() {
        _selectedRange = 'custom';
        _fromDate = picked.start;
        _toDate = picked.end;
      });
      _loadReport();
    }
  }

  Future<void> _loadReport() async {
    setState(() { _loading = true; _error = null; });
    try {
      final client = ref.read(apiClientProvider);
      final response = await client.get(
        '/api/admin/analytics/sales',
        queryParameters: {
          'from': _fromDate.toIso8601String().substring(0, 10),
          'to': _toDate.toIso8601String().substring(0, 10),
        },
      );
      if (response.data['success'] == true) {
        if (!mounted) return;
        setState(() {
          _report = Map<String, dynamic>.from(response.data['data']);
          _loading = false;
        });
      } else {
        throw Exception('فشل تحميل التقرير');
      }
    } catch (e) {
      if (!mounted) return;
      String msg = 'تعذر تحميل تقرير المبيعات';
      if (e is SocketException) msg = 'تحقق من الاتصال بالإنترنت';
      setState(() { _loading = false; _error = msg; });
    }
  }

  void _exportReport() {
    if (_report == null) return;
    final buffer = StringBuffer();
    final formatter = NumberFormat('#,##0', 'en_US');
    buffer.writeln('تقرير مبيعات ماركت الزعيم');
    buffer.writeln('الفترة: ${DateFormat('d/M/y').format(_fromDate)} - ${DateFormat('d/M/y').format(_toDate)}');
    buffer.writeln('تاريخ التقرير: ${DateFormat('yyyy-MM-dd HH:mm').format(DateTime.now())}');
    buffer.writeln('');

    final summary = _report!['summary'] as Map<String, dynamic>?;
    if (summary != null) {
      buffer.writeln('=== الملخص ===');
      buffer.writeln('إجمالي المبيعات: ${formatter.format((summary['totalRevenue'] as num?)?.toDouble() ?? 0)} ج.م');
      buffer.writeln('عدد الطلبات: ${formatter.format((summary['totalOrders'] as num?)?.toInt() ?? 0)}');
      buffer.writeln('متوسط قيمة الطلب: ${formatter.format((summary['averageOrderValue'] as num?)?.toDouble() ?? 0)} ج.م');
      buffer.writeln('عملاء جدد: ${formatter.format((summary['newCustomers'] as num?)?.toInt() ?? 0)}');
      buffer.writeln('');
    }

    final dailySales = _report!['dailySales'] as List?;
    if (dailySales != null && dailySales.isNotEmpty) {
      buffer.writeln('=== المبيعات اليومية ===');
      for (final day in dailySales) {
        buffer.writeln('${day['date']}: ${formatter.format((day['total'] as num?)?.toDouble() ?? 0)} ج.م');
      }
      buffer.writeln('');
    }

    final topProducts = _report!['topProducts'] as List?;
    if (topProducts != null && topProducts.isNotEmpty) {
      buffer.writeln('=== أفضل المنتجات ===');
      buffer.writeln('المنتج | الكمية | الإيرادات');
      for (final p in topProducts) {
        buffer.writeln('${p['name']}: ${p['quantity']} - ${formatter.format((p['revenue'] as num?)?.toDouble() ?? 0)} ج.م');
      }
      buffer.writeln('');
    }

    Share.share(buffer.toString(), subject: 'تقرير مبيعات ماركت الزعيم');
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final formatter = NumberFormat('#,##0', 'en_US');

    return Scaffold(
      appBar: AppBar(
        title: const Text('تقارير المبيعات'),
        actions: [
          IconButton(
            icon: const Icon(Icons.share),
            tooltip: 'تصدير التقرير',
            onPressed: _report != null ? _exportReport : null,
          ),
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loadReport,
          ),
        ],
      ),
      body: _loading
          ? _buildShimmer()
          : _error != null
              ? ErrorState(message: _error!, onRetry: _loadReport)
              : _report == null
                  ? const EmptyState(icon: Icons.bar_chart, title: 'لا توجد بيانات')
                  : RefreshIndicator(
                      onRefresh: _loadReport,
                      child: SingleChildScrollView(
                        physics: const AlwaysScrollableScrollPhysics(),
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            _buildDateRangeSelector(),
                            const SizedBox(height: 16),
                            _buildSummaryCards(_report!, formatter),
                            const SizedBox(height: 16),
                            _buildDailySalesChart(_report!, formatter, theme),
                            const SizedBox(height: 16),
                            _buildOrdersByStatus(_report!, formatter),
                            const SizedBox(height: 16),
                            _buildTopProducts(_report!, formatter, theme),
                            const SizedBox(height: 24),
                          ],
                        ),
                      ),
                    ),
    );
  }

  Widget _buildShimmer() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: List.generate(8, (_) => const Padding(
        padding: EdgeInsets.only(bottom: 12),
        child: Card(child: ShimmerListTile()),
      )),
    );
  }

  Widget _buildDateRangeSelector() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('الفترة', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        const SizedBox(height: 8),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: ['7d', '30d', '3m', '1y'].map((range) {
              final isSelected = _selectedRange == range;
              return Padding(
                padding: const EdgeInsets.only(left: 8),
                child: ChoiceChip(
                  label: Text(_rangeLabels[range]!),
                  selected: isSelected,
                  onSelected: (_) => _setRange(range),
                  selectedColor: AppTheme.primaryColor,
                  labelStyle: TextStyle(
                    color: isSelected ? Colors.white : null,
                    fontSize: 13,
                  ),
                ),
              );
            }).toList(),
          ),
        ),
        const SizedBox(height: 4),
        TextButton.icon(
          onPressed: _pickCustomRange,
          icon: const Icon(Icons.date_range, size: 16),
          label: Text(
            '${DateFormat('d/M/y').format(_fromDate)} - ${DateFormat('d/M/y').format(_toDate)}',
            style: const TextStyle(fontSize: 12),
          ),
          style: TextButton.styleFrom(foregroundColor: AppTheme.primaryColor),
        ),
      ],
    );
  }

  Widget _buildSummaryCards(Map<String, dynamic> report, NumberFormat formatter) {
    final summary = report['summary'] as Map<String, dynamic>? ?? {};
    final totalRevenue = (summary['totalRevenue'] as num?)?.toDouble() ?? 0;
    final totalOrders = (summary['totalOrders'] as num?)?.toInt() ?? 0;
    final avgOrderValue = (summary['averageOrderValue'] as num?)?.toDouble() ?? 0;
    final newCustomers = (summary['newCustomers'] as num?)?.toInt() ?? 0;
    final previousRevenue = (summary['previousRevenue'] as num?)?.toDouble() ?? 0;
    final trendUp = totalRevenue >= previousRevenue;

    return Column(
      children: [
        Row(
          children: [
            Expanded(child: _SummaryCard(
              icon: Icons.trending_up,
              label: 'إجمالي المبيعات',
              value: '${formatter.format(totalRevenue.toInt())} ج.م',
              color: AppTheme.primaryColor,
              trend: trendUp ? Icons.arrow_upward : Icons.arrow_downward,
              trendColor: trendUp ? AppTheme.successColor : AppTheme.errorColor,
            )),
            const SizedBox(width: 8),
            Expanded(child: _SummaryCard(
              icon: Icons.receipt_long,
              label: 'عدد الطلبات',
              value: '${formatter.format(totalOrders)}',
              color: AppTheme.infoColor,
            )),
          ],
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(child: _SummaryCard(
              icon: Icons.calculate,
              label: 'متوسط قيمة الطلب',
              value: '${formatter.format(avgOrderValue.toInt())} ج.م',
              color: const Color(0xFF8B5CF6),
            )),
            const SizedBox(width: 8),
            Expanded(child: _SummaryCard(
              icon: Icons.person_add,
              label: 'عملاء جدد',
              value: '${formatter.format(newCustomers)}',
              color: const Color(0xFF14B8A6),
            )),
          ],
        ),
      ],
    );
  }

  Widget _buildDailySalesChart(Map<String, dynamic> report, NumberFormat formatter, ThemeData theme) {
    final dailySales = report['dailySales'] as List? ?? [];
    if (dailySales.isEmpty) return const SizedBox.shrink();

    final maxVal = dailySales
        .map((d) => (d['total'] as num?)?.toDouble() ?? 0)
        .reduce((a, b) => a > b ? a : b);
    if (maxVal == 0) return const SizedBox.shrink();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('المبيعات اليومية', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        const SizedBox(height: 8),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: SizedBox(
              height: 200,
              child: Column(
                children: [
                  Expanded(
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: dailySales.asMap().entries.map((entry) {
                        final day = entry.value;
                        final total = (day['total'] as num?)?.toDouble() ?? 0;
                        final heightRatio = maxVal > 0 ? total / maxVal : 0.0;
                        final barHeight = heightRatio * 140;
                        final dateStr = day['date'] as String? ?? '';
                        final label = dateStr.length >= 10 ? dateStr.substring(5, 10) : dateStr;
                        final isMax = total == maxVal;

                        return Expanded(
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 2),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                Text(
                                  formatter.format(total.toInt()),
                                  style: TextStyle(
                                    fontSize: 8,
                                    color: Colors.grey.shade600,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Container(
                                  height: barHeight.clamp(4, 140),
                                  decoration: BoxDecoration(
                                    gradient: LinearGradient(
                                      begin: Alignment.topCenter,
                                      end: Alignment.bottomCenter,
                                      colors: isMax
                                          ? [AppTheme.primaryColor, AppTheme.primaryDark]
                                          : [AppTheme.primaryColor.withValues(alpha: 0.6), AppTheme.primaryColor.withValues(alpha: 0.2)],
                                    ),
                                    borderRadius: const BorderRadius.vertical(top: Radius.circular(4)),
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  label,
                                  style: TextStyle(fontSize: 8, color: Colors.grey.shade500),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildOrdersByStatus(Map<String, dynamic> report, NumberFormat formatter) {
    final ordersByStatus = report['ordersByStatus'] as List? ?? [];
    if (ordersByStatus.isEmpty) return const SizedBox.shrink();

    final total = ordersByStatus.fold<int>(0, (sum, item) => sum + ((item['count'] as num?)?.toInt() ?? 0));
    if (total == 0) return const SizedBox.shrink();

    final statusColors = {
      'PENDING': AppTheme.warningColor,
      'ACCEPTED': AppTheme.infoColor,
      'PREPARING': const Color(0xFF6366F1),
      'READY': const Color(0xFF14B8A6),
      'OUT_FOR_DELIVERY': const Color(0xFF8B5CF6),
      'DELIVERED': AppTheme.successColor,
      'CANCELLED': AppTheme.errorColor,
      'REJECTED': Colors.grey,
      'RETURNED': const Color(0xFFF97316),
    };

    final statusLabels = {
      'PENDING': 'قيد الانتظار',
      'ACCEPTED': 'مقبول',
      'PREPARING': 'قيد التحضير',
      'READY': 'جاهز',
      'OUT_FOR_DELIVERY': 'خرج للتوصيل',
      'DELIVERED': 'مكتمل',
      'CANCELLED': 'ملغي',
      'REJECTED': 'مرفوض',
      'RETURNED': 'مرتجع',
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('حالة الطلبات', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        const SizedBox(height: 8),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                SizedBox(
                  height: 24,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Row(
                      children: ordersByStatus.map<Widget>((item) {
                        final count = (item['count'] as num?)?.toInt() ?? 0;
                        final fraction = total > 0 ? count / total : 0.0;
                        final status = item['status'] as String? ?? item['key'] as String? ?? '';
                        final flex = (fraction * 100).round().clamp(1, 100);
                        return Expanded(
                          flex: flex,
                          child: Container(color: statusColors[status] ?? Colors.grey),
                        );
                      }).toList(),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                ...ordersByStatus.map((item) {
                  final count = (item['count'] as num?)?.toInt() ?? 0;
                  final status = item['status'] as String? ?? item['key'] as String? ?? '';
                  final label = statusLabels[status] ?? item['name'] ?? status;
                  final fraction = total > 0 ? count / total : 0.0;
                  final color = statusColors[status] ?? Colors.grey;

                  return Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Row(children: [
                      Container(width: 12, height: 12, decoration: BoxDecoration(
                        color: color,
                        shape: BoxShape.circle,
                      )),
                      const SizedBox(width: 8),
                      Expanded(child: Text(label, style: const TextStyle(fontSize: 13))),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: color.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          '${formatter.format(count)}',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: color,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      SizedBox(
                        width: 40,
                        child: Text(
                          '${(fraction * 100).toStringAsFixed(0)}%',
                          style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                          textAlign: TextAlign.right,
                        ),
                      ),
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

  Widget _buildTopProducts(Map<String, dynamic> report, NumberFormat formatter, ThemeData theme) {
    final topProducts = report['topProducts'] as List? ?? [];
    if (topProducts.isEmpty) return const SizedBox.shrink();

    final maxQuantity = topProducts.isEmpty
        ? 1
        : topProducts
            .map((p) => (p['quantity'] as num?)?.toInt() ?? 0)
            .reduce((a, b) => a > b ? a : b)
            .toInt();
    if (maxQuantity == 0) return const SizedBox.shrink();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('أفضل المنتجات', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        const SizedBox(height: 8),
        Card(
          child: Column(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: Colors.grey.shade200)),
                ),
                child: Row(children: [
                  const SizedBox(width: 24),
                  const Expanded(child: Text('المنتج', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12))),
                  SizedBox(width: 60, child: Text('الكمية', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12), textAlign: TextAlign.center)),
                  SizedBox(width: 80, child: Text('الإيرادات', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12), textAlign: TextAlign.right)),
                ]),
              ),
              ...topProducts.take(10).toList().asMap().entries.map((entry) {
                final i = entry.key;
                final p = entry.value;
                final name = p['name'] as String? ?? '---';
                final quantity = (p['quantity'] as num?)?.toInt() ?? 0;
                final revenue = (p['revenue'] as num?)?.toDouble() ?? 0;
                final fraction = maxQuantity > 0 ? quantity / maxQuantity : 0.0;

                return Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  decoration: i < topProducts.length - 1
                      ? BoxDecoration(border: Border(bottom: BorderSide(color: Colors.grey.shade100)))
                      : null,
                  child: Column(
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          CircleAvatar(
                            radius: 10,
                            backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
                            child: Text('${i + 1}', style: TextStyle(fontSize: 10, color: AppTheme.primaryColor, fontWeight: FontWeight.bold)),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(name, style: const TextStyle(fontSize: 12), maxLines: 1, overflow: TextOverflow.ellipsis),
                          ),
                          SizedBox(
                            width: 60,
                            child: Text('${formatter.format(quantity)}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600), textAlign: TextAlign.center),
                          ),
                          SizedBox(
                            width: 80,
                            child: Text('${formatter.format(revenue.toInt())} ج.م', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppTheme.primaryColor), textAlign: TextAlign.right),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(4),
                        child: LinearProgressIndicator(
                          value: fraction,
                          backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
                          valueColor: AlwaysStoppedAnimation<Color>(AppTheme.primaryColor),
                          minHeight: 4,
                        ),
                      ),
                    ],
                  ),
                );
              }),
            ],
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
  final IconData? trend;
  final Color? trendColor;

  const _SummaryCard({
    required this.icon,
    required this.label,
    required this.value,
    required this.color,
    this.trend,
    this.trendColor,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                child: Icon(icon, color: color, size: 18),
              ),
              if (trend != null && trendColor != null) ...[
                const Spacer(),
                Icon(trend, color: trendColor, size: 16),
              ],
            ]),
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
