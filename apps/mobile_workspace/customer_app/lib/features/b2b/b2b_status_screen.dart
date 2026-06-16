import 'dart:async';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class B2BStatusScreen extends ConsumerStatefulWidget {
  const B2BStatusScreen({super.key});

  @override
  ConsumerState<B2BStatusScreen> createState() => _B2BStatusScreenState();
}

class _B2BStatusScreenState extends ConsumerState<B2BStatusScreen> {
  bool _loading = true;
  String? _error;
  B2BApplication? _application;
  Timer? _pollTimer;

  static const _months = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
  ];

  @override
  void initState() {
    super.initState();
    _load();
    _startPolling();
  }

  void _startPolling() {
    _pollTimer?.cancel();
    _pollTimer = Timer.periodic(const Duration(seconds: 30), (_) {
      if (mounted) _load();
    });
  }

  Future<void> _load() async {
    try {
      final app = await ref.read(b2bServiceProvider).getStatus();
      if (!mounted) return;
      setState(() { _application = app; _loading = false; _error = null; });
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'تعذر تحميل حالة الطلب';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      setState(() { _error = errorMessage; _loading = false; });
    }
  }

  String _formatDate(DateTime dt) {
    final local = dt.toLocal();
    return '${local.day} ${_months[local.month - 1]} ${local.year} - ${local.hour.toString().padLeft(2, '0')}:${local.minute.toString().padLeft(2, '0')}';
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'APPROVED': return AppTheme.successColor;
      case 'REJECTED': return AppTheme.errorColor;
      default: return AppTheme.warningColor;
    }
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'PENDING': return 'قيد المراجعة';
      case 'APPROVED': return 'تمت الموافقة';
      case 'REJECTED': return 'مرفوض';
      default: return status;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
        appBar: AppBar(title: const Text('حالة طلب B2B')),
        body: _loading
            ? const Center(child: CircularProgressIndicator())
            : _error != null
                ? ErrorState(message: _error!, onRetry: () { setState(() { _loading = true; _error = null; }); _load(); })
                : _application == null
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(32),
                          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                            const Icon(Icons.business, size: 64, color: Colors.grey),
                            const SizedBox(height: 16),
                            const Text('لم تقدم طلب B2B بعد', style: TextStyle(fontSize: 18)),
                            const SizedBox(height: 8),
                            const Text('قدم طلبك للحصول على أسعار الجملة', textAlign: TextAlign.center, style: TextStyle(color: Colors.grey)),
                            const SizedBox(height: 24),
                            ElevatedButton(onPressed: () => Navigator.pushNamed(context, '/b2b-apply'), child: const Text('تقديم طلب')),
                          ]),
                        ),
                      )
                    : SingleChildScrollView(
                        padding: const EdgeInsets.all(20),
                        child: Column(children: [
                          Container(padding: const EdgeInsets.all(24), decoration: BoxDecoration(
                            color: _statusColor(_application!.status).withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: _statusColor(_application!.status).withValues(alpha: 0.3)),
                          ), child: Column(children: [
                            Icon(
                              _application!.status == 'APPROVED' ? Icons.check_circle :
                              _application!.status == 'REJECTED' ? Icons.cancel : Icons.hourglass_empty,
                              size: 56, color: _statusColor(_application!.status)),
                            const SizedBox(height: 12),
                            Text(_statusLabel(_application!.status), style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: _statusColor(_application!.status))),
                          ])),
                          const SizedBox(height: 24),
                          _InfoRow(label: 'اسم الشركة', value: _application!.companyName ?? '-'),
                          _InfoRow(label: 'الرقم الضريبي', value: _application!.taxNumber ?? '-'),
                          _InfoRow(label: 'السجل التجاري', value: _application!.commercialRegister ?? '-'),
                          _InfoRow(label: 'نوع النشاط', value: _application!.businessType ?? '-'),
                          _InfoRow(label: 'تاريخ التقديم', value: _application!.submittedAt != null
                              ? _formatDate(_application!.submittedAt!) : '-'),
                          if (_application!.reviewedAt != null)
                            _InfoRow(label: 'تاريخ المراجعة', value: _formatDate(_application!.reviewedAt!)),
                          if (_application!.reviewNote != null) ...[
                            const SizedBox(height: 16),
                            const Text('ملاحظة المراجع:', style: TextStyle(fontWeight: FontWeight.bold)),
                            const SizedBox(height: 4),
                            Text(_application!.reviewNote!, style: TextStyle(color: Colors.grey.shade700)),
                          ],
                          if (_application!.status == 'REJECTED') ...[
                            const SizedBox(height: 24),
                            ElevatedButton(onPressed: () => Navigator.pushNamed(context, '/b2b-apply'), child: const Text('إعادة التقديم')),
                          ],
                        ]),
                      ),
    );
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }
}

class _InfoRow extends StatelessWidget {
  final String label;
  final String value;
  const _InfoRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(width: 100, child: Text(label, style: TextStyle(color: Colors.grey.shade600, fontWeight: FontWeight.w500))),
        Expanded(child: Text(value, style: const TextStyle(fontWeight: FontWeight.w500))),
      ]),
    );
  }
}
