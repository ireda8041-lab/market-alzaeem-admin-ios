import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class ProductPriceEditScreen extends ConsumerStatefulWidget {
  final int productId;
  final String productName;
  final double currentPrice;
  final double? currentWholesalePrice;
  final double? currentCostPrice;

  const ProductPriceEditScreen({
    super.key,
    required this.productId,
    required this.productName,
    required this.currentPrice,
    this.currentWholesalePrice,
    this.currentCostPrice,
  });

  @override
  ConsumerState<ProductPriceEditScreen> createState() => _ProductPriceEditScreenState();
}

class _ProductPriceEditScreenState extends ConsumerState<ProductPriceEditScreen> {
  late final TextEditingController _priceCtrl;
  late final TextEditingController _wholesaleCtrl;
  late final TextEditingController _costCtrl;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _priceCtrl = TextEditingController(text: widget.currentPrice.toString());
    _wholesaleCtrl = TextEditingController(text: widget.currentWholesalePrice?.toString() ?? '');
    _costCtrl = TextEditingController(text: widget.currentCostPrice?.toString() ?? '');
  }

  Future<void> _save() async {
    final price = double.tryParse(_priceCtrl.text.trim());
    if (price == null || price <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('السعر غير صالح'), backgroundColor: Colors.red));
      return;
    }
    setState(() => _saving = true);
    try {
      final data = <String, dynamic>{
        'price': price,
      };
      if (_wholesaleCtrl.text.trim().isNotEmpty) {
        data['wholesalePrice'] = double.tryParse(_wholesaleCtrl.text.trim());
      }
      if (_costCtrl.text.trim().isNotEmpty) {
        data['costPrice'] = double.tryParse(_costCtrl.text.trim());
      }

      final client = ref.read(apiClientProvider);
      await client.patch('/api/admin/products/${widget.productId}', data: data);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم تحديث السعر'), backgroundColor: AppTheme.successColor));
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        setState(() => _saving = false);
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e'), backgroundColor: Colors.red));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        appBar: AppBar(title: const Text('تعديل الأسعار')),
        body: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(widget.productName, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 24),
            TextField(controller: _priceCtrl, keyboardType: TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(labelText: 'سعر البيع *', prefixIcon: Icon(Icons.attach_money), border: OutlineInputBorder())),
            const SizedBox(height: 12),
            TextField(controller: _wholesaleCtrl, keyboardType: TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(labelText: 'سعر الجملة', prefixIcon: Icon(Icons.local_offer), border: OutlineInputBorder())),
            const SizedBox(height: 12),
            TextField(controller: _costCtrl, keyboardType: TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(labelText: 'سعر التكلفة', prefixIcon: Icon(Icons.money_off), border: OutlineInputBorder())),
            const SizedBox(height: 24),
            SizedBox(width: double.infinity, child: ElevatedButton(onPressed: _saving ? null : _save,
              style: ElevatedButton.styleFrom(padding: const EdgeInsets.all(16)),
              child: _saving ? const CircularProgressIndicator(color: Colors.white) : const Text('حفظ', style: TextStyle(fontSize: 16)),
            )),
          ]),
        ),
      ),
    );
  }

  @override
  void dispose() {
    _priceCtrl.dispose(); _wholesaleCtrl.dispose(); _costCtrl.dispose();
    super.dispose();
  }
}
