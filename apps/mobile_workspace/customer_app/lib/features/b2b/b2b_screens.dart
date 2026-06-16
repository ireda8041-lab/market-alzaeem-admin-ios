import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class B2BApplicationScreen extends ConsumerStatefulWidget {
  const B2BApplicationScreen({super.key});

  @override
  ConsumerState<B2BApplicationScreen> createState() => _B2BApplicationScreenState();
}

class _B2BApplicationScreenState extends ConsumerState<B2BApplicationScreen> {
  final _companyCtrl = TextEditingController();
  final _taxCtrl = TextEditingController();
  final _crCtrl = TextEditingController();
  String? _selectedBusinessType;
  bool _loading = false;
  String? _error;
  String? _success;

  static const _businessTypes = [
    'مطعم',
    'سوبر ماركت',
    'موزع',
    'مخبز',
    'صيدلية',
    'ملابس',
    'غير ذلك',
  ];

  Future<void> _submit() async {
    if (_companyCtrl.text.trim().isEmpty) {
      setState(() => _error = 'اسم الشركة مطلوب');
      return;
    }
    setState(() { _loading = true; _error = null; _success = null; });
    try {
      await ref.read(b2bServiceProvider).apply(
        companyName: _companyCtrl.text.trim(),
        taxNumber: _taxCtrl.text.trim().isEmpty ? null : _taxCtrl.text.trim(),
        commercialRegister: _crCtrl.text.trim().isEmpty ? null : _crCtrl.text.trim(),
        businessType: _selectedBusinessType,
      );
      if (!mounted) return;
      setState(() => _success = 'تم تقديم الطلب بنجاح! سنراجعه ونتواصل معك قريباً.');
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'خطأ في التقديم';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      } else {
        errorMessage = 'خطأ في التقديم: ${e.toString()}';
      }
      setState(() => _error = errorMessage);
    }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
        appBar: AppBar(title: const Text('طلب حساب تجاري')),
        body: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: AppTheme.primaryLight, borderRadius: BorderRadius.circular(16)),
              child: Row(children: [
                const Icon(Icons.business, color: Color(0xFF059669), size: 32),
                const SizedBox(width: 12),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  const Text('حساب تجاري', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                  const SizedBox(height: 4),
                  Text('أسعار الجملة، تسهيلات ائتمانية، طلبات بالجملة', style: TextStyle(color: Colors.grey.shade700, fontSize: 13)),
                ])),
              ]),
            ),
            const SizedBox(height: 24),
            if (_success != null) Container(
              padding: const EdgeInsets.all(16), margin: const EdgeInsets.only(bottom: 12),
              decoration: BoxDecoration(color: const Color(0xFFD1FAE5), borderRadius: BorderRadius.circular(12)),
              child: Row(children: [const Icon(Icons.check_circle, color: Color(0xFF059669)), const SizedBox(width: 12), Expanded(child: Text(_success!, style: const TextStyle(color: Color(0xFF059669))))]),
            ),
            if (_error != null) Container(
              padding: const EdgeInsets.all(12), margin: const EdgeInsets.only(bottom: 12),
              decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(12)),
              child: Text(_error!, style: TextStyle(color: Colors.red.shade700)),
            ),
            TextField(controller: _companyCtrl, textDirection: TextDirection.rtl,
              decoration: const InputDecoration(labelText: 'اسم الشركة *', prefixIcon: Icon(Icons.business), border: OutlineInputBorder())),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              value: _selectedBusinessType,
              isExpanded: true,
              decoration: const InputDecoration(
                labelText: 'نوع النشاط',
                prefixIcon: Icon(Icons.category),
                border: OutlineInputBorder(),
              ),
              hint: const Text('اختر نوع النشاط'),
              items: _businessTypes.map((type) {
                return DropdownMenuItem(value: type, child: Text(type));
              }).toList(),
              onChanged: (value) => setState(() => _selectedBusinessType = value),
            ),
            const SizedBox(height: 16),
            TextField(controller: _taxCtrl, textDirection: TextDirection.rtl,
              decoration: const InputDecoration(labelText: 'الرقم الضريبي', prefixIcon: Icon(Icons.tag), border: OutlineInputBorder())),
            const SizedBox(height: 16),
            TextField(controller: _crCtrl, textDirection: TextDirection.rtl,
              decoration: const InputDecoration(labelText: 'السجل التجاري', prefixIcon: Icon(Icons.description), border: OutlineInputBorder())),
            const SizedBox(height: 32),
            SizedBox(width: double.infinity, child: ElevatedButton(
              onPressed: _loading ? null : _submit,
              style: ElevatedButton.styleFrom(padding: const EdgeInsets.all(16)),
              child: _loading ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Text('تقديم الطلب', style: TextStyle(fontSize: 16)),
            )),
          ]),
        ),
    );
  }

  @override
  void dispose() {
    _companyCtrl.dispose(); _taxCtrl.dispose(); _crCtrl.dispose();
    super.dispose();
  }
}
