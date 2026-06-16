import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class StockTransferScreen extends ConsumerStatefulWidget {
  const StockTransferScreen({super.key});

  @override
  ConsumerState<StockTransferScreen> createState() => _StockTransferScreenState();
}

class _StockTransferScreenState extends ConsumerState<StockTransferScreen> {
  final _productIdCtrl = TextEditingController();
  final _qtyCtrl = TextEditingController();
  int? _fromBranchId;
  int? _toBranchId;
  bool _loading = false;
  bool _loadingBranches = true;
  List<Map<String, dynamic>> _branches = [];

  @override
  void initState() {
    super.initState();
    _loadBranches();
  }

  Future<void> _loadBranches() async {
    try {
      final client = ref.read(apiClientProvider);
      final res = await client.get('/api/admin/branches');
      if (res.data['success'] == true && mounted) {
        setState(() {
          _branches = (res.data['data']['branches'] as List).cast<Map<String, dynamic>>();
          _loadingBranches = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loadingBranches = false);
    }
  }

  Future<void> _transfer() async {
    final productId = int.tryParse(_productIdCtrl.text.trim());
    final qty = int.tryParse(_qtyCtrl.text.trim());
    if (productId == null || qty == null || _fromBranchId == null || _toBranchId == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('جميع الحقول مطلوبة'), backgroundColor: Colors.red));
      return;
    }
    if (_fromBranchId == _toBranchId) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('لا يمكن النقل لنفس الفرع'), backgroundColor: Colors.red));
      return;
    }
    setState(() => _loading = true);
    try {
      final client = ref.read(apiClientProvider);
      await client.patch('/api/admin/inventory', data: {
        'action': 'transfer',
        'productId': productId,
        'fromBranchId': _fromBranchId,
        'toBranchId': _toBranchId,
        'quantity': qty,
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم النقل بنجاح'), backgroundColor: AppTheme.successColor));
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e'), backgroundColor: Colors.red));
    }
    setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        appBar: AppBar(title: const Text('نقل مخزون')),
        body: _loadingBranches ? const Center(child: CircularProgressIndicator()) : SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(children: [
            TextField(controller: _productIdCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'رقم المنتج *', prefixIcon: Icon(Icons.inventory), border: OutlineInputBorder())),
            const SizedBox(height: 12),
            TextField(controller: _qtyCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'الكمية *', prefixIcon: Icon(Icons.numbers), border: OutlineInputBorder())),
            const SizedBox(height: 12),
            DropdownButtonFormField<int>(
              value: _fromBranchId,
              decoration: const InputDecoration(labelText: 'من فرع *', prefixIcon: Icon(Icons.store), border: OutlineInputBorder()),
              items: _branches.map((b) => DropdownMenuItem(value: b['id'] as int, child: Text('${b['name']}'))).toList(),
              onChanged: (v) => setState(() => _fromBranchId = v),
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<int>(
              value: _toBranchId,
              decoration: const InputDecoration(labelText: 'إلى فرع *', prefixIcon: Icon(Icons.store_mall_directory), border: OutlineInputBorder()),
              items: _branches.where((b) => b['id'] != _fromBranchId).map((b) => DropdownMenuItem(value: b['id'] as int, child: Text('${b['name']}'))).toList(),
              onChanged: (v) => setState(() => _toBranchId = v),
            ),
            const SizedBox(height: 24),
            SizedBox(width: double.infinity, child: ElevatedButton(onPressed: _loading ? null : _transfer,
              style: ElevatedButton.styleFrom(padding: const EdgeInsets.all(16)),
              child: _loading ? const CircularProgressIndicator(color: Colors.white) : const Text('تنفيذ النقل', style: TextStyle(fontSize: 16)),
            )),
          ]),
        ),
      ),
    );
  }

  @override
  void dispose() {
    _productIdCtrl.dispose(); _qtyCtrl.dispose();
    super.dispose();
  }
}
