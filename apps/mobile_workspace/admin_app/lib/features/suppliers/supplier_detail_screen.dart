import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

final supplierDetailProvider = FutureProvider.autoDispose.family<Supplier, int>((ref, id) async {
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/suppliers/$id');
  if (response.data['success'] == true) {
    return Supplier.fromJson(response.data['data']);
  }
  throw Exception('Failed to load supplier');
});



class SupplierDetailScreen extends ConsumerWidget {
  final int supplierId;
  const SupplierDetailScreen({super.key, required this.supplierId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detailAsync = ref.watch(supplierDetailProvider(supplierId));

    return Scaffold(
      appBar: AppBar(
        title: const Text('تفاصيل المورد'),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit),
            onPressed: () => detailAsync.whenData((s) => _showEditDialog(context, ref, s)),
          ),
        ],
      ),
      body: detailAsync.when(
        data: (supplier) => SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: supplier.isActive ? Colors.green.withOpacity(0.1) : Colors.grey.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: supplier.isActive ? Colors.green.withOpacity(0.3) : Colors.grey.withOpacity(0.3)),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.business, size: 40, color: Colors.teal),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(supplier.companyName, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                          if (supplier.contactName != null) Text(supplier.contactName!, style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: supplier.isActive ? Colors.green : Colors.grey,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(supplier.isActive ? 'نشط' : 'غير نشط', style: const TextStyle(color: Colors.white, fontSize: 11)),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              _SectionCard(
                title: 'معلومات الاتصال',
                children: [
                  _InfoRow(label: 'جهة الاتصال', value: supplier.contactName ?? '-'),
                  _InfoRow(label: 'الهاتف', value: supplier.phone ?? '-'),
                  _InfoRow(label: 'البريد الإلكتروني', value: supplier.email ?? '-'),
                  _InfoRow(label: 'العنوان', value: supplier.address ?? '-'),
                ],
              ),
              const SizedBox(height: 12),

              _SectionCard(
                title: 'المعلومات التجارية',
                children: [
                  _InfoRow(label: 'الرقم الضريبي', value: supplier.taxId ?? '-'),
                  _InfoRow(label: 'شروط الدفع', value: supplier.paymentTerms ?? '-'),
                  _InfoRow(label: 'نسبة العمولة', value: '${supplier.commissionPct.toStringAsFixed(1)}%'),
                  if (supplier.notes != null) _InfoRow(label: 'ملاحظات', value: supplier.notes!),
                ],
              ),
              const SizedBox(height: 12),

              if (supplier.counts != null)
                _SectionCard(
                  title: 'الإحصائيات',
                  children: [
                    _InfoRow(label: 'عدد المنتجات', value: '${supplier.counts!['products'] ?? 0}'),
                    _InfoRow(label: 'عدد أوامر الشراء', value: '${supplier.counts!['purchaseOrders'] ?? 0}'),
                  ],
                ),
            ],
          ),
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('خطأ: $e')),
      ),
    );
  }

  void _showEditDialog(BuildContext context, WidgetRef ref, Supplier supplier) {
    final nameController = TextEditingController(text: supplier.companyName);
    final contactController = TextEditingController(text: supplier.contactName ?? '');
    final phoneController = TextEditingController(text: supplier.phone ?? '');
    final emailController = TextEditingController(text: supplier.email ?? '');
    final addressController = TextEditingController(text: supplier.address ?? '');
    final taxIdController = TextEditingController(text: supplier.taxId ?? '');
    final paymentTermsController = TextEditingController(text: supplier.paymentTerms ?? '');
    final notesController = TextEditingController(text: supplier.notes ?? '');
    final commissionCtl = TextEditingController(text: supplier.commissionPct.toString());
    bool isActive = supplier.isActive;

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('تعديل المورد'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: nameController, decoration: const InputDecoration(labelText: 'اسم الشركة'), textDirection: TextDirection.rtl),
              TextField(controller: contactController, decoration: const InputDecoration(labelText: 'جهة الاتصال'), textDirection: TextDirection.rtl),
              TextField(controller: phoneController, decoration: const InputDecoration(labelText: 'الهاتف')),
              TextField(controller: emailController, decoration: const InputDecoration(labelText: 'البريد الإلكتروني')),
              TextField(controller: addressController, decoration: const InputDecoration(labelText: 'العنوان'), maxLines: 2, textDirection: TextDirection.rtl),
              TextField(controller: taxIdController, decoration: const InputDecoration(labelText: 'الرقم الضريبي')),
              TextField(controller: paymentTermsController, decoration: const InputDecoration(labelText: 'شروط الدفع'), textDirection: TextDirection.rtl),
              TextField(controller: commissionCtl, decoration: const InputDecoration(labelText: 'نسبة العمولة'), keyboardType: TextInputType.number),
              TextField(controller: notesController, decoration: const InputDecoration(labelText: 'ملاحظات'), maxLines: 2, textDirection: TextDirection.rtl),
              SwitchListTile(
                title: const Text('نشط'),
                value: isActive,
                onChanged: (v) => isActive = v,
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(
            onPressed: () async {
              Navigator.pop(ctx);
              try {
                final client = ref.read(apiClientProvider);
                await client.patch('/api/suppliers/${supplier.id}', data: {
                  'companyName': nameController.text,
                  'contactName': contactController.text,
                  'phone': phoneController.text,
                  'email': emailController.text,
                  'address': addressController.text,
                  'taxId': taxIdController.text,
                  'paymentTerms': paymentTermsController.text,
                  'commissionPct': double.tryParse(commissionCtl.text) ?? 0,
                  'notes': notesController.text,
                  'isActive': isActive,
                });
                ref.invalidate(supplierDetailProvider(supplierId));
                if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم التحديث')));
              } catch (e) {
                if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e')));
              }
            },
            child: const Text('حفظ'),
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
