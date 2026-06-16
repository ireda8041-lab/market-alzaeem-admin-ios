import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

final vendorsProvider = FutureProvider.autoDispose<List<Supplier>>((ref) async {
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/suppliers', queryParameters: {'limit': '100'});
  if (response.data['success'] == true) {
    return (response.data['data']['suppliers'] as List)
        .map((e) => Supplier.fromJson(e))
        .toList();
  }
  return [];
});

final productsListProvider = FutureProvider.autoDispose<List<dynamic>>((ref) async {
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/products', queryParameters: {'limit': '20'});
  if (response.data['success'] == true) {
    return (response.data['data']['products'] as List);
  }
  return [];
});

class CreatePurchaseOrderScreen extends ConsumerStatefulWidget {
  const CreatePurchaseOrderScreen({super.key});

  @override
  ConsumerState<CreatePurchaseOrderScreen> createState() => _CreatePurchaseOrderScreenState();
}

class _CreatePurchaseOrderScreenState extends ConsumerState<CreatePurchaseOrderScreen> {
  Supplier? _selectedVendor;
  final _notesController = TextEditingController();
  final _expectedDateController = TextEditingController();
  final List<_POItemEntry> _items = [];
  bool _loading = false;

  @override
  void dispose() {
    _notesController.dispose();
    _expectedDateController.dispose();
    super.dispose();
  }

  Future<void> _addItem() async {
    final products = await ref.read(productsListProvider.future);
    if (!mounted) return;
    final selected = await showDialog<Map<String, dynamic>>(
      context: context,
      builder: (ctx) => _ProductSearchDialog(products: products),
    );
    if (selected != null) {
      setState(() {
        _items.add(_POItemEntry(
          productId: selected['id'] as int,
          productName: selected['name'] as String? ?? selected['productName'] as String? ?? 'منتج',
          quantity: 1,
          unitPrice: (selected['price'] as num?)?.toDouble() ?? 0,
        ));
      });
    }
  }

  Future<void> _submit() async {
    if (_selectedVendor == null) return;
    if (_items.isEmpty) return;
    final dateText = _expectedDateController.text.trim();
    if (dateText.isNotEmpty && !RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(dateText)) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('صيغة التاريخ يجب أن تكون YYYY-MM-DD')));
      return;
    }
    setState(() => _loading = true);
    try {
      final client = ref.read(apiClientProvider);
      await client.post('/api/purchase-orders', data: {
        'vendorId': _selectedVendor!.id,
        'notes': _notesController.text,
        'expectedDate': dateText,
        'items': _items.map((item) => {
          'productId': item.productId,
          'quantity': item.quantity,
          'unitPrice': item.unitPrice,
        }).toList(),
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم إنشاء أمر الشراء')));
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e')));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final vendorsAsync = ref.watch(vendorsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('أمر شراء جديد')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('المورد', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
            const SizedBox(height: 8),
            vendorsAsync.when(
              data: (vendors) {
                if (vendors.isEmpty) {
                  return const Padding(
                    padding: EdgeInsets.symmetric(vertical: 24),
                    child: Center(child: Text('لا يوجد موردون متاحون', style: TextStyle(color: Colors.grey))),
                  );
                }
                return DropdownButtonFormField<int>(
                  decoration: const InputDecoration(border: OutlineInputBorder(), hintText: 'اختر المورد...'),
                  value: _selectedVendor?.id,
                  items: vendors.map((v) => DropdownMenuItem(
                    value: v.id,
                    child: Text(v.companyName),
                  )).toList(),
                  onChanged: (id) {
                    setState(() => _selectedVendor = vendors.firstWhere((v) => v.id == id));
                  },
                );
              },
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => Text('خطأ: $e'),
            ),
            const SizedBox(height: 16),
            const Text('التفاصيل', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
            const SizedBox(height: 8),
            TextField(
              controller: _notesController,
              decoration: const InputDecoration(labelText: 'ملاحظات', border: OutlineInputBorder()),
              maxLines: 2,
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _expectedDateController,
              decoration: const InputDecoration(labelText: 'تاريخ التسليم المتوقع', border: OutlineInputBorder(), hintText: 'YYYY-MM-DD'),
            ),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('المنتجات', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                TextButton.icon(
                  onPressed: _addItem,
                  icon: const Icon(Icons.add, size: 18),
                  label: const Text('إضافة منتج'),
                ),
              ],
            ),
            const SizedBox(height: 8),
            if (_items.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 24),
                child: Center(child: Text('لم يتم إضافة منتجات بعد', style: TextStyle(color: Colors.grey))),
              )
            else
              ..._items.asMap().entries.map((entry) {
                final i = entry.key;
                final item = entry.value;
                return Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(child: Text(item.productName, style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 13))),
                            IconButton(
                              icon: const Icon(Icons.close, size: 18, color: Colors.red),
                              onPressed: () => setState(() => _items.removeAt(i)),
                              padding: EdgeInsets.zero,
                              constraints: const BoxConstraints(),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Expanded(
                              child: TextField(
                                decoration: const InputDecoration(labelText: 'الكمية', border: OutlineInputBorder(), labelStyle: TextStyle(fontSize: 12)),
                                keyboardType: TextInputType.number,
                                controller: TextEditingController(text: item.quantity.toString()),
                                onChanged: (v) => setState(() => item.quantity = int.tryParse(v) ?? 1),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: TextField(
                                decoration: const InputDecoration(labelText: 'السعر', border: OutlineInputBorder(), labelStyle: TextStyle(fontSize: 12)),
                                keyboardType: TextInputType.number,
                                controller: TextEditingController(text: item.unitPrice.toStringAsFixed(2)),
                                onChanged: (v) => setState(() => item.unitPrice = double.tryParse(v) ?? 0),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              }),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: (_selectedVendor == null || _items.isEmpty || _loading) ? null : _submit,
                icon: _loading
                    ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Icon(Icons.check_circle, color: Colors.white),
                label: const Text('إنشاء أمر الشراء', style: TextStyle(color: Colors.white)),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.teal,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _POItemEntry {
  final int productId;
  final String productName;
  int quantity;
  double unitPrice;

  _POItemEntry({
    required this.productId,
    required this.productName,
    this.quantity = 1,
    this.unitPrice = 0,
  });
}

class _ProductSearchDialog extends StatefulWidget {
  final List<dynamic> products;
  const _ProductSearchDialog({required this.products});

  @override
  State<_ProductSearchDialog> createState() => _ProductSearchDialogState();
}

class _ProductSearchDialogState extends State<_ProductSearchDialog> {
  String _searchQuery = '';

  List<dynamic> get _filtered {
    if (_searchQuery.isEmpty) return widget.products;
    final q = _searchQuery.toLowerCase();
    return widget.products.where((p) {
      final name = (p['name'] as String? ?? p['productName'] as String? ?? '').toLowerCase();
      return name.contains(q);
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('اختر منتج'),
      content: SizedBox(
        width: double.maxFinite,
        height: 400,
        child: Column(
          children: [
            TextField(
              decoration: const InputDecoration(
                hintText: 'بحث...',
                border: OutlineInputBorder(),
                prefixIcon: Icon(Icons.search),
              ),
              onChanged: (v) => setState(() => _searchQuery = v),
            ),
            const SizedBox(height: 8),
            Expanded(
              child: ListView(
                children: _filtered.map((p) {
                  final name = p['name'] as String? ?? p['productName'] as String? ?? '';
                  final price = (p['price'] as num?)?.toDouble() ?? 0;
                  return ListTile(
                    title: Text(name, style: const TextStyle(fontSize: 13)),
                    subtitle: Text('$price ج.م', style: const TextStyle(fontSize: 11)),
                    onTap: () => Navigator.pop(context, p),
                  );
                }).toList(),
              ),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('إلغاء')),
      ],
    );
  }
}
