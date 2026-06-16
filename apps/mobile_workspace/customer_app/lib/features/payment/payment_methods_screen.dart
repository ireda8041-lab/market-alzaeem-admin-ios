import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import '../../services/payment_method_service.dart';
import '../../services/payment_providers.dart';

class PaymentMethodsScreen extends ConsumerStatefulWidget {
  const PaymentMethodsScreen({super.key});

  @override
  ConsumerState<PaymentMethodsScreen> createState() => _PaymentMethodsScreenState();
}

class _PaymentMethodsScreenState extends ConsumerState<PaymentMethodsScreen> {
  @override
  Widget build(BuildContext context) {
    final methodsAsync = ref.watch(paymentMethodsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('طرق الدفع')),
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(paymentMethodsProvider),
        child: methodsAsync.when(
          loading: () => ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: 4,
            itemBuilder: (_, __) => const Card(
              margin: EdgeInsets.only(bottom: 12),
              child: ShimmerListTile(),
            ),
          ),
          error: (e, _) => ErrorState(
            message: 'فشل تحميل طرق الدفع',
            onRetry: () => ref.invalidate(paymentMethodsProvider),
          ),
          data: (methods) => methods.isEmpty
              ? ListView(physics: const AlwaysScrollableScrollPhysics(), children: [
                  SizedBox(height: MediaQuery.of(context).size.height * 0.25),
                  EmptyState(
                    icon: Icons.credit_card_off_outlined,
                    title: 'لا توجد بطاقات محفوظة',
                    subtitle: 'أضف بطاقتك الأولى للدفع السريع',
                    actionLabel: 'إضافة بطاقة',
                    onAction: () => _showAddCardSheet(),
                  ),
                ])
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: methods.length,
                  itemBuilder: (_, i) {
                    final method = methods[i];
                    return _MethodCard(
                      method: method,
                      onDelete: () => _deleteMethod(method),
                      onSetDefault: method.isDefault ? null : () => _setDefault(method),
                      onTap: () => _showMethodOptions(method),
                    );
                  },
                ),
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showAddCardSheet,
        icon: const Icon(Icons.add),
        label: const Text('إضافة بطاقة'),
      ),
    );
  }

  Future<void> _deleteMethod(PaymentMethod method) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('حذف البطاقة'),
        content: Text('هل أنت متأكد من حذف البطاقة المنتهية ب ${method.last4 ?? '****'}؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('إلغاء')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('حذف', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirm != true) return;
    try {
      await ref.read(paymentMethodServiceProvider).deleteMethod(method.id);
      ref.invalidate(paymentMethodsProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تم حذف البطاقة'), behavior: SnackBarBehavior.floating),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('فشل الحذف: $e'), behavior: SnackBarBehavior.floating),
      );
    }
  }

  Future<void> _setDefault(PaymentMethod method) async {
    try {
      await ref.read(paymentMethodServiceProvider).setDefault(method.id);
      ref.invalidate(paymentMethodsProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تم تعيين البطاقة الافتراضية'), behavior: SnackBarBehavior.floating),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('فشل التعيين: $e'), behavior: SnackBarBehavior.floating),
      );
    }
  }

  void _showMethodOptions(PaymentMethod method) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Container(width: 40, height: 4, margin: const EdgeInsets.only(bottom: 12), decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2))),
            if (!method.isDefault)
              ListTile(
                leading: const Icon(Icons.check_circle_outline),
                title: const Text('تعيين كبطاقة افتراضية'),
                onTap: () {
                  Navigator.pop(ctx);
                  _setDefault(method);
                },
              ),
            ListTile(
              leading: const Icon(Icons.delete, color: Colors.red),
              title: const Text('حذف البطاقة', style: TextStyle(color: Colors.red)),
              onTap: () {
                Navigator.pop(ctx);
                _deleteMethod(method);
              },
            ),
          ]),
        ),
      ),
    );
  }

  void _showAddCardSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (_) => const _AddCardSheet(),
    ).then((_) {
      ref.invalidate(paymentMethodsProvider);
    });
  }
}

class _MethodCard extends StatelessWidget {
  final PaymentMethod method;
  final VoidCallback onDelete;
  final VoidCallback? onSetDefault;
  final VoidCallback onTap;

  const _MethodCard({
    required this.method,
    required this.onDelete,
    this.onSetDefault,
    required this.onTap,
  });

  Color _brandColor() {
    switch (method.cardBrand?.toLowerCase()) {
      case 'visa':
        return const Color(0xFF1A1F71);
      case 'mastercard':
        return const Color(0xFFEB001B);
      case 'amex':
        return const Color(0xFF2E77BC);
      case 'mada':
        return const Color(0xFF215732);
      case 'meeza':
        return const Color(0xFFE30613);
      default:
        return AppTheme.primaryColor;
    }
  }

  @override
  Widget build(BuildContext context) {
    final color = _brandColor();
    return Dismissible(
      key: Key('payment-${method.id}'),
      direction: DismissDirection.endToStart,
      background: Container(
        alignment: Alignment.centerLeft,
        padding: const EdgeInsets.only(left: 24),
        decoration: BoxDecoration(color: Colors.red.shade500, borderRadius: BorderRadius.circular(16)),
        child: const Icon(Icons.delete, color: Colors.white),
      ),
      confirmDismiss: (_) async {
        final confirm = await showDialog<bool>(
          context: context,
          builder: (ctx) => AlertDialog(
            title: const Text('حذف البطاقة'),
            content: const Text('هل أنت متأكد من حذف هذه البطاقة؟'),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('إلغاء')),
              TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('حذف', style: TextStyle(color: Colors.red))),
            ],
          ),
        );
        if (confirm == true) onDelete();
        return false;
      },
      child: Card(
        margin: const EdgeInsets.only(bottom: 12),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16),
              gradient: LinearGradient(
                colors: [color.withValues(alpha: 0.06), color.withValues(alpha: 0.02)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(children: [
                Container(
                  width: 48,
                  height: 32,
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Center(child: Icon(method.icon, size: 24, color: color)),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Text(
                        (method.cardBrand ?? 'بطاقة').toUpperCase(),
                        style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14, color: color),
                      ),
                      if (method.isDefault) ...[
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(color: AppTheme.primaryColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                          child: const Text('افتراضي', style: TextStyle(fontSize: 10, color: AppTheme.primaryColor, fontWeight: FontWeight.bold)),
                        ),
                      ],
                      if (method.isExpired) ...[
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(8)),
                          child: const Text('منتهية', style: TextStyle(fontSize: 10, color: Colors.red, fontWeight: FontWeight.bold)),
                        ),
                      ],
                    ]),
                    const SizedBox(height: 4),
                    if (method.cardHolderName != null)
                      Text(method.cardHolderName!, style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                    Row(children: [
                      if (method.last4 != null)
                        Text('•••• ${method.last4}', style: const TextStyle(fontSize: 15, fontFamily: 'monospace', letterSpacing: 1.5, fontWeight: FontWeight.w600)),
                      if (method.expiryDate != null) ...[
                        const SizedBox(width: 12),
                        Text(method.expiryDate!, style: TextStyle(fontSize: 12, color: Colors.grey.shade500)),
                      ],
                    ]),
                  ]),
                ),
                Icon(Icons.chevron_left, color: Colors.grey.shade400),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}

class _AddCardSheet extends ConsumerStatefulWidget {
  const _AddCardSheet();

  @override
  ConsumerState<_AddCardSheet> createState() => _AddCardSheetState();
}

class _AddCardSheetState extends ConsumerState<_AddCardSheet> {
  final _formKey = GlobalKey<FormState>();
  final _cardNumberCtrl = TextEditingController();
  final _holderNameCtrl = TextEditingController();
  final _expiryCtrl = TextEditingController();
  final _cvvCtrl = TextEditingController();
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    _cardNumberCtrl.dispose();
    _holderNameCtrl.dispose();
    _expiryCtrl.dispose();
    _cvvCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() { _saving = true; _error = null; });
    try {
      await ref.read(paymentMethodServiceProvider).addCard(
        cardNumber: _cardNumberCtrl.text,
        holderName: _holderNameCtrl.text.trim(),
        expiryDate: _expiryCtrl.text,
        cvv: _cvvCtrl.text,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تم إضافة البطاقة بنجاح'), backgroundColor: AppTheme.successColor, behavior: SnackBarBehavior.floating),
      );
      Navigator.pop(context);
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = 'فشل إضافة البطاقة. حاول مرة أخرى');
    }
    if (mounted) setState(() => _saving = false);
  }

  String _detectBrand(String number) {
    final cleaned = number.replaceAll(' ', '');
    if (cleaned.startsWith('4')) return 'VISA';
    if (RegExp(r'^5[1-5]').hasMatch(cleaned)) return 'MASTERCARD';
    if (cleaned.startsWith('34') || cleaned.startsWith('37')) return 'AMEX';
    if (RegExp(r'^4[0-9]{2}4[0-9]').hasMatch(cleaned)) return 'MEEZA';
    if (RegExp(r'^4[0-9]{11,15}').hasMatch(cleaned)) return 'VISA';
    return 'BANK';
  }

  Color _brandColor(String brand) {
    switch (brand) {
      case 'VISA': return const Color(0xFF1A1F71);
      case 'MASTERCARD': return const Color(0xFFEB001B);
      case 'AMEX': return const Color(0xFF2E77BC);
      case 'MEEZA': return const Color(0xFFE30613);
      default: return const Color(0xFF215732);
    }
  }

  @override
  Widget build(BuildContext context) {
    final brand = _detectBrand(_cardNumberCtrl.text);
    final color = _brandColor(brand);

    return Padding(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom,
        left: 16, right: 16, top: 16,
      ),
      child: SingleChildScrollView(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Container(width: 40, height: 4, margin: const EdgeInsets.only(bottom: 16), decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2))),
          const Text('إضافة بطاقة جديدة', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          const SizedBox(height: 20),
          _buildCardPreview(brand, color),
          const SizedBox(height: 20),
          if (_error != null)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              margin: const EdgeInsets.only(bottom: 12),
              decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(12)),
              child: Text(_error!, style: TextStyle(color: Colors.red.shade700, fontSize: 13)),
            ),
          Form(
            key: _formKey,
            child: Column(children: [
              TextFormField(
                controller: _cardNumberCtrl,
                decoration: const InputDecoration(labelText: 'رقم البطاقة', prefixIcon: Icon(Icons.credit_card), hintText: 'XXXX XXXX XXXX XXXX'),
                keyboardType: TextInputType.number,
                textDirection: TextDirection.ltr,
                textAlign: TextAlign.left,
                maxLength: 19,
                onChanged: (_) => setState(() {}),
                inputFormatters: [
                  FilteringTextInputFormatter.digitsOnly,
                  _CardNumberFormatter(),
                ],
                validator: (v) {
                  if (v == null || v.trim().isEmpty) return 'رقم البطاقة مطلوب';
                  final cleaned = v.replaceAll(' ', '');
                  if (cleaned.length != 16) return 'رقم البطاقة غير صالح';
                  return null;
                },
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _holderNameCtrl,
                decoration: const InputDecoration(labelText: 'اسم حامل البطاقة', prefixIcon: Icon(Icons.person_outline)),
                textDirection: TextDirection.rtl,
                validator: (v) => (v == null || v.trim().isEmpty) ? 'اسم حامل البطاقة مطلوب' : null,
              ),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(
                  child: TextFormField(
                    controller: _expiryCtrl,
                    decoration: const InputDecoration(labelText: 'تاريخ الانتهاء', hintText: 'MM/YY', prefixIcon: Icon(Icons.calendar_today)),
                    keyboardType: TextInputType.number,
                    textDirection: TextDirection.ltr,
                    textAlign: TextAlign.left,
                    maxLength: 5,
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      _ExpiryDateFormatter(),
                    ],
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
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(4),
                    ],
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
          const SizedBox(height: 20),
          SizedBox(
            width: double.infinity,
            height: 52,
            child: ElevatedButton(
              onPressed: _saving ? null : _save,
              child: _saving
                  ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white))
                  : const Text('حفظ البطاقة'),
            ),
          ),
          const SizedBox(height: 16),
        ]),
      ),
    );
  }

  Widget _buildCardPreview(String brand, Color color) {
    return Container(
      width: double.infinity,
      height: 180,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16),
        gradient: LinearGradient(
          colors: [color, color.withValues(alpha: 0.8)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        boxShadow: [
          BoxShadow(color: color.withValues(alpha: 0.3), blurRadius: 12, offset: const Offset(0, 6)),
        ],
      ),
      child: Stack(
        children: [
          Positioned(top: -20, right: -20, child: Icon(Icons.circle, size: 100, color: Colors.white.withValues(alpha: 0.08))),
          Positioned(bottom: -30, left: -30, child: Icon(Icons.circle, size: 140, color: Colors.white.withValues(alpha: 0.06))),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Text(brand, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16, letterSpacing: 2)),
                const Spacer(),
                Icon(Icons.wifi, color: Colors.white.withValues(alpha: 0.5), size: 28),
              ]),
              const Spacer(),
              Text(
                _cardNumberCtrl.text.isEmpty ? 'XXXX XXXX XXXX XXXX' : _cardNumberCtrl.text,
                style: const TextStyle(color: Colors.white, fontSize: 20, fontFamily: 'monospace', letterSpacing: 2),
              ),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('اسم حامل البطاقة', style: TextStyle(color: Colors.white.withValues(alpha: 0.6), fontSize: 9)),
                    Text(
                      _holderNameCtrl.text.isEmpty ? 'اسم المستخدم' : _holderNameCtrl.text,
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w500, fontSize: 13),
                    ),
                  ]),
                ),
                Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('تاريخ الانتهاء', style: TextStyle(color: Colors.white.withValues(alpha: 0.6), fontSize: 9)),
                  Text(
                    _expiryCtrl.text.isEmpty ? 'MM/YY' : _expiryCtrl.text,
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w500, fontSize: 13),
                  ),
                ]),
                const SizedBox(width: 20),
              ]),
            ]),
          ),
        ],
      ),
    );
  }
}

class _CardNumberFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) {
    final digits = newValue.text.replaceAll(RegExp(r'\D'), '');
    if (digits.length > 16) return oldValue;
    final buf = StringBuffer();
    for (int i = 0; i < digits.length; i++) {
      if (i > 0 && i % 4 == 0) buf.write(' ');
      buf.write(digits[i]);
    }
    return TextEditingValue(text: buf.toString(), selection: TextSelection.collapsed(offset: buf.length));
  }
}

class _ExpiryDateFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) {
    final digits = newValue.text.replaceAll(RegExp(r'\D'), '');
    if (digits.length > 4) return oldValue;
    String text = digits;
    if (digits.length >= 3) {
      text = '${digits.substring(0, 2)}/${digits.substring(2)}';
    } else if (digits.length == 2 && oldValue.text.length < 3) {
      text = '$digits/';
    }
    return TextEditingValue(text: text, selection: TextSelection.collapsed(offset: text.length));
  }
}
