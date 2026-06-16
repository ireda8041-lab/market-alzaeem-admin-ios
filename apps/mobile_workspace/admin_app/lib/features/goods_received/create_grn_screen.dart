import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

final sentPurchaseOrdersProvider = FutureProvider.autoDispose<List<PurchaseOrder>>((ref) async {
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/purchase-orders', queryParameters: {'status': 'SENT', 'limit': '50'});
  if (response.data['success'] == true) {
    return (response.data['data']['purchaseOrders'] as List)
        .map((e) => PurchaseOrder.fromJson(e))
        .toList();
  }
  return [];
});

class CreateGRNScreen extends ConsumerStatefulWidget {
  final int? initialPoId;
  const CreateGRNScreen({super.key, this.initialPoId});

  @override
  ConsumerState<CreateGRNScreen> createState() => _CreateGRNScreenState();
}

class _CreateGRNScreenState extends ConsumerState<CreateGRNScreen> {
  PurchaseOrder? _selectedPo;
  final List<_ItemQuantity> _itemQuantities = [];
  final _notesController = TextEditingController();
  bool _loading = false;

  @override
  void initState() {
    super.initState();
  }

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  void _onPoSelected(PurchaseOrder po) {
    setState(() {
      _selectedPo = po;
      _itemQuantities.clear();
      for (final item in po.items) {
        _itemQuantities.add(_ItemQuantity(
          productId: item.productId,
          purchaseOrderItemId: item.id,
          productName: item.productName,
          maxQuantity: item.quantity - item.receivedQuantity,
          quantityReceived: item.quantity - item.receivedQuantity,
          condition: 'GOOD',
        ));
      }
    });
  }

  Future<void> _submit() async {
    if (_selectedPo == null) return;
    setState(() => _loading = true);
    try {
      final client = ref.read(apiClientProvider);
      final data = <String, dynamic>{
        'purchaseOrderId': _selectedPo!.id,
        'notes': _notesController.text,
        'items': _itemQuantities.map((iq) => {
          'productId': iq.productId,
          'purchaseOrderItemId': iq.purchaseOrderItemId,
          'quantityReceived': iq.quantityReceived,
          'condition': iq.condition,
        }).toList(),
      };
      if (_selectedPo!.branchId != null) {
        data['branchId'] = _selectedPo!.branchId;
      }
      await client.post('/api/goods-received-notes', data: data);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم تأكيد الاستلام')));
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
    final posAsync = ref.watch(sentPurchaseOrdersProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('إذن استلام جديد')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (widget.initialPoId == null) ...[
              const Text('اختيار أمر الشراء', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
              const SizedBox(height: 8),
              posAsync.when(
                data: (pos) {
                  if (pos.isEmpty) {
                    return const Padding(
                      padding: EdgeInsets.symmetric(vertical: 24),
                      child: Center(child: Text('لا توجد أوامر شراء بحالة مرسل', style: TextStyle(color: Colors.grey))),
                    );
                  }
                  return DropdownButtonFormField<int>(
                    decoration: const InputDecoration(border: OutlineInputBorder(), hintText: 'اختر أمر شراء...'),
                    value: _selectedPo?.id,
                    items: pos.map((po) => DropdownMenuItem(
                      value: po.id,
                      child: Text('${po.orderNumber} - ${po.vendorName ?? ''}'),
                    )).toList(),
                    onChanged: (id) {
                      final po = pos.firstWhere((p) => p.id == id);
                      _onPoSelected(po);
                    },
                  );
                },
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (e, _) => Text('خطأ: $e'),
              ),
            ],
            if (_selectedPo != null) ...[
              const SizedBox(height: 16),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(_selectedPo!.orderNumber, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                      const SizedBox(height: 4),
                      Text('المورد: ${_selectedPo!.vendorName ?? '-'}', style: const TextStyle(fontSize: 13, color: Colors.grey)),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              const Text('المنتجات المستلمة', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
              const SizedBox(height: 8),
              ..._itemQuantities.asMap().entries.map((entry) {
                final i = entry.key;
                final iq = entry.value;
                return Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(iq.productName ?? 'منتج', style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 13)),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Expanded(
                              child: TextField(
                                decoration: InputDecoration(
                                  labelText: 'الكمية المستلمة',
                                  border: const OutlineInputBorder(),
                                  labelStyle: const TextStyle(fontSize: 12),
                                ),
                                keyboardType: TextInputType.number,
                                controller: TextEditingController(text: iq.quantityReceived.toString()),
                                onChanged: (v) {
                                  final qty = int.tryParse(v) ?? 0;
                                  setState(() => _itemQuantities[i].quantityReceived = qty.clamp(0, iq.maxQuantity));
                                },
                              ),
                            ),
                            const SizedBox(width: 12),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 4),
                              child: Text('الحد الأقصى: ${iq.maxQuantity}', style: const TextStyle(fontSize: 11, color: Colors.grey)),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        DropdownButtonFormField<String>(
                          decoration: const InputDecoration(
                            labelText: 'الحالة',
                            border: OutlineInputBorder(),
                            labelStyle: TextStyle(fontSize: 12),
                            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          ),
                          value: iq.condition,
                          items: const [
                            DropdownMenuItem(value: 'GOOD', child: Text('سليم', style: TextStyle(fontSize: 13))),
                            DropdownMenuItem(value: 'DAMAGED', child: Text('تالف', style: TextStyle(fontSize: 13))),
                            DropdownMenuItem(value: 'EXPIRED', child: Text('منتهي', style: TextStyle(fontSize: 13))),
                            DropdownMenuItem(value: 'PARTIAL', child: Text('جزئي', style: TextStyle(fontSize: 13))),
                          ],
                          onChanged: (v) {
                            if (v != null) setState(() => _itemQuantities[i].condition = v);
                          },
                        ),
                      ],
                    ),
                  ),
                );
              }),
              const SizedBox(height: 16),
              TextField(
                controller: _notesController,
                decoration: const InputDecoration(
                  labelText: 'ملاحظات',
                  border: OutlineInputBorder(),
                ),
                maxLines: 3,
              ),
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: _loading ? null : _submit,
                  icon: _loading
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : const Icon(Icons.check_circle, color: Colors.white),
                  label: const Text('تأكيد الاستلام', style: TextStyle(color: Colors.white)),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.teal,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _ItemQuantity {
  final int productId;
  final int purchaseOrderItemId;
  final String? productName;
  final int maxQuantity;
  int quantityReceived;
  String condition;

  _ItemQuantity({
    required this.productId,
    required this.purchaseOrderItemId,
    this.productName,
    required this.maxQuantity,
    this.quantityReceived = 0,
    this.condition = 'GOOD',
  });
}
