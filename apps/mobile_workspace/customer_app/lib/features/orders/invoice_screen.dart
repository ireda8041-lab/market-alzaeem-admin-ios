import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';

final _orderProvider = FutureProvider.autoDispose.family<Order, int>((ref, id) {
  return ref.watch(orderServiceProvider).getOrder(id);
});

class InvoiceScreen extends ConsumerWidget {
  final int orderId;
  const InvoiceScreen({super.key, required this.orderId});

  String _formatDate(DateTime dt) {
    return DateFormat('yyyy/MM/dd - hh:mm a', 'en').format(dt);
  }

  String _statusBadgeLabel(String status) {
    const labels = {
      'PAID': 'مدفوع',
      'UNPAID': 'غير مدفوع',
      'PENDING': 'معلق',
      'CANCELLED': 'ملغي',
      'REFUNDED': 'مسترجع',
    };
    return labels[status] ?? status;
  }

  Color _statusBadgeColor(String status) {
    switch (status) {
      case 'PAID':
      case 'DELIVERED':
        return AppTheme.successColor;
      case 'UNPAID':
      case 'PENDING':
        return AppTheme.warningColor;
      case 'CANCELLED':
      case 'REJECTED':
        return AppTheme.errorColor;
      default:
        return Colors.grey;
    }
  }

  String _generateInvoiceText(Order order) {
    final b = StringBuffer();
    final line = '─' * 48;
    b.writeln(line);
    b.writeln('               ماركت الزعيم');
    b.writeln('             Alzaeem Supermarket');
    b.writeln(line);
    b.writeln('فاتورة رقم #${order.orderNumber}');
    b.writeln('التاريخ: ${_formatDate(order.createdAt)}');
    b.writeln('الحالة: ${order.statusLabel}');
    b.writeln('طريقة الدفع: ${Order.paymentArabic(order.paymentMethod)}');
    b.writeln('العنوان: ${order.addressToShip}');
    b.writeln(line);
    b.writeln('${'المنتج'.padLeft(2)}   ${'السعر'.padLeft(2)}   ${'الكمية'.padLeft(2)}   ${'الإجمالي'.padLeft(2)}');
    b.writeln(line);
    for (final item in order.items) {
      final name = item.product.name.length > 20 ? '${item.product.name.substring(0, 20)}..' : item.product.name;
      final price = (item.unitPrice ?? item.product.price).toStringAsFixed(2);
      final qty = item.quantity.toString();
      final total = ((item.unitPrice ?? item.product.price) * item.quantity).toStringAsFixed(2);
      b.writeln('$name   $price   $qty   $total');
    }
    b.writeln(line);
    b.writeln('${'المجموع الفرعي:'}           ${order.subtotal.toStringAsFixed(2)} ج.م');
    b.writeln('${'رسوم التوصيل:'}           ${order.deliveryFee.toStringAsFixed(2)} ج.م');
    if (order.discountAmount > 0) {
      b.writeln('${'الخصم:'}           -${order.discountAmount.toStringAsFixed(2)} ج.م');
    }
    b.writeln(line.replaceRange(20, 28, '═' * 8));
    b.writeln('${'الإجمالي النهائي:'}           ${order.totalAmount.toStringAsFixed(2)} ج.م');
    b.writeln(line.replaceRange(20, 28, '═' * 8));
    b.writeln();
    b.writeln('شكراً لتسوقك من ماركت الزعيم!');
    return b.toString();
  }

  Future<void> _shareInvoice(Order order) async {
    final text = _generateInvoiceText(order);
    try {
      await Share.share(text, subject: 'فاتورة رقم #${order.orderNumber} - ماركت الزعيم');
    } catch (_) {}
  }

  Future<void> _downloadInvoice(Order order) async {
    final text = _generateInvoiceText(order);
    try {
      final dir = Directory.systemTemp;
      final file = File('${dir.path}/invoice_${order.orderNumber}.txt');
      await file.writeAsString(text, encoding: utf8);
      await Share.shareXFiles(
        [XFile(file.path)],
        subject: 'فاتورة رقم #${order.orderNumber} - ماركت الزعيم',
        text: 'فاتورة رقم #${order.orderNumber}',
      );
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(_orderProvider(orderId));

    return Scaffold(
      appBar: AppBar(
        title: const Text('الفاتورة'),
        actions: [
          if (async is AsyncData<Order>)
            IconButton(
              icon: const Icon(Icons.more_vert),
              onPressed: () => _showActionsSheet(context, async.value, ref),
            ),
        ],
      ),
      body: async.when(
        loading: () => _buildShimmer(context),
        error: (err, stack) => ErrorState(
          message: 'تعذر تحميل الفاتورة',
          onRetry: () => ref.invalidate(_orderProvider(orderId)),
        ),
        data: (order) => _buildInvoice(context, order, ref),
      ),
    );
  }

  void _showActionsSheet(BuildContext context, Order order, WidgetRef ref) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Container(width: 40, height: 4, decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2))),
            const SizedBox(height: 16),
            _ActionTile(
              icon: Icons.share,
              label: 'طباعة / مشاركة',
              onTap: () { Navigator.pop(ctx); _shareInvoice(order); },
            ),
            _ActionTile(
              icon: Icons.send,
              label: 'مشاركة عبر واتساب',
              onTap: () { Navigator.pop(ctx); _shareInvoice(order); },
            ),
            _ActionTile(
              icon: Icons.download,
              label: 'تحميل كملف نصي',
              onTap: () { Navigator.pop(ctx); _downloadInvoice(order); },
            ),
          ]),
        ),
      ),
    );
  }

  Widget _buildShimmer(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: ShimmerLoading(
        isLoading: true,
        child: Column(children: [
          _shimmerCard(context, children: [
            _shimmerHeader(),
            const SizedBox(height: 16),
            const _DottedDivider(),
            const SizedBox(height: 16),
            _shimmerInfoLines(),
            const SizedBox(height: 16),
            const _DottedDivider(),
            const SizedBox(height: 16),
            _shimmerTableHeader(),
            const SizedBox(height: 8),
            ...List.generate(3, (_) => _shimmerItemRow()),
            const SizedBox(height: 16),
            const _DottedDivider(),
            const SizedBox(height: 16),
            _shimmerTotalLines(),
          ]),
        ]),
      ),
    );
  }

  Widget _shimmerCard(BuildContext context, {required List<Widget> children}) {
    return Card(
      child: Padding(padding: const EdgeInsets.all(20), child: Column(children: children)),
    );
  }

  Widget _shimmerHeader() {
    return Column(children: [
      ShimmerItem(width: 48, height: 48, borderRadius: 24),
      const SizedBox(height: 12),
      ShimmerItem(width: 160, height: 20),
      const SizedBox(height: 8),
      ShimmerItem(width: 140, height: 14),
    ]);
  }

  Widget _shimmerInfoLines() {
    return Column(children: List.generate(4, (_) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(children: [
        ShimmerItem(width: 80, height: 14),
        const Spacer(),
        ShimmerItem(width: 140, height: 14),
      ]),
    )));
  }

  Widget _shimmerTableHeader() {
    return Row(children: [
      Expanded(flex: 3, child: ShimmerItem(height: 14)),
      Expanded(child: ShimmerItem(height: 14)),
      Expanded(child: ShimmerItem(height: 14)),
      Expanded(child: ShimmerItem(height: 14)),
    ]);
  }

  Widget _shimmerItemRow() {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(children: [
        Expanded(flex: 3, child: ShimmerItem(height: 14)),
        Expanded(child: ShimmerItem(height: 14)),
        Expanded(child: ShimmerItem(height: 14)),
        Expanded(child: ShimmerItem(height: 14)),
      ]),
    );
  }

  Widget _shimmerTotalLines() {
    return Column(children: List.generate(4, (_) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(children: [
        ShimmerItem(width: 100, height: 14),
        const Spacer(),
        ShimmerItem(width: 80, height: 14),
      ]),
    )));
  }

  Widget _buildInvoice(BuildContext context, Order order, WidgetRef ref) {
    return RefreshIndicator(
      onRefresh: () async { ref.invalidate(_orderProvider(orderId)); },
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        child: Column(children: [
          _buildPaperCard(order),
          const SizedBox(height: 20),
          _buildBottomActions(context, order),
          const SizedBox(height: 24),
        ]),
      ),
    );
  }

  Widget _buildPaperCard(Order order) {
    return Card(
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(20),
        child: Column(children: [
          _buildHeader(order),
          const SizedBox(height: 16),
          const _DottedDivider(),
          const SizedBox(height: 16),
          _buildInfoSection(order),
          const SizedBox(height: 16),
          const _DottedDivider(),
          const SizedBox(height: 16),
          _buildItemsTable(order),
          const SizedBox(height: 16),
          const _DottedDivider(),
          const SizedBox(height: 16),
          _buildTotalsSection(order),
        ]),
      ),
    );
  }

  Widget _buildHeader(Order order) {
    return Column(children: [
      Container(
        width: 56, height: 56,
        decoration: BoxDecoration(
          color: AppTheme.primaryLight,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Icon(Icons.storefront, color: AppTheme.primaryColor, size: 32),
      ),
      const SizedBox(height: 12),
      Text('ماركت الزعيم', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: AppTheme.primaryColor)),
      const SizedBox(height: 4),
      Text('فاتورة رقم #${order.orderNumber}', style: TextStyle(fontSize: 13, color: Colors.grey.shade600, fontWeight: FontWeight.w500)),
    ]);
  }

  Widget _buildInfoSection(Order order) {
    final statusColor = _statusBadgeColor(order.paymentStatus);
    return Column(children: [
      _InfoRow(label: 'التاريخ', value: _formatDate(order.createdAt)),
      const SizedBox(height: 8),
      _InfoRow(label: 'الحالة', valueWidget: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(
          color: statusColor.withValues(alpha: 0.12),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(_statusBadgeLabel(order.paymentStatus), style: TextStyle(
          color: statusColor, fontSize: 12, fontWeight: FontWeight.w600,
        )),
      )),
      const SizedBox(height: 8),
      _InfoRow(label: 'طريقة الدفع', value: Order.paymentArabic(order.paymentMethod)),
      const SizedBox(height: 8),
      _InfoRow(label: 'عنوان التوصيل', value: order.addressToShip),
    ]);
  }

  Widget _buildItemsTable(Order order) {
    return Column(children: [
      Container(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
        decoration: BoxDecoration(
          color: AppTheme.primaryLight,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Row(children: [
          Expanded(flex: 3, child: Text('المنتج', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: AppTheme.primaryDark))),
          Expanded(child: Text('السعر', textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: AppTheme.primaryDark))),
          Expanded(child: Text('الكمية', textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: AppTheme.primaryDark))),
          Expanded(child: Text('الإجمالي', textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: AppTheme.primaryDark))),
        ]),
      ),
      ...order.items.asMap().entries.map((entry) {
        final i = entry.key;
        final item = entry.value;
        final unitPrice = item.unitPrice ?? item.product.price;
        final totalPrice = unitPrice * item.quantity;
        final isLast = i == order.items.length - 1;
        return Container(
          padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
          decoration: BoxDecoration(
            border: isLast ? null : Border(bottom: BorderSide(color: Colors.grey.shade100)),
          ),
          child: Row(children: [
            Expanded(flex: 3, child: Text(item.product.name, style: const TextStyle(fontSize: 13))),
            Expanded(child: Text(unitPrice.toStringAsFixed(2), textAlign: TextAlign.center, style: const TextStyle(fontSize: 13))),
            Expanded(child: Text('${item.quantity}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 13))),
            Expanded(child: Text('${totalPrice.toStringAsFixed(2)} ج.م', textAlign: TextAlign.center, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppTheme.primaryColor))),
          ]),
        );
      }),
    ]);
  }

  Widget _buildTotalsSection(Order order) {
    return Column(children: [
      _TotalRow(label: 'المجموع الفرعي', value: '${order.subtotal.toStringAsFixed(2)} ج.م'),
      const SizedBox(height: 6),
      _TotalRow(label: 'رسوم التوصيل', value: '${order.deliveryFee.toStringAsFixed(2)} ج.م'),
      if (order.discountAmount > 0) ...[
        const SizedBox(height: 6),
        _TotalRow(label: 'الخصم', value: '-${order.discountAmount.toStringAsFixed(2)} ج.م', valueColor: AppTheme.successColor),
      ],
      const SizedBox(height: 6),
      _TotalRow(label: 'الضريبة', value: '0.00 ج.م'),
      const SizedBox(height: 12),
      Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: AppTheme.primaryLight,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(children: [
          Text('الإجمالي النهائي', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AppTheme.primaryDark)),
          const Spacer(),
          Text('${order.totalAmount.toStringAsFixed(2)} ج.م', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 17, color: AppTheme.primaryColor)),
        ]),
      ),
    ]);
  }

  Widget _buildBottomActions(BuildContext context, Order order) {
    return Column(children: [
      SizedBox(
        width: double.infinity,
        child: ElevatedButton.icon(
          onPressed: () => _shareInvoice(order),
          icon: const Icon(Icons.share, size: 20),
          label: const Text('طباعة / مشاركة الفاتورة'),
        ),
      ),
      const SizedBox(height: 10),
      SizedBox(
        width: double.infinity,
        child: OutlinedButton.icon(
          onPressed: () => _shareInvoice(order),
          icon: Icon(Icons.send, size: 20, color: const Color(0xFF25D366)),
          label: const Text('مشاركة عبر واتساب'),
          style: OutlinedButton.styleFrom(
            foregroundColor: const Color(0xFF25D366),
            side: const BorderSide(color: Color(0xFF25D366)),
          ),
        ),
      ),
      const SizedBox(height: 10),
      SizedBox(
        width: double.infinity,
        child: OutlinedButton.icon(
          onPressed: () => _downloadInvoice(order),
          icon: const Icon(Icons.download, size: 20),
          label: const Text('تحميل كملف نصي'),
        ),
      ),
    ]);
  }
}

class _DottedDivider extends StatelessWidget {
  const _DottedDivider();

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: const Size(double.infinity, 1),
      painter: _DottedLinePainter(),
    );
  }
}

class _DottedLinePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = Colors.grey.shade300
      ..strokeWidth = 1.5
      ..style = PaintingStyle.stroke;
    const dashWidth = 5.0;
    const dashSpace = 4.0;
    double startX = 0;
    while (startX < size.width) {
      canvas.drawLine(Offset(startX, 0), Offset((startX + dashWidth).clamp(0, size.width), 0), paint);
      startX += dashWidth + dashSpace;
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _InfoRow extends StatelessWidget {
  final String label;
  final String? value;
  final Widget? valueWidget;

  const _InfoRow({required this.label, this.value, this.valueWidget});

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('$label :', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
        const SizedBox(width: 8),
        Expanded(child: valueWidget ?? Text(value ?? '', textAlign: TextAlign.right, style: const TextStyle(fontSize: 13))),
      ],
    );
  }
}

class _TotalRow extends StatelessWidget {
  final String label;
  final String value;
  final Color? valueColor;

  const _TotalRow({required this.label, required this.value, this.valueColor});

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      Text(label, style: TextStyle(color: Colors.grey.shade600, fontSize: 14)),
      const Spacer(),
      Text(value, style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14, color: valueColor)),
    ]);
  }
}

class _ActionTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _ActionTile({required this.icon, required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(icon, color: AppTheme.primaryColor),
      title: Text(label, style: const TextStyle(fontSize: 15)),
      trailing: const Icon(Icons.chevron_left, color: Colors.grey),
      onTap: onTap,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    );
  }
}
