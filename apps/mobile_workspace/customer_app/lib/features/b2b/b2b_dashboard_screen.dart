import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

final _b2bDashboardProvider = FutureProvider.autoDispose<B2BDashboard?>((ref) async {
  try {
    return await ref.watch(b2bServiceProvider).getDashboard();
  } catch (_) {
    return null;
  }
});

class B2BDashboardScreen extends ConsumerStatefulWidget {
  const B2BDashboardScreen({super.key});

  @override
  ConsumerState<B2BDashboardScreen> createState() => _B2BDashboardScreenState();
}

class _B2BDashboardScreenState extends ConsumerState<B2BDashboardScreen> {
  final _bulkItemsCtrl = TextEditingController();
  final _bulkNotesCtrl = TextEditingController();
  bool _submittingBulk = false;

  @override
  void dispose() {
    _bulkItemsCtrl.dispose();
    _bulkNotesCtrl.dispose();
    super.dispose();
  }

  Future<void> _submitBulkOrder() async {
    if (_bulkItemsCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('يرجى إدخال المنتجات المطلوبة')));
      return;
    }
    setState(() => _submittingBulk = true);
    try {
      await ref.read(b2bServiceProvider).submitBulkOrder(
        items: [{'description': _bulkItemsCtrl.text.trim()}],
        notes: _bulkNotesCtrl.text.trim().isEmpty ? null : _bulkNotesCtrl.text.trim(),
      );
      if (!mounted) return;
      _bulkItemsCtrl.clear();
      _bulkNotesCtrl.clear();
      ref.invalidate(_b2bDashboardProvider);
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم تقديم الطلب بنجاح'), backgroundColor: AppTheme.successColor));
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e'), backgroundColor: Colors.red));
    }
    if (mounted) setState(() => _submittingBulk = false);
  }

  Future<void> _contactSales() async {
    try {
      final settings = await ref.read(apiClientProvider).get('/api/settings');
      if (settings.data['success'] == true) {
        final whatsapp = settings.data['data']['settings']['supportWhatsapp']?.toString();
        if (whatsapp != null) {
          final clean = whatsapp.replaceAll(RegExp(r'[\s+]'), '');
          final uri = Uri.parse('https://wa.me/$clean');
          if (await canLaunchUrl(uri)) { await launchUrl(uri); return; }
        }
      }
    } catch (_) {}
    await launchUrl(Uri.parse(AppDefaults.whatsappUrl));
  }

  @override
  Widget build(BuildContext context) {
    final dashAsync = ref.watch(_b2bDashboardProvider);
    final formatter = NumberFormat('#,##0', 'en_US');

    return Scaffold(
      appBar: AppBar(title: const Text('حساب تجاري B2B'), centerTitle: true),
      body: dashAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => ErrorState(message: 'فشل تحميل لوحة B2B', onRetry: () => ref.invalidate(_b2bDashboardProvider)),
        data: (dash) {
          if (dash == null) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(32),
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  const Icon(Icons.business, size: 72, color: Colors.grey),
                  const SizedBox(height: 16),
                  const Text('لم يتم تفعيل حساب B2B بعد', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  Text('قدّم طلبك للاستفادة من أسعار الجملة والائتمان', style: TextStyle(color: Colors.grey.shade600), textAlign: TextAlign.center),
                  const SizedBox(height: 24),
                  ElevatedButton(onPressed: () => Navigator.pushNamed(context, '/b2b-apply'), child: const Text('تقديم طلب حساب تجاري')),
                ]),
              ),
            );
          }

          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(_b2bDashboardProvider),
            child: SingleChildScrollView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.all(16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                _buildCreditCard(dash, formatter),
                const SizedBox(height: 16),
                if (dash.pendingOrders.isNotEmpty) _buildPendingOrders(dash),
                if (dash.invoices.isNotEmpty) _buildInvoices(dash, formatter),
                if (dash.wholesaleProducts.isNotEmpty) _buildWholesaleProducts(dash, formatter),
                _buildBulkOrderForm(),
                const SizedBox(height: 16),
                _buildContactButton(),
                const SizedBox(height: 24),
              ]),
            ),
          );
        },
      ),
    );
  }

  Widget _buildCreditCard(B2BDashboard dash, NumberFormat formatter) {
    final usedPercent = dash.creditLimit > 0 ? (dash.creditUsed / dash.creditLimit) : 0.0;
    final isWarning = usedPercent > 0.8;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: isWarning
              ? [Colors.orange.shade700, Colors.orange.shade500]
              : [const Color(0xFF059669), const Color(0xFF10B981)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(color: const Color(0xFF059669).withValues(alpha: 0.3), blurRadius: 12, offset: const Offset(0, 4)),
        ],
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(10)),
            child: const Icon(Icons.credit_card, color: Colors.white, size: 24),
          ),
          const SizedBox(width: 12),
          Text('الحد الائتماني', style: TextStyle(color: Colors.white.withValues(alpha: 0.8), fontSize: 14)),
          const Spacer(),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(20)),
            child: Text(dash.b2bStatus == 'APPROVED' ? 'مفعل' : 'قيد المراجعة', style: const TextStyle(color: Colors.white, fontSize: 12)),
          ),
        ]),
        const SizedBox(height: 16),
        Text('${formatter.format(dash.creditLimit)} ج.م', style: const TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.bold)),
        const SizedBox(height: 12),
        ClipRRect(
          borderRadius: BorderRadius.circular(6),
          child: LinearProgressIndicator(value: usedPercent.clamp(0.0, 1.0), backgroundColor: Colors.white.withValues(alpha: 0.3), valueColor: AlwaysStoppedAnimation<Color>(Colors.white), minHeight: 8),
        ),
        const SizedBox(height: 8),
        Row(children: [
          Text('مستخدم: ${formatter.format(dash.creditUsed)} ج.م', style: TextStyle(color: Colors.white.withValues(alpha: 0.8), fontSize: 12)),
          const Spacer(),
          Text('متبقي: ${formatter.format(dash.creditRemaining)} ج.م', style: TextStyle(color: Colors.white.withValues(alpha: 0.8), fontSize: 12)),
        ]),
      ]),
    );
  }

  Widget _buildPendingOrders(B2BDashboard dash) {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Text('الطلبات المعلقة', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
      const SizedBox(height: 8),
      ...dash.pendingOrders.map((order) => Card(
        margin: const EdgeInsets.only(bottom: 8),
        child: ListTile(
          leading: Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(color: AppTheme.warningColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
            child: const Icon(Icons.receipt_long, color: AppTheme.warningColor, size: 20),
          ),
          title: Text('#${order.orderNumber}', style: const TextStyle(fontWeight: FontWeight.w600)),
          subtitle: Text('${order.itemCount} منتجات', style: TextStyle(color: Colors.grey.shade600, fontSize: 12)),
          trailing: Text('${NumberFormat('#,##0', 'en_US').format(order.total)} ج.م', style: const TextStyle(fontWeight: FontWeight.bold)),
        ),
      )),
    ]);
  }

  Widget _buildInvoices(B2BDashboard dash, NumberFormat formatter) {
    final overdueInvoices = dash.invoices.where((inv) => inv.status == 'OVERDUE' || (inv.status == 'PENDING' && inv.dueDate.isBefore(DateTime.now()))).toList();
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const SizedBox(height: 16),
      Row(children: [
        const Text('الفواتير', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        if (overdueInvoices.isNotEmpty) ...[
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
            decoration: BoxDecoration(color: Colors.red, borderRadius: BorderRadius.circular(10)),
            child: Text('${overdueInvoices.length}', style: const TextStyle(color: Colors.white, fontSize: 11)),
          ),
        ],
      ]),
      const SizedBox(height: 8),
      ...dash.invoices.map((inv) {
        final isOverdue = inv.status == 'OVERDUE' || (inv.status == 'PENDING' && inv.dueDate.isBefore(DateTime.now()));
        return Card(
          margin: const EdgeInsets.only(bottom: 8),
          child: ListTile(
            leading: Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: isOverdue ? Colors.red.shade50 : AppTheme.infoColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
              child: Icon(isOverdue ? Icons.warning_amber : Icons.receipt, color: isOverdue ? Colors.red : AppTheme.infoColor, size: 20),
            ),
            title: Text('#${inv.invoiceNumber}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
            subtitle: Text('مستحق: ${inv.dueDate.toString().substring(0, 10)}', style: TextStyle(color: isOverdue ? Colors.red : Colors.grey.shade600, fontSize: 12)),
            trailing: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
              Text('${formatter.format(inv.remainingAmount)} ج.م', style: TextStyle(fontWeight: FontWeight.bold, color: isOverdue ? Colors.red : Colors.black87)),
              Text('من ${formatter.format(inv.amount)} ج.م', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
            ]),
          ),
        );
      }),
    ]);
  }

  Widget _buildWholesaleProducts(B2BDashboard dash, NumberFormat formatter) {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const SizedBox(height: 16),
      const Text('أسعار الجملة', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
      const SizedBox(height: 8),
      SizedBox(
        height: 200,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          itemCount: dash.wholesaleProducts.length,
          separatorBuilder: (_, __) => const SizedBox(width: 8),
          itemBuilder: (_, i) {
            final p = dash.wholesaleProducts[i];
            return Container(
              width: 160,
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    if (p.image != null)
                      ClipRRect(borderRadius: BorderRadius.circular(8), child: Image.network(p.image!, height: 80, width: double.infinity, fit: BoxFit.cover, errorBuilder: (_, __, ___) => Container(height: 80, color: Colors.grey.shade100))),
                    const SizedBox(height: 8),
                    Text(p.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13), maxLines: 2, overflow: TextOverflow.ellipsis),
                    const SizedBox(height: 4),
                    Row(children: [
                      Text('${formatter.format(p.wholesalePrice)} ج.م', style: TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold, fontSize: 14)),
                      if (p.unit != null) ...[const SizedBox(width: 4), Text('/ ${p.unit}', style: TextStyle(fontSize: 11, color: Colors.grey.shade500))],
                    ]),
                    if (p.retailPrice > p.wholesalePrice)
                      Text('تجزئة: ${formatter.format(p.retailPrice)} ج.م', style: TextStyle(fontSize: 10, color: Colors.grey.shade500, decoration: TextDecoration.lineThrough)),
                  ]),
                ),
              ),
            );
          },
        ),
      ),
    ]);
  }

  Widget _buildBulkOrderForm() {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const SizedBox(height: 16),
      const Text('طلب بالجملة', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
      const SizedBox(height: 8),
      Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(children: [
            TextField(
              controller: _bulkItemsCtrl,
              textDirection: ui.TextDirection.rtl,
              maxLines: 4,
              decoration: const InputDecoration(
                labelText: 'المنتجات المطلوبة *',
                hintText: 'اكتب اسم المنتجات والكميات المطلوبة...',
                border: OutlineInputBorder(),
                alignLabelWithHint: true,
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _bulkNotesCtrl,
              textDirection: ui.TextDirection.rtl,
              decoration: const InputDecoration(
                labelText: 'ملاحظات (اختياري)',
                prefixIcon: Icon(Icons.note),
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: _submittingBulk ? null : _submitBulkOrder,
                icon: _submittingBulk ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Icon(Icons.send),
                label: Text(_submittingBulk ? 'جاري الإرسال...' : 'إرسال الطلب'),
              ),
            ),
          ]),
        ),
      ),
    ]);
  }

  Widget _buildContactButton() {
    return SizedBox(
      width: double.infinity,
      child: OutlinedButton.icon(
        onPressed: _contactSales,
        icon: const Icon(Icons.headset_mic),
        label: const Text('التواصل مع المبيعات'),
        style: OutlinedButton.styleFrom(
          foregroundColor: const Color(0xFF25D366),
          side: const BorderSide(color: Color(0xFF25D366)),
          padding: const EdgeInsets.symmetric(vertical: 14),
        ),
      ),
    );
  }
}