import 'dart:async';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:dio/dio.dart';
import 'package:image_picker/image_picker.dart';
// AppErrorHandler from core_package

class PaymentGatewayScreen extends ConsumerStatefulWidget {
  final double totalAmount;
  final String orderNumber;
  final int? orderId;

  const PaymentGatewayScreen({
    super.key,
    required this.totalAmount,
    required this.orderNumber,
    this.orderId,
  });

  @override
  ConsumerState<PaymentGatewayScreen> createState() => _PaymentGatewayScreenState();
}

class _PaymentGatewayScreenState extends ConsumerState<PaymentGatewayScreen> {
  String _selectedMethod = 'CASH_ON_DELIVERY';
  bool _processing = false;
  String? _error;
  bool _success = false;
  String? _successMessage;

  // Card fields
  final _cardNumberCtrl = TextEditingController();
  final _expiryCtrl = TextEditingController();
  final _cvvCtrl = TextEditingController();
  final _cardholderCtrl = TextEditingController();
  final _cardFormKey = GlobalKey<FormState>();

  // Wallet
  Wallet? _wallet;
  bool _loadingWallet = false;

  // Bank transfer
  Map<String, dynamic>? _bankDetails;
  bool _loadingBankDetails = false;
  File? _receiptImage;
  final _receiptNoteCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    if (_selectedMethod == 'WALLET') _loadWallet();
    if (_selectedMethod == 'BANK_TRANSFER') _loadBankDetails();
  }

  @override
  void dispose() {
    _cardNumberCtrl.dispose();
    _expiryCtrl.dispose();
    _cvvCtrl.dispose();
    _cardholderCtrl.dispose();
    _receiptNoteCtrl.dispose();
    super.dispose();
  }

  static const _paymentMethods = [
    ('CASH_ON_DELIVERY', 'الدفع عند الاستلام', Icons.money, 'ادفع نقداً عند استلام الطلب'),
    ('CARD', 'بطاقة ائتمان / خصم', Icons.credit_card, 'فيزا - ماستركارد - مييزا'),
    ('WALLET', 'المحفظة', Icons.account_balance_wallet, 'استخدم رصيد محفظتك'),
    ('BANK_TRANSFER', 'تحويل بنكي', Icons.account_balance, 'حوّل المبلغ لحساب المتجر'),
  ];

  Future<void> _loadWallet() async {
    setState(() => _loadingWallet = true);
    try {
      _wallet = await ref.read(walletServiceProvider).getWallet();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(AppErrorHandler.getMessageWithFallback(e, 'فشل تحميل رصيد المحفظة')), backgroundColor: Colors.red, behavior: SnackBarBehavior.floating),
        );
      }
    }
    if (mounted) setState(() => _loadingWallet = false);
  }

  Future<void> _loadBankDetails() async {
    setState(() => _loadingBankDetails = true);
    try {
      final client = ref.read(apiClientProvider);
      final res = await client.get('/api/settings');
      if (res.data['success'] == true) {
        final s = res.data['data']['settings'] as Map<String, dynamic>;
        setState(() => _bankDetails = {
          'bankName': s['bankName'] ?? 'بنك مصر',
          'accountName': s['accountName'] ?? 'ماركت الزعيم',
          'accountNumber': s['accountNumber'] ?? '1234-5678-9012-3456',
          'iban': s['iban'] ?? 'EG123456789012345678901',
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(AppErrorHandler.getMessageWithFallback(e, 'فشل تحميل بيانات الحساب البنكي')), backgroundColor: Colors.red, behavior: SnackBarBehavior.floating),
        );
      }
    }
    if (mounted) setState(() => _loadingBankDetails = false);
  }

  Future<void> _pickReceiptImage() async {
    final picker = ImagePicker();
    final picked = await picker.pickImage(source: ImageSource.gallery, imageQuality: 80);
    if (picked != null) {
      setState(() => _receiptImage = File(picked.path));
    }
  }

  Future<void> _processPayment() async {
    setState(() { _error = null; _processing = true; });

    try {
      final client = ref.read(apiClientProvider);

      switch (_selectedMethod) {
        case 'CARD':
          if (!_cardFormKey.currentState!.validate()) {
            setState(() { _processing = false; _error = 'يرجى تصحيح بيانات البطاقة'; });
            return;
          }
          final res = await client.post('/api/payments/create-intent', data: {
            'amount': widget.totalAmount,
            'orderNumber': widget.orderNumber,
            'orderId': widget.orderId,
          });
          if (res.data['success'] == true) {
            setState(() {
              _success = true;
              _successMessage = 'تم تأكيد الدفع بالبطاقة بنجاح';
            });
          }
          break;

        case 'BANK_TRANSFER':
          if (_receiptImage == null) {
            setState(() { _processing = false; _error = 'يرجى رفع صورة الإيصال البنكي'; });
            return;
          }
          final formData = FormData.fromMap({
            'orderNumber': widget.orderNumber,
            'orderId': widget.orderId,
            'amount': widget.totalAmount.toString(),
            'note': _receiptNoteCtrl.text.trim(),
            'receipt': await MultipartFile.fromFile(_receiptImage!.path, filename: 'receipt.jpg'),
          });
          final uploadRes = await client.dio.post('/api/payments/bank-transfer', data: formData);
          if (uploadRes.data['success'] == true) {
            setState(() {
              _success = true;
              _successMessage = 'تم إرسال إيصال التحويل البنكي. سيتم مراجعته من الإدارة';
            });
          } else {
            throw Exception(uploadRes.data['message'] ?? 'فشل رصد التحويل البنكي');
          }
          break;

        case 'WALLET':
          final res = await client.post('/api/payments/wallet', data: {
            'amount': widget.totalAmount,
            'orderNumber': widget.orderNumber,
            'orderId': widget.orderId,
          });
          if (res.data['success'] == true) {
            setState(() {
              _success = true;
              _successMessage = 'تم الدفع من المحفظة بنجاح';
            });
          }
          break;

        default:
          setState(() {
            _success = true;
            _successMessage = 'سيتم الدفع عند الاستلام';
          });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = AppErrorHandler.getMessageWithFallback(e, 'فشل عملية الدفع. حاول مرة أخرى'));
    }
    if (mounted) setState(() => _processing = false);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('بوابة الدفع'), centerTitle: true),
      body: _success ? _buildSuccess(theme) : _buildPaymentForm(theme),
    );
  }

  Widget _buildSuccess(ThemeData theme) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(color: Colors.green.shade50, shape: BoxShape.circle),
              child: const Icon(Icons.check_circle, size: 64, color: Colors.green),
            ),
            const SizedBox(height: 24),
            Text('تم الدفع بنجاح', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            Text(_successMessage ?? '', style: TextStyle(fontSize: 14, color: Colors.grey.shade600), textAlign: TextAlign.center),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: () => Navigator.of(context).pop(true),
                child: const Text('العودة للطلبات'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPaymentForm(ThemeData theme) {
    final isCard = _selectedMethod == 'CARD';
    final isWallet = _selectedMethod == 'WALLET';
    final isBank = _selectedMethod == 'BANK_TRANSFER';
    final walletEnough = _wallet != null && _wallet!.balance >= widget.totalAmount;

    return RefreshIndicator(
      onRefresh: () async {
        if (isWallet) await _loadWallet();
        if (isBank) await _loadBankDetails();
      },
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(children: [
                    Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.amber.shade50, borderRadius: BorderRadius.circular(8)),
                      child: const Icon(Icons.payment, color: Colors.amber, size: 20)),
                    const SizedBox(width: 12),
                    const Text('طريقة الدفع', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                  ]),
                  const SizedBox(height: 12),
                  ..._paymentMethods.map((m) => _buildMethodTile(m)),
                ]),
              ),
            ),

            if (isCard) _buildCardForm(theme),
            if (isWallet) _buildWalletSection(theme, walletEnough),
            if (isBank) _buildBankSection(theme),

            if (_error != null)
              Container(
                width: double.infinity,
                margin: const EdgeInsets.only(top: 12),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.red.shade200)),
                child: Row(children: [
                  const Icon(Icons.error_outline, color: Colors.red, size: 20),
                  const SizedBox(width: 8),
                  Expanded(child: Text(_error!, style: TextStyle(color: Colors.red.shade700, fontSize: 13))),
                ]),
              ),

            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              height: 52,
              child: ElevatedButton(
                onPressed: _processing ? null : _processPayment,
                style: ElevatedButton.styleFrom(backgroundColor: Colors.green.shade700, foregroundColor: Colors.white),
                child: _processing
                    ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white))
                    : Text('تأكيد الدفع - ${widget.totalAmount.toStringAsFixed(2)} ج.م', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
              ),
            ),
            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  Widget _buildMethodTile((String, String, IconData, String) m) {
    return RadioListTile<String>(
      contentPadding: EdgeInsets.zero,
      title: Text(m.$2, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
      subtitle: Text(m.$4, style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
      secondary: Icon(m.$3, color: Colors.green.shade600, size: 22),
      dense: true,
      value: m.$1,
      groupValue: _selectedMethod,
      onChanged: (v) => setState(() {
        _selectedMethod = v!;
        if (v == 'WALLET') _loadWallet();
        if (v == 'BANK_TRANSFER') _loadBankDetails();
      }),
      activeColor: Colors.green,
    );
  }

  Widget _buildCardForm(ThemeData theme) {
    return Card(
      margin: const EdgeInsets.only(top: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _cardFormKey,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.blue.shade50, borderRadius: BorderRadius.circular(8)),
                child: const Icon(Icons.credit_card, color: Colors.blue, size: 20)),
              const SizedBox(width: 12),
              const Text('بيانات البطاقة', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            ]),
            const SizedBox(height: 16),
            Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              Icon(Icons.payment, size: 28, color: Colors.blue.shade700),
              const SizedBox(width: 4),
              Text('VISA', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.blue.shade700)),
              const SizedBox(width: 12),
              Container(width: 1, height: 24, color: Colors.grey.shade300),
              const SizedBox(width: 12),
              Icon(Icons.circle, size: 20, color: Colors.red.shade700),
              const SizedBox(width: 4),
              Text('Mastercard', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Colors.red.shade700)),
            ]),
            const SizedBox(height: 20),
            TextFormField(
              controller: _cardholderCtrl,
              decoration: const InputDecoration(labelText: 'اسم حامل البطاقة', prefixIcon: Icon(Icons.person_outline)),
              textDirection: TextDirection.rtl,
              validator: (v) => (v == null || v.trim().isEmpty) ? 'اسم حامل البطاقة مطلوب' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _cardNumberCtrl,
              decoration: const InputDecoration(labelText: 'رقم البطاقة', prefixIcon: Icon(Icons.credit_card), hintText: '#### #### #### ####'),
              keyboardType: TextInputType.number,
              textDirection: TextDirection.ltr,
              textAlign: TextAlign.left,
              maxLength: 19,
              onChanged: (v) {
                final digits = v.replaceAll(RegExp(r'\D'), '');
                final buf = StringBuffer();
                for (int i = 0; i < digits.length; i++) {
                  if (i > 0 && i % 4 == 0) buf.write(' ');
                  buf.write(digits[i]);
                }
                if (buf.toString() != v) {
                  _cardNumberCtrl.value = TextEditingValue(
                    text: buf.toString(),
                    selection: TextSelection.collapsed(offset: buf.length),
                  );
                }
              },
              validator: (v) {
                if (v == null || v.trim().isEmpty) return 'رقم البطاقة مطلوب';
                final cleaned = v.replaceAll(' ', '');
                if (cleaned.length != 16) return 'رقم البطاقة غير صالح (يجب أن يكون 16 رقماً)';
                if (!RegExp(r'^\d{16}$').hasMatch(cleaned)) return 'أرقام فقط';
                return null;
              },
            ),
            Row(children: [
              Expanded(
                child: TextFormField(
                  controller: _expiryCtrl,
                  decoration: const InputDecoration(labelText: 'تاريخ الانتهاء', hintText: 'MM/YY', prefixIcon: Icon(Icons.calendar_today)),
                  keyboardType: TextInputType.number,
                  textDirection: TextDirection.ltr,
                  textAlign: TextAlign.left,
                  maxLength: 5,
                  onChanged: (v) {
                    final digits = v.replaceAll(RegExp(r'\D'), '');
                    if (digits.length >= 2) {
                      final formatted = '${digits.substring(0, 2)}/${digits.length > 2 ? digits.substring(2) : ''}';
                      if (formatted != v) {
                        _expiryCtrl.value = TextEditingValue(text: formatted, selection: TextSelection.collapsed(offset: formatted.length));
                      }
                    }
                  },
                  validator: (v) {
                    if (v == null || v.trim().isEmpty) return 'مطلوب';
                    final parts = v.split('/');
                    if (parts.length != 2) return 'صيغة MM/YY';
                    final month = int.tryParse(parts[0]);
                    final year = int.tryParse(parts[1]);
                    if (month == null || year == null || month < 1 || month > 12) return 'شهر غير صالح';
                    final now = DateTime.now();
                    final expYear = 2000 + year;
                    if (expYear < now.year || (expYear == now.year && month < now.month)) return 'البطاقة منتهية الصلاحية';
                    return null;
                  },
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextFormField(
                  controller: _cvvCtrl,
                  decoration: const InputDecoration(labelText: 'CVV', prefixIcon: Icon(Icons.lock_outline), hintText: '###'),
                  keyboardType: TextInputType.number,
                  textDirection: TextDirection.ltr,
                  textAlign: TextAlign.left,
                  maxLength: 4,
                  obscureText: true,
                  validator: (v) {
                    if (v == null || v.trim().isEmpty) return 'مطلوب';
                    if (v.length < 3) return 'غير صالح';
                    return null;
                  },
                ),
              ),
            ]),
          ]),
        ),
      ),
    );
  }

  Widget _buildWalletSection(ThemeData theme, bool walletEnough) {
    return Card(
      margin: const EdgeInsets.only(top: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.green.shade50, borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.account_balance_wallet, color: Colors.green, size: 20)),
            const SizedBox(width: 12),
            const Text('رصيد المحفظة', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ]),
          const SizedBox(height: 16),
          if (_loadingWallet)
            const Center(child: CircularProgressIndicator(strokeWidth: 2))
          else if (_wallet == null)
            Text('فشل تحميل الرصيد', style: TextStyle(color: Colors.grey.shade600))
          else ...[
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('الرصيد المتاح', style: TextStyle(color: Colors.grey.shade600)),
                Text('${_wallet!.balance.toStringAsFixed(2)} ج.م', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.green)),
              ],
            ),
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('المطلوب', style: TextStyle(color: Colors.grey.shade600)),
                Text('${widget.totalAmount.toStringAsFixed(2)} ج.م', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              ],
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: walletEnough ? Colors.green.shade50 : Colors.red.shade50,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(children: [
                Icon(walletEnough ? Icons.check_circle : Icons.error, size: 20, color: walletEnough ? Colors.green : Colors.red),
                const SizedBox(width: 8),
                Text(
                  walletEnough ? 'الرصيد كافٍ لإتمام الدفع' : 'الرصيد غير كافٍ. المتبقي: ${(widget.totalAmount - _wallet!.balance).toStringAsFixed(2)} ج.م',
                  style: TextStyle(fontSize: 13, color: walletEnough ? Colors.green.shade700 : Colors.red.shade700, fontWeight: FontWeight.w500),
                ),
              ]),
            ),
          ],
        ]),
      ),
    );
  }

  Widget _buildBankSection(ThemeData theme) {
    return Card(
      margin: const EdgeInsets.only(top: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.indigo.shade50, borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.account_balance, color: Colors.indigo, size: 20)),
            const SizedBox(width: 12),
            const Text('بيانات الحساب البنكي', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ]),
          const SizedBox(height: 16),
          if (_loadingBankDetails)
            const Center(child: CircularProgressIndicator(strokeWidth: 2))
          else if (_bankDetails == null)
            Text('فشل تحميل بيانات الحساب', style: TextStyle(color: Colors.grey.shade600))
          else ...[
            _bankDetailRow('البنك', _bankDetails!['bankName'] as String),
            _bankDetailRow('اسم الحساب', _bankDetails!['accountName'] as String),
            _bankDetailRow('رقم الحساب', _bankDetails!['accountNumber'] as String),
            _bankDetailRow('IBAN', _bankDetails!['iban'] as String),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: Colors.amber.shade50, borderRadius: BorderRadius.circular(8), border: Border.all(color: Colors.amber.shade200)),
              child: Row(children: [
                const Icon(Icons.info_outline, size: 18, color: Colors.amber),
                const SizedBox(width: 8),
                Expanded(child: Text('المبلغ المطلوب: ${widget.totalAmount.toStringAsFixed(2)} ج.م', style: TextStyle(fontSize: 13, color: Colors.amber.shade800, fontWeight: FontWeight.w500))),
              ]),
            ),
            const Divider(height: 24),
            const Text('رفع إيصال التحويل', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            InkWell(
              onTap: _pickReceiptImage,
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(vertical: 32),
                decoration: BoxDecoration(
                  border: Border.all(color: Colors.grey.shade300, style: BorderStyle.solid),
                  borderRadius: BorderRadius.circular(12),
                  color: Colors.grey.shade50,
                ),
                child: Column(children: [
                  Icon(_receiptImage != null ? Icons.check_circle : Icons.cloud_upload, size: 40, color: _receiptImage != null ? Colors.green : Colors.grey),
                  const SizedBox(height: 8),
                  Text(_receiptImage != null ? 'تم رفع الإيصال' : 'اضغط لرفع صورة الإيصال البنكي', style: TextStyle(color: _receiptImage != null ? Colors.green : Colors.grey.shade600)),
                  if (_receiptImage != null) ...[
                    const SizedBox(height: 4),
                    Text(_receiptImage!.path.split('\\').last, style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                  ],
                ]),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _receiptNoteCtrl,
              decoration: const InputDecoration(labelText: 'ملاحظات (اختياري)', hintText: 'تاريخ التحويل، اسم المحول...', border: OutlineInputBorder()),
              maxLines: 2,
              textDirection: TextDirection.rtl,
            ),
          ],
        ]),
      ),
    );
  }

  Widget _bankDetailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          SizedBox(width: 90, child: Text(label, style: TextStyle(fontSize: 13, color: Colors.grey.shade600))),
          Expanded(child: Text(value, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14))),
          GestureDetector(
            onTap: () => Clipboard.setData(ClipboardData(text: value)),
            child: Icon(Icons.copy, size: 16, color: Colors.grey.shade400),
          ),
        ],
      ),
    );
  }
}
