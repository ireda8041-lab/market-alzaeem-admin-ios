import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../services/ringtone_service.dart';
import '../../providers.dart';

class OrderDetailScreen extends ConsumerStatefulWidget {
  final int orderId;
  const OrderDetailScreen({super.key, required this.orderId});

  @override
  ConsumerState<OrderDetailScreen> createState() => _OrderDetailScreenState();
}

class _OrderDetailScreenState extends ConsumerState<OrderDetailScreen> {
  Order? _order;
  bool _loading = true;
  bool _updating = false;

  @override
  void initState() {
    super.initState();
    RingtoneService.stopRingtone();
    _load();
  }

  Future<void> _load() async {
    try {
      final svc = ref.read(adminOrderServiceProvider);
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

  Future<void> _updateStatus(String status) async {
    setState(() => _updating = true);
    try {
      await ref.read(adminOrderServiceProvider).updateStatus(widget.orderId, status);
      if (!mounted) return;
      await _load();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('تم تحديث حالة الطلب'), backgroundColor: AppTheme.successColor),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('فشل تحديث الحالة'), backgroundColor: Colors.red),
      );
    }
    if (mounted) setState(() => _updating = false);
  }

  Future<void> _callCustomer(String phone) async {
    final uri = Uri.parse('tel:$phone');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    }
  }

  Future<void> _viewOnMap(String? address) async {
    if (address == null || address.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('لا يوجد عنوان للتوجيه إليه')),
      );
      return;
    }
    final encoded = Uri.encodeComponent(address);
    final uri = Uri.parse('https://www.google.com/maps/search/?api=1&query=$encoded');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    }
  }

  Future<void> _assignDeliveryAgent() async {
    final agentId = await showDialog<int>(
      context: context,
      builder: (ctx) {
        final ctrl = TextEditingController();
        return AlertDialog(
          title: const Text('تعيين مندوب توصيل'),
          content: TextField(
            controller: ctrl,
            decoration: const InputDecoration(labelText: 'رقم المندوب'),
            keyboardType: TextInputType.number,
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
            ElevatedButton(onPressed: () {
              final id = int.tryParse(ctrl.text);
              Navigator.pop(ctx, id);
            }, child: const Text('تعيين')),
          ],
        );
      },
    );
    if (agentId == null) return;
    try {
      await ref.read(adminOrderServiceProvider).assignDeliveryAgent(widget.orderId, agentId);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تم تعيين المندوب'), backgroundColor: AppTheme.successColor),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('فشل تعيين المندوب'), backgroundColor: Colors.red),
      );
    }
  }

  List<({String status, String label, Color? color})> _getAvailableActions(String currentStatus) {
    switch (currentStatus) {
      case 'PENDING':
        return [
          (status: 'ACCEPTED', label: 'قبول الطلب', color: AppTheme.successColor),
          (status: 'REJECTED', label: 'رفض الطلب', color: AppTheme.errorColor),
        ];
      case 'ACCEPTED':
        return [
          (status: 'PREPARING', label: 'بدء التحضير', color: const Color(0xFF6366F1)),
        ];
      case 'PREPARING':
        return [
          (status: 'READY', label: 'تجهيز الطلب', color: const Color(0xFF14B8A6)),
        ];
      case 'READY':
        return [
          (status: 'OUT_FOR_DELIVERY', label: 'خرج للتوصيل', color: const Color(0xFF8B5CF6)),
        ];
      case 'OUT_FOR_DELIVERY':
        return [
          (status: 'DELIVERED', label: 'تم التوصيل', color: AppTheme.successColor),
        ];
      default:
        return [];
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_order != null ? 'طلب #${_order!.orderNumber}' : 'تفاصيل الطلب'),
        actions: [
          if (_order != null)
            IconButton(
              icon: const Icon(Icons.phone),
              tooltip: 'اتصال بالعميل',
              onPressed: _order!.userPhone != null ? () => _callCustomer(_order!.userPhone!) : null,
            ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _order == null
              ? const Center(child: Text('الطلب غير موجود'))
              : RefreshIndicator(
                  onRefresh: _load,
                  child: SingleChildScrollView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _buildStatusBanner(_order!),
                        const SizedBox(height: 16),
                        _buildOrderInfoCard(_order!),
                        const SizedBox(height: 12),
                        _buildItemsCard(_order!),
                        const SizedBox(height: 12),
                        _buildCustomerCard(_order!),
                        const SizedBox(height: 16),
                        _buildActionButtons(_order!),
                        const SizedBox(height: 24),
                      ],
                    ),
                  ),
                ),
    );
  }

  Widget _buildStatusBanner(Order order) {
    final color = AppTheme.getStatusColor(order.status);
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: color.withValues(alpha: 0.3)),
      ),
      child: Row(children: [
        Icon(Icons.circle, color: color, size: 12),
        const SizedBox(width: 8),
        Text(order.statusLabel, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18, color: color)),
        const Spacer(),
        Text(order.formattedTotal, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
      ]),
    );
  }

  Widget _buildOrderInfoCard(Order order) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('معلومات الطلب', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          const SizedBox(height: 12),
          _InfoRow(label: 'رقم الطلب', value: order.orderNumber),
          _InfoRow(label: 'تاريخ الإنشاء', value: DateFormat('d/M/y HH:mm').format(order.createdAt)),
          _InfoRow(label: 'طريقة الدفع', value: Order.paymentArabic(order.paymentMethod)),
          _InfoRow(label: 'حالة الدفع', value: order.paymentStatus),
          if (order.branchName != null) _InfoRow(label: 'الفرع', value: order.branchName!),
          if (order.customerNote != null && order.customerNote!.isNotEmpty)
            _InfoRow(label: 'ملاحظات العميل', value: order.customerNote!),
        ]),
      ),
    );
  }

  Widget _buildItemsCard(Order order) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('المنتجات', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          const SizedBox(height: 8),
          ...order.items.map((item) => Padding(
            padding: const EdgeInsets.symmetric(vertical: 6),
            child: Row(children: [
              Text('${item.quantity}x', style: const TextStyle(fontWeight: FontWeight.bold)),
              const SizedBox(width: 8),
              Expanded(child: Text(item.product.name)),
              Text('${NumberFormat('#,##0.00', 'en_US').format(item.total)} ج.م', style: const TextStyle(fontWeight: FontWeight.w600)),
            ]),
          )),
          const Divider(),
          _InfoRow(label: 'المجموع الفرعي', value: '${NumberFormat('#,##0.00', 'en_US').format(order.subtotal)} ج.م'),
          if (order.discountAmount > 0)
            _InfoRow(label: 'الخصم', value: '-${NumberFormat('#,##0.00', 'en_US').format(order.discountAmount)} ج.م', valueColor: AppTheme.successColor),
          _InfoRow(label: 'رسوم التوصيل', value: '${NumberFormat('#,##0.00', 'en_US').format(order.deliveryFee)} ج.م'),
          const Divider(),
          _InfoRow(label: 'الإجمالي', value: order.formattedTotal, bold: true),
        ]),
      ),
    );
  }

  Widget _buildCustomerCard(Order order) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('معلومات العميل', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          const SizedBox(height: 12),
          _InfoRow(label: 'الاسم', value: order.userName ?? 'غير معروف'),
          _InfoRow(label: 'رقم الجوال', value: order.userPhone ?? ''),
          const SizedBox(height: 8),
          Row(children: [
            if (order.userPhone != null)
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _callCustomer(order.userPhone!),
                  icon: const Icon(Icons.phone, size: 18),
                  label: const Text('اتصال'),
                  style: OutlinedButton.styleFrom(foregroundColor: AppTheme.primaryColor),
                ),
              ),
            const SizedBox(width: 8),
            Expanded(
              child: OutlinedButton.icon(
                onPressed: () => _viewOnMap(order.addressToShip),
                icon: const Icon(Icons.map, size: 18),
                label: const Text('عرض على الخريطة'),
                style: OutlinedButton.styleFrom(foregroundColor: AppTheme.infoColor),
              ),
            ),
          ]),
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: _assignDeliveryAgent,
              icon: const Icon(Icons.delivery_dining, size: 18),
              label: const Text('تعيين مندوب توصيل'),
              style: OutlinedButton.styleFrom(foregroundColor: const Color(0xFF8B5CF6)),
            ),
          ),
        ]),
      ),
    );
  }

  Widget _buildActionButtons(Order order) {
    final actions = _getAvailableActions(order.status);
    if (actions.isEmpty) return const SizedBox.shrink();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text('إجراءات', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        const SizedBox(height: 12),
        ...actions.map((action) => Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: SizedBox(
            height: 48,
            child: ElevatedButton(
              onPressed: _updating ? null : () => _updateStatus(action.status),
              style: ElevatedButton.styleFrom(
                backgroundColor: action.color,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              child: _updating
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : Text(action.label, style: const TextStyle(fontWeight: FontWeight.w600)),
            ),
          ),
        )),
        if (order.status != 'CANCELLED' && order.status != 'REJECTED' && order.status != 'DELIVERED') ...[
          const SizedBox(height: 8),
          SizedBox(
            height: 48,
            child: OutlinedButton(
              onPressed: _updating ? null : () => _updateStatus('CANCELLED'),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppTheme.errorColor,
                side: const BorderSide(color: AppTheme.errorColor),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              child: const Text('إلغاء الطلب', style: TextStyle(fontWeight: FontWeight.w600)),
            ),
          ),
        ],
      ],
    );
  }
}

class _InfoRow extends StatelessWidget {
  final String label;
  final String value;
  final Color? valueColor;
  final bool bold;

  const _InfoRow({required this.label, required this.value, this.valueColor, this.bold = false});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(width: 110, child: Text(label, style: TextStyle(color: Colors.grey.shade600, fontSize: 13))),
        Expanded(child: Text(value, textAlign: TextAlign.right, style: TextStyle(
          fontWeight: bold ? FontWeight.bold : FontWeight.normal,
          color: valueColor,
          fontSize: 13,
        ))),
      ]),
    );
  }
}
