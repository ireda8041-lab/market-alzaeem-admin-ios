import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

final returnDetailProvider = FutureProvider.autoDispose.family<ReturnRequest, int>((ref, id) async {
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/returns/$id');
  if (response.data['success'] == true) {
    return ReturnRequest.fromJson(response.data['data']);
  }
  throw Exception('Failed to load return request');
});

class ReturnDetailScreen extends ConsumerWidget {
  final int returnId;
  const ReturnDetailScreen({super.key, required this.returnId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detailAsync = ref.watch(returnDetailProvider(returnId));

    return Scaffold(
      appBar: AppBar(title: const Text('تفاصيل طلب الإرجاع')),
      body: detailAsync.when(
        data: (r) => SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: _getStatusColor(r.status).withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: _getStatusColor(r.status).withOpacity(0.3)),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(r.returnNumber, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: _getStatusColor(r.status),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(_getStatusLabel(r.status), style: const TextStyle(color: Colors.white, fontSize: 12)),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              _SectionCard(
                title: 'العميل',
                children: [
                  _InfoRow(label: 'الاسم', value: r.userName ?? '-'),
                  _InfoRow(label: 'الهاتف', value: r.userPhone ?? '-'),
                  _InfoRow(label: 'رقم الطلب', value: r.orderNumber ?? '-'),
                  if (r.orderTotal != null) _InfoRow(label: 'قيمة الطلب', value: '${r.orderTotal!.toStringAsFixed(2)} ج.م'),
                ],
              ),
              const SizedBox(height: 12),

              _SectionCard(
                title: 'بيانات الإرجاع',
                children: [
                  _InfoRow(label: 'السبب', value: r.reason),
                  if (r.customerNote != null) _InfoRow(label: 'ملاحظة العميل', value: r.customerNote!),
                  if (r.adminNote != null) _InfoRow(label: 'ملاحظة المسؤول', value: r.adminNote!),
                  _InfoRow(label: 'مبلغ الاسترداد', value: '${r.refundAmount.toStringAsFixed(2)} ج.م'),
                  if (r.reviewerName != null) _InfoRow(label: 'تمت المراجعة بواسطة', value: r.reviewerName!),
                ],
              ),
              const SizedBox(height: 12),

              if (r.items.isNotEmpty)
                _SectionCard(
                  title: 'المنتجات المرتجعة (${r.items.length})',
                  children: r.items.map((item) => ListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    leading: item.productImage != null
                        ? ClipRRect(borderRadius: BorderRadius.circular(8), child: Image.network(item.productImage!, width: 40, height: 40, fit: BoxFit.cover))
                        : const Icon(Icons.inventory_2),
                    title: Text(item.productName ?? 'منتج', style: const TextStyle(fontSize: 13)),
                    subtitle: item.reason != null ? Text(item.reason!, style: const TextStyle(fontSize: 11)) : null,
                    trailing: Text('${item.quantity} × ${item.price.toStringAsFixed(0)}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12)),
                  )).toList(),
                ),

              if (r.images.isNotEmpty) ...[
                const SizedBox(height: 12),
                _SectionCard(
                  title: 'الصور المرفقة (${r.images.length})',
                  children: [
                    SizedBox(
                      height: 100,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: r.images.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 8),
                        itemBuilder: (_, i) => ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: Image.network(r.images[i].url, width: 100, height: 100, fit: BoxFit.cover),
                        ),
                      ),
                    ),
                  ],
                ),
              ],

              if (r.status == 'PENDING') ...[
                const SizedBox(height: 24),
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () => _showApproveDialog(context, ref, r),
                        icon: const Icon(Icons.check_circle, color: Colors.white),
                        label: const Text('موافقة', style: TextStyle(color: Colors.white)),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.blue,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () => _showRejectDialog(context, ref, r),
                        icon: const Icon(Icons.cancel, color: Colors.white),
                        label: const Text('رفض', style: TextStyle(color: Colors.white)),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.red,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                        ),
                      ),
                    ),
                  ],
                ),
              ],

              if (r.status == 'APPROVED')
                Padding(
                  padding: const EdgeInsets.only(top: 16),
                  child: SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: () => _processRefund(context, ref, r),
                      icon: const Icon(Icons.payments, color: Colors.white),
                      label: const Text('تأكيد الاسترداد', style: TextStyle(color: Colors.white)),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.green,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('خطأ: $e')),
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'PENDING': return Colors.orange;
      case 'APPROVED': return Colors.blue;
      case 'REJECTED': return Colors.red;
      case 'INSPECTING': return Colors.purple;
      case 'REFUNDED': return Colors.green;
      case 'CLOSED': return Colors.grey;
      default: return Colors.grey;
    }
  }

  String _getStatusLabel(String status) {
    switch (status) {
      case 'PENDING': return 'قيد الانتظار';
      case 'APPROVED': return 'تمت الموافقة';
      case 'REJECTED': return 'مرفوض';
      case 'INSPECTING': return 'قيد الفحص';
      case 'REFUNDED': return 'تم الاسترداد';
      case 'CLOSED': return 'مغلق';
      default: return status;
    }
  }

  void _showApproveDialog(BuildContext context, WidgetRef ref, ReturnRequest r) {
    final amountController = TextEditingController(text: r.refundAmount.toString());
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('الموافقة على الإرجاع'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: amountController,
              decoration: const InputDecoration(labelText: 'مبلغ الاسترداد', prefixText: 'ج.م '),
              keyboardType: TextInputType.number,
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(
            onPressed: () async {
              Navigator.pop(ctx);
              try {
                final client = ref.read(apiClientProvider);
                await client.post('/api/returns/${r.id}/approve', data: {
                  'refundAmount': double.tryParse(amountController.text) ?? r.refundAmount,
                  'refundMethod': 'WALLET',
                });
                ref.invalidate(returnDetailProvider(returnId));
                if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تمت الموافقة')));
              } catch (e) {
                if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e')));
              }
            },
            child: const Text('تأكيد'),
          ),
        ],
      ),
    );
  }

  void _showRejectDialog(BuildContext context, WidgetRef ref, ReturnRequest r) {
    final reasonController = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('رفض الإرجاع'),
        content: TextField(
          controller: reasonController,
          decoration: const InputDecoration(labelText: 'سبب الرفض'),
          maxLines: 3,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            onPressed: () async {
              if (reasonController.text.isEmpty) return;
              Navigator.pop(ctx);
              try {
                final client = ref.read(apiClientProvider);
                await client.post('/api/returns/${r.id}/reject', data: {'rejectionReason': reasonController.text});
                ref.invalidate(returnDetailProvider(returnId));
                if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم الرفض')));
              } catch (e) {
                if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e')));
              }
            },
            child: const Text('تأكيد الرفض'),
          ),
        ],
      ),
    );
  }

  void _processRefund(BuildContext context, WidgetRef ref, ReturnRequest r) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('تأكيد الاسترداد'),
        content: Text('سيتم استرداد مبلغ ${r.refundAmount.toStringAsFixed(2)} ج.م'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.green),
            onPressed: () async {
              Navigator.pop(ctx);
              try {
                final client = ref.read(apiClientProvider);
                await client.post('/api/returns/${r.id}/refund', data: {'refundMethod': 'WALLET'});
                ref.invalidate(returnDetailProvider(returnId));
                if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم الاسترداد')));
              } catch (e) {
                if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e')));
              }
            },
            child: const Text('تأكيد'),
          ),
        ],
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
