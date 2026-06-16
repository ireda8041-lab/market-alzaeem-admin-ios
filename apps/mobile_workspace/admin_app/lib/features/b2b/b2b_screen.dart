import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';

final _allApplicationsProvider = FutureProvider.autoDispose.family<List<B2BApplication>, String?>((ref, status) async {
  return ref.watch(b2bServiceProvider).getAllApplications(status: status);
});

final _allB2bInvoicesProvider = FutureProvider.autoDispose<List<B2BInvoice>>((ref) async {
  return ref.watch(b2bServiceProvider).getCustomerInvoices();
});

class AdminB2BScreen extends ConsumerStatefulWidget {
  const AdminB2BScreen({super.key});

  @override
  ConsumerState<AdminB2BScreen> createState() => _AdminB2BScreenState();
}

class _AdminB2BScreenState extends ConsumerState<AdminB2BScreen> with SingleTickerProviderStateMixin {
  late TabController _tabCtrl;
  String? _appFilter;
  final _reviewNoteCtrl = TextEditingController();
  final _creditLimitCtrl = TextEditingController();
  final _searchCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    _reviewNoteCtrl.dispose();
    _creditLimitCtrl.dispose();
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _reviewApplication(B2BApplication app, String status) async {
    double? creditLimit;
    if (status == 'APPROVED') {
      creditLimit = double.tryParse(_creditLimitCtrl.text);
      if (creditLimit == null || creditLimit <= 0) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('يرجى إدخال حد ائتماني صحيح'), backgroundColor: Colors.red));
        return;
      }
    }
    await ref.read(b2bServiceProvider).reviewApplication(
      applicationId: app.id!,
      status: status,
      reviewNote: _reviewNoteCtrl.text.trim().isEmpty ? null : _reviewNoteCtrl.text.trim(),
      creditLimit: creditLimit,
    );
    ref.invalidate(_allApplicationsProvider(_appFilter));
    if (!mounted) return;
    Navigator.pop(context);
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text(status == 'APPROVED' ? 'تمت الموافقة على الطلب' : 'تم رفض الطلب'),
      backgroundColor: status == 'APPROVED' ? Colors.green : Colors.red,
    ));
  }

  void _showReviewDialog(B2BApplication app) {
    _reviewNoteCtrl.clear();
    _creditLimitCtrl.clear();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('مراجعة طلب ${app.companyName ?? ''}'),
        content: SingleChildScrollView(
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('الضريبة: ${app.taxNumber ?? '-'}', style: const TextStyle(fontSize: 13)),
            Text('السجل التجاري: ${app.commercialRegister ?? '-'}', style: const TextStyle(fontSize: 13)),
            if (app.businessType != null) Text('النشاط: ${app.businessType}', style: const TextStyle(fontSize: 13)),
            const SizedBox(height: 12),
            TextField(controller: _reviewNoteCtrl, textDirection: ui.TextDirection.rtl, maxLines: 3,
              decoration: const InputDecoration(labelText: 'ملاحظات المراجعة', border: OutlineInputBorder())),
            const SizedBox(height: 12),
            TextField(controller: _creditLimitCtrl, keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'الحد الائتماني (للموافقة)', prefixText: 'ج.م ', border: OutlineInputBorder())),
          ]),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton.icon(
            onPressed: () => _reviewApplication(app, 'REJECTED'),
            icon: const Icon(Icons.close, size: 18),
            label: const Text('رفض'),
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red, foregroundColor: Colors.white),
          ),
          ElevatedButton.icon(
            onPressed: () => _reviewApplication(app, 'APPROVED'),
            icon: const Icon(Icons.check, size: 18),
            label: const Text('موافقة'),
            style: ElevatedButton.styleFrom(backgroundColor: Colors.green, foregroundColor: Colors.white),
          ),
        ],
      ),
    );
  }

  void _showCreditDialog(int customerId) {
    _creditLimitCtrl.clear();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('تعديل الحد الائتماني'),
        content: TextField(controller: _creditLimitCtrl, keyboardType: TextInputType.number,
          decoration: const InputDecoration(labelText: 'الحد الائتماني الجديد', prefixText: 'ج.م ', border: OutlineInputBorder())),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(onPressed: () async {
            final limit = double.tryParse(_creditLimitCtrl.text);
            if (limit == null || limit <= 0) {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('يرجى إدخال قيمة صحيحة'), backgroundColor: Colors.red));
              return;
            }
            await ref.read(b2bServiceProvider).setCreditLimit(customerId: customerId, creditLimit: limit);
            ref.invalidate(_allApplicationsProvider(_appFilter));
            if (!mounted) return;
            Navigator.pop(ctx);
            ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم تحديث الحد الائتماني'), backgroundColor: Colors.green));
          }, child: const Text('حفظ')),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final formatter = NumberFormat('#,##0', 'en_US');

    return Scaffold(
      appBar: AppBar(title: const Text('إدارة B2B'), bottom: TabBar(
        controller: _tabCtrl,
        tabs: const [
          Tab(icon: Icon(Icons.pending_actions), text: 'الطلبات'),
          Tab(icon: Icon(Icons.business), text: 'العملاء'),
          Tab(icon: Icon(Icons.receipt), text: 'الفواتير'),
        ],
      )),
      body: TabBarView(controller: _tabCtrl, children: [
        _buildApplicationsTab(formatter),
        _buildCustomersTab(formatter),
        _buildInvoicesTab(formatter),
      ]),
    );
  }

  Widget _buildApplicationsTab(NumberFormat formatter) {
    return Column(children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
        child: Row(children: [
          FilterChip(label: const Text('الكل'), selected: _appFilter == null,
            onSelected: (_) => setState(() { _appFilter = null; ref.invalidate(_allApplicationsProvider(null)); })),
          const SizedBox(width: 8),
          FilterChip(label: const Text('قيد المراجعة'), selected: _appFilter == 'PENDING',
            onSelected: (_) => setState(() { _appFilter = 'PENDING'; ref.invalidate(_allApplicationsProvider('PENDING')); })),
          const SizedBox(width: 8),
          FilterChip(label: const Text('مقبول'), selected: _appFilter == 'APPROVED',
            onSelected: (_) => setState(() { _appFilter = 'APPROVED'; ref.invalidate(_allApplicationsProvider('APPROVED')); })),
          const SizedBox(width: 8),
          FilterChip(label: const Text('مرفوض'), selected: _appFilter == 'REJECTED',
            onSelected: (_) => setState(() { _appFilter = 'REJECTED'; ref.invalidate(_allApplicationsProvider('REJECTED')); })),
        ]),
      ),
      Expanded(child: ref.watch(_allApplicationsProvider(_appFilter)).when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorState(message: 'فشل تحميل الطلبات: $e', onRetry: () => ref.invalidate(_allApplicationsProvider(_appFilter))),
        data: (apps) {
          if (apps.isEmpty) return const EmptyState(title: 'لا توجد طلبات');
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(_allApplicationsProvider(_appFilter)),
            child: ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: apps.length,
              itemBuilder: (_, i) {
                final app = apps[i];
                final isPending = app.status == 'PENDING';
                return Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ExpansionTile(
                    leading: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: app.status == 'APPROVED' ? Colors.green.shade50 : app.status == 'REJECTED' ? Colors.red.shade50 : Colors.orange.shade50,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Icon(
                        app.status == 'APPROVED' ? Icons.check_circle : app.status == 'REJECTED' ? Icons.cancel : Icons.hourglass_empty,
                        color: app.status == 'APPROVED' ? Colors.green : app.status == 'REJECTED' ? Colors.red : Colors.orange,
                      ),
                    ),
                    title: Text(app.companyName ?? 'بدون اسم', style: const TextStyle(fontWeight: FontWeight.w600)),
                    subtitle: Text('${app.user?.name ?? ''} - ${app.user?.phone ?? ''}', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                    trailing: isPending ? ElevatedButton(
                      onPressed: () => _showReviewDialog(app),
                      child: const Text('مراجعة'),
                    ) : Text(app.status == 'APPROVED' ? 'مقبول' : 'مرفوض', style: TextStyle(color: app.status == 'APPROVED' ? Colors.green : Colors.red, fontWeight: FontWeight.w500)),
                    children: [
                      Padding(
                        padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          if (app.taxNumber != null) _DetailRow(label: 'الرقم الضريبي', value: app.taxNumber!),
                          if (app.commercialRegister != null) _DetailRow(label: 'السجل التجاري', value: app.commercialRegister!),
                          if (app.businessType != null) _DetailRow(label: 'نوع النشاط', value: app.businessType!),
                          if (app.submittedAt != null) _DetailRow(label: 'تاريخ التقديم', value: app.submittedAt!.toString().substring(0, 10)),
                          if (app.reviewNote != null) _DetailRow(label: 'ملاحظات', value: app.reviewNote!),
                        ]),
                      ),
                    ],
                  ),
                );
              },
            ),
          );
        },
      )),
    ]);
  }

  Widget _buildCustomersTab(NumberFormat formatter) {
    return ref.watch(_allApplicationsProvider('APPROVED')).when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => ErrorState(message: 'فشل تحميل العملاء: $e', onRetry: () => ref.invalidate(_allApplicationsProvider('APPROVED'))),
      data: (apps) {
        if (apps.isEmpty) return const EmptyState(title: 'لا يوجد عملاء B2B');
        return RefreshIndicator(
          onRefresh: () async => ref.invalidate(_allApplicationsProvider('APPROVED')),
          child: ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: apps.length,
            itemBuilder: (_, i) {
              final app = apps[i];
              return Card(
                margin: const EdgeInsets.only(bottom: 8),
                child: ListTile(
                  leading: CircleAvatar(
                    backgroundColor: AppTheme.primaryColor,
                    child: Text((app.companyName ?? '?')[0], style: const TextStyle(color: Colors.white)),
                  ),
                  title: Text(app.companyName ?? '', style: const TextStyle(fontWeight: FontWeight.w600)),
                  subtitle: Text('${app.user?.name ?? ''} - ${app.user?.phone ?? ''}', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                  trailing: IconButton(
                    icon: const Icon(Icons.credit_card),
                    tooltip: 'تعديل الحد الائتماني',
                    onPressed: () {
                      if (app.user != null) _showCreditDialog(app.user!.id);
                    },
                  ),
                ),
              );
            },
          ),
        );
      },
    );
  }

  Widget _buildInvoicesTab(NumberFormat formatter) {
    return ref.watch(_allB2bInvoicesProvider).when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => ErrorState(message: 'فشل تحميل الفواتير: $e', onRetry: () => ref.invalidate(_allB2bInvoicesProvider)),
      data: (invoices) {
        if (invoices.isEmpty) return const EmptyState(title: 'لا توجد فواتير B2B');
        return RefreshIndicator(
          onRefresh: () async => ref.invalidate(_allB2bInvoicesProvider),
          child: ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: invoices.length,
            itemBuilder: (_, i) {
              final inv = invoices[i];
              final overdue = inv.status == 'OVERDUE' || (inv.status == 'PENDING' && inv.dueDate.isBefore(DateTime.now()));
              return Card(
                margin: const EdgeInsets.only(bottom: 8),
                child: ListTile(
                  leading: Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: overdue ? Colors.red.shade50 : inv.status == 'PAID' ? Colors.green.shade50 : Colors.orange.shade50,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Icon(
                      inv.status == 'PAID' ? Icons.paid : overdue ? Icons.warning_amber : Icons.receipt,
                      color: inv.status == 'PAID' ? Colors.green : overdue ? Colors.red : Colors.orange,
                    ),
                  ),
                  title: Text('#${inv.invoiceNumber}', style: const TextStyle(fontWeight: FontWeight.w600)),
                  subtitle: Text('مستحق: ${inv.dueDate.toString().substring(0, 10)}', style: TextStyle(fontSize: 12, color: overdue ? Colors.red : Colors.grey.shade600)),
                  trailing: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
                    Text('${formatter.format(inv.remainingAmount)} ج.م', style: TextStyle(fontWeight: FontWeight.bold, color: inv.status == 'PAID' ? Colors.green : Colors.black87)),
                    Text('من ${formatter.format(inv.amount)} ج.م', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                  ]),
                ),
              );
            },
          ),
        );
      },
    );
  }
}

class _DetailRow extends StatelessWidget {
  final String label;
  final String value;
  const _DetailRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(children: [
        Text('$label: ', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
        Expanded(child: Text(value, style: const TextStyle(fontSize: 13))),
      ]),
    );
  }
}