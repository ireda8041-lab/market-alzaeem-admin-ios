import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'order_tracking_widget.dart';
import 'order_tracking_screen.dart';

class OrderDetailScreen extends ConsumerStatefulWidget {
  final int orderId;
  const OrderDetailScreen({super.key, required this.orderId});

  @override
  ConsumerState<OrderDetailScreen> createState() => _OrderDetailScreenState();
}

class _OrderDetailScreenState extends ConsumerState<OrderDetailScreen> {
  Order? _order;
  bool _loading = true;
  bool _cancelling = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final svc = ref.read(orderServiceProvider);
      final order = await svc.getOrder(widget.orderId);
      if (!mounted) return;
      setState(() { _order = order; _loading = false; });
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'تعذر تحميل تفاصيل الطلب';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(errorMessage), backgroundColor: Colors.red),
      );
    }
  }

  Future<void> _cancelOrder() async {
    final confirm = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(
      title: const Text('إلغاء الطلب'),
      content: const Text('هل أنت متأكد من إلغاء هذا الطلب؟'),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
        TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('إلغاء الطلب', style: TextStyle(color: Colors.red))),
      ],
    ));
    if (confirm != true) return;

    setState(() => _cancelling = true);
    try {
      await ref.read(orderServiceProvider).cancelOrder(widget.orderId);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم إلغاء الطلب'), backgroundColor: AppTheme.successColor));
      Navigator.pop(context, true);
    } catch (e) {
      if (!mounted) return;
      setState(() => _cancelling = false);
      String errorMessage = 'فشل: ${e.toString().replaceAll('Exception: ', '')}';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(errorMessage), backgroundColor: Colors.red));
    }
  }

  Future<void> _reorder() async {
    try {
      await ref.read(orderServiceProvider).reorder(widget.orderId);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم إعادة الطلب! تحقق من السلة'), backgroundColor: AppTheme.successColor));
      Navigator.popUntil(context, (route) => route.isFirst);
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'فشل إعادة الطلب';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(errorMessage), backgroundColor: Colors.red));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
        appBar: AppBar(title: Text(_order != null ? 'طلب ${_order!.orderNumber}' : 'تفاصيل الطلب')),
        body: _loading
            ? const Center(child: CircularProgressIndicator())
            : _order == null
                ? const Center(child: Text('الطلب غير موجود'))
                : RefreshIndicator(
                    onRefresh: _load,
                    child: SingleChildScrollView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(16),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      OrderTrackingTimeline(currentStatus: _order!.status),
                      const SizedBox(height: 12),
                      SizedBox(
                        width: double.infinity,
                        child: OutlinedButton.icon(
                          onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                            builder: (_) => OrderTrackingScreen(orderId: widget.orderId, orderNumber: _order!.orderNumber),
                          )),
                          icon: const Icon(Icons.map, size: 18),
                          label: const Text('تتبع الطلب على الخريطة'),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: Colors.blue.shade700,
                            side: BorderSide(color: Colors.blue.shade300),
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            const Text('المنتجات', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                            const SizedBox(height: 8),
                            ..._order!.items.map((item) => Padding(
                              padding: const EdgeInsets.symmetric(vertical: 6),
                              child: Row(children: [
                                Text('${item.quantity}x', style: const TextStyle(fontWeight: FontWeight.bold)),
                                const SizedBox(width: 8),
                                Expanded(child: Text(item.product.name)),
                                Text('${item.total.toStringAsFixed(2)} ج.م', style: const TextStyle(fontWeight: FontWeight.w600)),
                              ]),
                            )),
                            const Divider(),
                            _Row(label: 'المجموع الفرعي', value: '${_order!.subtotal.toStringAsFixed(2)} ج.م'),
                            if (_order!.discountAmount > 0) _Row(label: 'الخصم', value: '-${_order!.discountAmount.toStringAsFixed(2)} ج.م', valueColor: AppTheme.successColor),
                            _Row(label: 'رسوم التوصيل', value: '${_order!.deliveryFee.toStringAsFixed(2)} ج.م'),
                            const Divider(),
                            _Row(label: 'الإجمالي', value: '${_order!.totalAmount.toStringAsFixed(2)} ج.م', bold: true),
                          ]),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            const Text('معلومات التوصيل', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                            const SizedBox(height: 8),
                            _Row(label: 'العنوان', value: _order!.addressToShip),
                            _Row(label: 'طريقة الدفع', value: Order.paymentArabic(_order!.paymentMethod)),
                            _Row(label: 'حالة الدفع', value: _order!.paymentStatus),
                            if (_order!.branchName != null) _Row(label: 'الفرع', value: _order!.branchName!),
                            if (_order!.customerNote != null && _order!.customerNote!.isNotEmpty) _Row(label: 'ملاحظات', value: _order!.customerNote!),
                          ]),
                        ),
                      ),
                      const SizedBox(height: 24),
                      if (_order!.status == 'PENDING')
                        SizedBox(width: double.infinity, child: OutlinedButton(
                          onPressed: _cancelling ? null : _cancelOrder,
                          style: OutlinedButton.styleFrom(foregroundColor: Colors.red, padding: const EdgeInsets.all(14)),
                          child: _cancelling ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2)) : const Text('إلغاء الطلب', style: TextStyle(fontSize: 16)),
                        )),
                      if (_order!.status == 'DELIVERED' || _order!.status == 'CANCELLED') ...[
                        const SizedBox(height: 8),
                        SizedBox(width: double.infinity, child: OutlinedButton.icon(
                          onPressed: _reorder,
                          icon: const Icon(Icons.replay),
                          label: const Text('إعادة الطلب'),
                          style: OutlinedButton.styleFrom(foregroundColor: AppTheme.primaryColor, padding: const EdgeInsets.all(14)),
                        )),
                      ],
                    ]),
                  ),
                ),
    );
  }
}

class _Row extends StatelessWidget {
  final String label;
  final String value;
  final Color? valueColor;
  final bool bold;

  const _Row({required this.label, required this.value, this.valueColor, this.bold = false});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(width: 100, child: Text(label, style: TextStyle(color: Colors.grey.shade600, fontSize: 13))),
        Expanded(child: Text(value, textAlign: TextAlign.right, style: TextStyle(fontWeight: bold ? FontWeight.bold : FontWeight.normal, color: valueColor, fontSize: 13))),
      ]),
    );
  }
}
