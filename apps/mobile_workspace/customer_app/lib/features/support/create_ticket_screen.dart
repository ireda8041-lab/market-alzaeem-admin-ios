import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:image_picker/image_picker.dart';
import 'package:dio/dio.dart';

class CreateTicketScreen extends ConsumerStatefulWidget {
  const CreateTicketScreen({super.key});

  @override
  ConsumerState<CreateTicketScreen> createState() => _CreateTicketScreenState();
}

class _CreateTicketScreenState extends ConsumerState<CreateTicketScreen> {
  final _formKey = GlobalKey<FormState>();
  final _subjectController = TextEditingController();
  final _messageController = TextEditingController();
  final _imagePicker = ImagePicker();

  String? _selectedCategory;
  String? _selectedOrderId;
  bool _isSubmitting = false;
  final List<File> _selectedImages = [];
  List<Map<String, dynamic>>? _recentOrders;
  bool _loadingOrders = false;

  static const _categories = [
    'مشكلة في الطلب',
    'استفسار عن منتج',
    'مشكلة في الدفع',
    'اقتراح',
    'شكوى',
    'استرجاع/استبدال',
    'أخرى',
  ];

  @override
  void initState() {
    super.initState();
    _loadRecentOrders();
  }

  @override
  void dispose() {
    _subjectController.dispose();
    _messageController.dispose();
    super.dispose();
  }

  Future<void> _loadRecentOrders() async {
    setState(() => _loadingOrders = true);
    try {
      final client = ref.read(apiClientProvider);
      final res = await client.get('/api/orders', queryParameters: {'page': 1, 'limit': 10});
      if (res.data['success'] == true) {
        final data = res.data['data'] as Map<String, dynamic>?;
        final orders = (data?['orders'] as List?)?.map((e) => e as Map<String, dynamic>).toList() ?? [];
        if (mounted) setState(() => _recentOrders = orders);
      }
    } catch (_) {}
    if (mounted) setState(() => _loadingOrders = false);
  }

  Future<void> _pickImage() async {
    if (_selectedImages.length >= 3) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('يمكنك إرفاق 3 صور كحد أقصى'), behavior: SnackBarBehavior.floating),
        );
      }
      return;
    }
    try {
      final file = await _imagePicker.pickImage(source: ImageSource.gallery, imageQuality: 80, maxWidth: 1024);
      if (file != null) setState(() => _selectedImages.add(File(file.path)));
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('فشل اختيار الصورة'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedCategory == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('يرجى اختيار التصنيف'), behavior: SnackBarBehavior.floating),
      );
      return;
    }
    setState(() => _isSubmitting = true);
    try {
      final client = ref.read(apiClientProvider);
      if (_selectedImages.isEmpty) {
        final res = await client.post('/api/support/tickets', data: {
          'subject': _subjectController.text.trim(),
          if (_selectedOrderId != null) 'orderId': _selectedOrderId,
          'category': _selectedCategory,
          'message': _messageController.text.trim(),
        });
        if (res.data['success'] != true) {
          throw Exception(res.data['message'] ?? 'فشل إرسال التذكرة');
        }
      } else {
        final formData = FormData.fromMap({
          'subject': _subjectController.text.trim(),
          if (_selectedOrderId != null) 'orderId': _selectedOrderId,
          'category': _selectedCategory,
          'message': _messageController.text.trim(),
          'attachments': _selectedImages.map((f) => MultipartFile.fromFileSync(f.path, filename: f.path.split('\\').last)).toList(),
        });
        final res = await client.dio.post('/api/support/tickets', data: formData);
        if (res.data['success'] != true) {
          throw Exception(res.data['message'] ?? 'فشل إرسال التذكرة');
        }
      }
      if (!mounted) return;
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (_) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          content: Column(mainAxisSize: MainAxisSize.min, children: [
            Icon(Icons.check_circle, size: 64, color: AppTheme.successColor),
            const SizedBox(height: 16),
            const Text('تم إرسال تذكرتك بنجاح', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold), textAlign: TextAlign.center),
            const SizedBox(height: 8),
            Text('سيتم الرد عليك في أقرب وقت', style: TextStyle(color: Colors.grey.shade600)),
          ]),
          actions: [
            TextButton(
              onPressed: () { Navigator.of(context).pop(); Navigator.of(context).pop(); },
              child: const Text('تم'),
            ),
          ],
        ),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(e.toString().replaceFirst('Exception: ', '')),
            backgroundColor: AppTheme.errorColor,
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    }
    if (mounted) setState(() => _isSubmitting = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('إنشاء تذكرة دعم')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            TextFormField(
              controller: _subjectController,
              decoration: const InputDecoration(labelText: 'الموضوع *', prefixIcon: Icon(Icons.title, size: 20)),
              validator: (v) => (v == null || v.trim().isEmpty) ? 'يرجى إدخال الموضوع' : null,
              textInputAction: TextInputAction.next,
            ),
            const SizedBox(height: 14),
            _loadingOrders
                ? const LinearProgressIndicator()
                : DropdownButtonFormField<String>(
                    value: _selectedOrderId,
                    decoration: const InputDecoration(labelText: 'رقم الطلب (اختياري)', prefixIcon: Icon(Icons.receipt_long, size: 20)),
                    items: [
                      const DropdownMenuItem(value: null, child: Text('بدون طلب')),
                      if (_recentOrders != null)
                        ..._recentOrders!.map((o) => DropdownMenuItem(
                          value: o['id'].toString(),
                          child: Text('طلب #${o['orderNumber'] ?? o['id']}'),
                        )),
                    ],
                    onChanged: (v) => setState(() => _selectedOrderId = v),
                  ),
            const SizedBox(height: 14),
            DropdownButtonFormField<String>(
              value: _selectedCategory,
              decoration: const InputDecoration(labelText: 'التصنيف *', prefixIcon: Icon(Icons.category, size: 20)),
              items: _categories.map((cat) => DropdownMenuItem(value: cat, child: Text(cat))).toList(),
              onChanged: (v) => setState(() => _selectedCategory = v),
              validator: (v) => v == null ? 'يرجى اختيار التصنيف' : null,
            ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _messageController,
              maxLines: 5,
              maxLength: 1000,
              decoration: const InputDecoration(
                labelText: 'الرسالة *', alignLabelWithHint: true,
                prefixIcon: Padding(padding: EdgeInsets.only(bottom: 80), child: Icon(Icons.message_outlined, size: 20)),
              ),
              validator: (v) {
                if (v == null || v.trim().isEmpty) return 'يرجى إدخال الرسالة';
                if (v.trim().length < 10) return 'يجب أن تكون الرسالة 10 أحرف على الأقل';
                return null;
              },
              textInputAction: TextInputAction.newline,
            ),
            const SizedBox(height: 14),
            Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                const Text('إرفاق صور', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
                const SizedBox(width: 4),
                Text('(اختياري - 3 صور كحد أقصى)', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
              ]),
              const SizedBox(height: 8),
              Row(children: [
                ...List.generate(_selectedImages.length, (i) => Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Container(
                      width: 72, height: 72, margin: const EdgeInsets.only(left: 8),
                      decoration: BoxDecoration(borderRadius: BorderRadius.circular(10), border: Border.all(color: Colors.grey.shade200)),
                      child: ClipRRect(borderRadius: BorderRadius.circular(9), child: Image.file(_selectedImages[i], fit: BoxFit.cover)),
                    ),
                    Positioned(
                      top: -6, left: 2,
                      child: GestureDetector(
                        onTap: () => setState(() => _selectedImages.removeAt(i)),
                        child: Container(
                          padding: const EdgeInsets.all(2),
                          decoration: const BoxDecoration(color: Colors.red, shape: BoxShape.circle),
                          child: const Icon(Icons.close, size: 14, color: Colors.white),
                        ),
                      ),
                    ),
                  ],
                )),
                if (_selectedImages.length < 3)
                  GestureDetector(
                    onTap: _pickImage,
                    child: Container(
                      width: 72, height: 72,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: Colors.grey.shade300),
                        color: Colors.grey.shade50,
                      ),
                      child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                        Icon(Icons.add_photo_alternate_outlined, size: 24, color: Colors.grey.shade400),
                        const SizedBox(height: 2),
                        Text('إضافة', style: TextStyle(fontSize: 10, color: Colors.grey.shade400)),
                      ]),
                    ),
                  ),
              ]),
            ]),
            const SizedBox(height: 24),
            SizedBox(
              height: 52,
              child: ElevatedButton(
                onPressed: _isSubmitting ? null : _submit,
                child: _isSubmitting
                    ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Text('إرسال التذكرة', style: TextStyle(fontSize: 16)),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}
