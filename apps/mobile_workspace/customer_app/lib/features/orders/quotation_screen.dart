import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class QuotationScreen extends ConsumerStatefulWidget {
  const QuotationScreen({super.key});

  @override
  ConsumerState<QuotationScreen> createState() => _QuotationScreenState();
}

class _QuotationScreenState extends ConsumerState<QuotationScreen> {
  final _itemsController = TextEditingController();
  final _notesController = TextEditingController();
  bool _loading = false;
  String? _error;
  Map<String, dynamic>? _quotation;

  Future<void> _request() async {
    if (_itemsController.text.trim().isEmpty) {
      setState(() => _error = 'يرجى إدخال المنتجات المطلوبة');
      return;
    }
    setState(() { _loading = true; _error = null; _quotation = null; });
    try {
      final data = await ref.read(b2bServiceProvider).requestQuotation(
        items: _itemsController.text.trim(),
        notes: _notesController.text.trim().isEmpty ? null : _notesController.text.trim(),
      );
      if (!mounted) return;
      setState(() => _quotation = data);
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'خطأ في طلب عرض السعر';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      setState(() => _error = errorMessage);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(errorMessage), backgroundColor: Colors.red),
      );
    }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('طلب عرض سعر')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: AppTheme.primaryLight, borderRadius: BorderRadius.circular(16)),
            child: Row(children: [
              const Icon(Icons.description, color: AppTheme.primaryColor, size: 32),
              const SizedBox(width: 12),
              Expanded(child: Text('أدخل المنتجات التي تريدها وسنرسل لك عرض سعر', style: TextStyle(color: Colors.grey.shade700))),
            ]),
          ),
          const SizedBox(height: 24),
          if (_error != null) Container(padding: const EdgeInsets.all(12), margin: const EdgeInsets.only(bottom: 12), decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(12)),
            child: Text(_error!, style: TextStyle(color: Colors.red.shade700))),
          if (_quotation != null) Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: const Color(0xFFD1FAE5), borderRadius: BorderRadius.circular(12)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [const Icon(Icons.check_circle, color: AppTheme.successColor), const SizedBox(width: 8), const Text('تم إرسال طلب عرض السعر', style: TextStyle(fontWeight: FontWeight.bold, color: AppTheme.successColor))]),
              if (_quotation!['quotation'] != null) ...[
                const SizedBox(height: 12),
                Text('${_quotation!['quotation']['message'] ?? ''}', style: const TextStyle(fontSize: 13)),
              ],
            ]),
          ),
          const SizedBox(height: 16),
          const Text('المنتجات المطلوبة *', style: TextStyle(fontWeight: FontWeight.w600)),
          const SizedBox(height: 8),
          TextField(
            controller: _itemsController,
            maxLines: 6,
            decoration: const InputDecoration(
              hintText: 'اكتب أسماء المنتجات والكميات المطلوبة...\nمثال:\n- أرز بسمتي 5 كيلو × 10\n- زيت زيتون 1 لتر × 20\n- سكر 5 كيلو × 15',
              alignLabelWithHint: true,
            ),
          ),
          const SizedBox(height: 16),
          const Text('ملاحظات إضافية', style: TextStyle(fontWeight: FontWeight.w600)),
          const SizedBox(height: 8),
          TextField(
            controller: _notesController,
            maxLines: 3,
            decoration: const InputDecoration(hintText: 'أي تفاصيل إضافية عن طلبك...'),
          ),
          const SizedBox(height: 32),
          SizedBox(width: double.infinity, child: ElevatedButton(
            onPressed: _loading ? null : _request,
            style: ElevatedButton.styleFrom(padding: const EdgeInsets.all(16)),
            child: _loading ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Text('إرسال طلب عرض السعر', style: TextStyle(fontSize: 16)),
          )),
          const SizedBox(height: 16),
          Text('سيتم مراجعة طلبك وإرسال عرض السعر إليك قريباً.', textAlign: TextAlign.center, style: TextStyle(color: Colors.grey.shade500, fontSize: 12)),
        ]),
      ),
    );
  }

  @override
  void dispose() {
    _itemsController.dispose(); _notesController.dispose();
    super.dispose();
  }
}
