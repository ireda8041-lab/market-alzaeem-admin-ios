import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

final poDetailProvider = FutureProvider.autoDispose.family<PurchaseOrder, int>((ref, id) async {
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/purchase-orders/$id');
  if (response.data['success'] == true) {
    return PurchaseOrder.fromJson(response.data['data']);
  }
  throw Exception('Failed to load purchase order');
});

class PurchaseOrderDetailScreen extends ConsumerWidget {
  final int poId;
  const PurchaseOrderDetailScreen({super.key, required this.poId});

  Color _statusColor(PurchaseOrderStatus status) {
    switch (status) {
      case PurchaseOrderStatus.draft: return Colors.grey;
      case PurchaseOrderStatus.pendingApproval: return Colors.orange;
      case PurchaseOrderStatus.approved: return Colors.green;
      case PurchaseOrderStatus.sent: return Colors.blue;
      case PurchaseOrderStatus.partiallyReceived: return Colors.purple;
      case PurchaseOrderStatus.received: return Colors.teal;
      case PurchaseOrderStatus.cancelled: return Colors.red;
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detailAsync = ref.watch(poDetailProvider(poId));
    return Scaffold(
      appBar: AppBar(title: const Text('تفاصيل أمر الشراء')),
      body: detailAsync.when(
        data: (po) => RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(poDetailProvider(poId));
          },
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: _statusColor(po.status).withOpacity(0.1),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: _statusColor(po.status).withOpacity(0.3)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(po.orderNumber, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        decoration: BoxDecoration(
                          color: _statusColor(po.status),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(po.status.displayName, style: const TextStyle(color: Colors.white, fontSize: 12)),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),

                _SectionCard(
                  title: 'المورد',
                  children: [
                    _InfoRow(label: 'الاسم', value: po.vendorName ?? '-'),
                    _InfoRow(label: 'المبلغ الإجمالي', value: '${po.totalAmount.toStringAsFixed(2)} ج.م'),
                    if (po.expectedDate != null) _InfoRow(label: 'تاريخ التسليم المتوقع', value: po.expectedDate!),
                    _InfoRow(label: 'تاريخ الإنشاء', value: po.createdAt),
                  ],
                ),
                const SizedBox(height: 12),

                if (po.notes != null)
                  _SectionCard(
                    title: 'ملاحظات',
                    children: [_InfoRow(label: 'ملاحظات', value: po.notes!)],
                  ),
                if (po.notes != null) const SizedBox(height: 12),

                if (po.items.isNotEmpty)
                  _SectionCard(
                    title: 'المنتجات (${po.items.length})',
                    children: [
                      const Divider(),
                      ...po.items.map((item) => Padding(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        child: Row(
                          children: [
                            Expanded(flex: 3, child: Text(item.productName ?? 'منتج', style: const TextStyle(fontSize: 13))),
                            Expanded(flex: 1, child: Text('${item.quantity}', style: const TextStyle(fontSize: 12), textAlign: TextAlign.center)),
                            Expanded(flex: 1, child: Text('${item.unitPrice.toStringAsFixed(0)}', style: const TextStyle(fontSize: 12), textAlign: TextAlign.center)),
                            Expanded(flex: 1, child: Text('${item.total.toStringAsFixed(0)}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600), textAlign: TextAlign.center)),
                            Expanded(flex: 1, child: Text('${item.receivedQuantity}', style: const TextStyle(fontSize: 12), textAlign: TextAlign.center)),
                          ],
                        ),
                      )),
                    ],
                  ),
                if (po.items.isNotEmpty) const SizedBox(height: 12),

                if (po.goodsReceivedNotes != null && po.goodsReceivedNotes!.isNotEmpty)
                  _SectionCard(
                    title: 'إذونات الاستلام المرتبطة (${po.goodsReceivedNotes!.length})',
                    children: po.goodsReceivedNotes!.map((grn) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      title: Text(grn.grnNumber, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500)),
                      subtitle: Text(grn.receivedAt, style: const TextStyle(fontSize: 11)),
                      trailing: const Icon(Icons.chevron_left, size: 18),
                      onTap: () => Navigator.pushNamed(context, '/goods-received-detail', arguments: {'grnId': grn.id}),
                    )).toList(),
                  ),

                const SizedBox(height: 24),
                _buildActionButtons(context, ref, po),
                const SizedBox(height: 16),
              ],
            ),
          ),
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('خطأ: $e')),
      ),
    );
  }

  Widget _buildActionButtons(BuildContext context, WidgetRef ref, PurchaseOrder po) {
    switch (po.status) {
      case PurchaseOrderStatus.draft:
        return Row(
          children: [
            Expanded(
              child: ElevatedButton.icon(
                onPressed: () => _requestApproval(context, ref),
                icon: const Icon(Icons.send, color: Colors.white),
                label: const Text('طلب موافقة', style: TextStyle(color: Colors.white)),
                style: ElevatedButton.styleFrom(backgroundColor: Colors.orange, padding: const EdgeInsets.symmetric(vertical: 14)),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: ElevatedButton.icon(
                onPressed: () => _cancelOrder(context, ref),
                icon: const Icon(Icons.cancel, color: Colors.white),
                label: const Text('إلغاء', style: TextStyle(color: Colors.white)),
                style: ElevatedButton.styleFrom(backgroundColor: Colors.red, padding: const EdgeInsets.symmetric(vertical: 14)),
              ),
            ),
          ],
        );
      case PurchaseOrderStatus.pendingApproval:
        return Row(
          children: [
            Expanded(
              child: ElevatedButton.icon(
                onPressed: () => _approveOrder(context, ref),
                icon: const Icon(Icons.check_circle, color: Colors.white),
                label: const Text('موافقة', style: TextStyle(color: Colors.white)),
                style: ElevatedButton.styleFrom(backgroundColor: Colors.green, padding: const EdgeInsets.symmetric(vertical: 14)),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: ElevatedButton.icon(
                onPressed: () => _cancelOrder(context, ref),
                icon: const Icon(Icons.cancel, color: Colors.white),
                label: const Text('إلغاء', style: TextStyle(color: Colors.white)),
                style: ElevatedButton.styleFrom(backgroundColor: Colors.red, padding: const EdgeInsets.symmetric(vertical: 14)),
              ),
            ),
          ],
        );
      case PurchaseOrderStatus.approved:
        return Row(
          children: [
            Expanded(
              child: ElevatedButton.icon(
                onPressed: () => _sendToVendor(context, ref),
                icon: const Icon(Icons.send, color: Colors.white),
                label: const Text('إرسال للمورد', style: TextStyle(color: Colors.white)),
                style: ElevatedButton.styleFrom(backgroundColor: Colors.blue, padding: const EdgeInsets.symmetric(vertical: 14)),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: ElevatedButton.icon(
                onPressed: () => _cancelOrder(context, ref),
                icon: const Icon(Icons.cancel, color: Colors.white),
                label: const Text('إلغاء', style: TextStyle(color: Colors.white)),
                style: ElevatedButton.styleFrom(backgroundColor: Colors.red, padding: const EdgeInsets.symmetric(vertical: 14)),
              ),
            ),
          ],
        );
      case PurchaseOrderStatus.sent:
        return Row(
          children: [
            Expanded(
              child: ElevatedButton.icon(
                onPressed: () => Navigator.pushNamed(context, '/create-grn', arguments: {'poId': po.id}),
                icon: const Icon(Icons.inventory, color: Colors.white),
                label: const Text('استلام', style: TextStyle(color: Colors.white)),
                style: ElevatedButton.styleFrom(backgroundColor: Colors.teal, padding: const EdgeInsets.symmetric(vertical: 14)),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: ElevatedButton.icon(
                onPressed: () => _cancelOrder(context, ref),
                icon: const Icon(Icons.cancel, color: Colors.white),
                label: const Text('إلغاء', style: TextStyle(color: Colors.white)),
                style: ElevatedButton.styleFrom(backgroundColor: Colors.red, padding: const EdgeInsets.symmetric(vertical: 14)),
              ),
            ),
          ],
        );
      default:
        return const SizedBox.shrink();
    }
  }

  Future<void> _requestApproval(BuildContext context, WidgetRef ref) async {
    try {
      final client = ref.read(apiClientProvider);
      await client.post('/api/purchase-orders/$poId/submit');
      ref.invalidate(poDetailProvider(poId));
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم إرسال طلب الموافقة')));
    } catch (e) {
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e')));
    }
  }

  Future<void> _approveOrder(BuildContext context, WidgetRef ref) async {
    try {
      final client = ref.read(apiClientProvider);
      await client.post('/api/purchase-orders/$poId/approve');
      ref.invalidate(poDetailProvider(poId));
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تمت الموافقة')));
    } catch (e) {
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e')));
    }
  }

  Future<void> _cancelOrder(BuildContext context, WidgetRef ref) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('إلغاء أمر الشراء'),
        content: const Text('هل أنت متأكد من إلغاء أمر الشراء؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('تأكيد', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirm != true) return;
    try {
      final client = ref.read(apiClientProvider);
      await client.post('/api/purchase-orders/$poId/cancel');
      ref.invalidate(poDetailProvider(poId));
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم الإلغاء')));
    } catch (e) {
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e')));
    }
  }

  Future<void> _sendToVendor(BuildContext context, WidgetRef ref) async {
    try {
      final client = ref.read(apiClientProvider);
      await client.post('/api/purchase-orders/$poId/send');
      ref.invalidate(poDetailProvider(poId));
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم الإرسال للمورد')));
    } catch (e) {
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e')));
    }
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
