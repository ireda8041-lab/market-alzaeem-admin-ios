import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import '../../providers.dart';
import '../../services/system_settings_service.dart';

final systemSettingsProvider = FutureProvider<SystemSettings?>((ref) async {
  final service = ref.watch(systemSettingsServiceProvider);
  try {
    return await service.getSettings();
  } catch (_) {
    return null;
  }
});

class SystemSettingsScreen extends ConsumerStatefulWidget {
  const SystemSettingsScreen({super.key});

  @override
  ConsumerState<SystemSettingsScreen> createState() => _SystemSettingsScreenState();
}

class _SystemSettingsScreenState extends ConsumerState<SystemSettingsScreen> {
  final _formKey = GlobalKey<FormState>();
  bool _isSaving = false;

  final _storeNameCtrl = TextEditingController();
  final _storeAddressCtrl = TextEditingController();
  final _currencyCtrl = TextEditingController();
  final _supportPhoneCtrl = TextEditingController();
  final _supportEmailCtrl = TextEditingController();
  final _whatsappCtrl = TextEditingController();

  final _deliveryFeeCtrl = TextEditingController();
  final _freeDeliveryThresholdCtrl = TextEditingController();
  final _minOrderCtrl = TextEditingController();

  final _taxRateCtrl = TextEditingController();

  final _maxCreditCtrl = TextEditingController();
  final _maxLoginCtrl = TextEditingController();

  bool _enableB2B = false;
  bool _enableWallet = false;
  bool _enableCashOnDelivery = true;
  bool _enableCardPayment = true;

  @override
  void dispose() {
    _storeNameCtrl.dispose();
    _storeAddressCtrl.dispose();
    _currencyCtrl.dispose();
    _supportPhoneCtrl.dispose();
    _supportEmailCtrl.dispose();
    _whatsappCtrl.dispose();
    _deliveryFeeCtrl.dispose();
    _freeDeliveryThresholdCtrl.dispose();
    _minOrderCtrl.dispose();
    _taxRateCtrl.dispose();
    _maxCreditCtrl.dispose();
    _maxLoginCtrl.dispose();
    super.dispose();
  }

  void _populateSettings(SystemSettings settings) {
    _storeNameCtrl.text = settings.storeName ?? '';
    _storeAddressCtrl.text = settings.storeAddress ?? '';
    _currencyCtrl.text = settings.currency;
    _supportPhoneCtrl.text = settings.supportPhone ?? '';
    _supportEmailCtrl.text = settings.supportEmail ?? '';
    _whatsappCtrl.text = settings.whatsappNumber ?? '';
    _deliveryFeeCtrl.text = settings.deliveryFee.toString();
    _freeDeliveryThresholdCtrl.text = settings.freeDeliveryThreshold.toString();
    _minOrderCtrl.text = settings.minOrderAmount.toString();
    _taxRateCtrl.text = settings.taxRate.toString();
    _maxCreditCtrl.text = settings.maxB2BCreditLimit.toString();
    _maxLoginCtrl.text = settings.maxFailedLoginAttempts.toString();
    _enableB2B = settings.enableB2B;
    _enableWallet = settings.enableWallet;
    _enableCashOnDelivery = settings.enableCashOnDelivery;
    _enableCardPayment = settings.enableCardPayment;
  }

  SystemSettings _buildSettings() {
    return SystemSettings(
      storeName: _storeNameCtrl.text,
      storeAddress: _storeAddressCtrl.text,
      currency: _currencyCtrl.text.isEmpty ? 'ج.م' : _currencyCtrl.text,
      supportPhone: _supportPhoneCtrl.text,
      supportEmail: _supportEmailCtrl.text,
      whatsappNumber: _whatsappCtrl.text,
      deliveryFee: double.tryParse(_deliveryFeeCtrl.text) ?? 0.0,
      freeDeliveryThreshold: double.tryParse(_freeDeliveryThresholdCtrl.text) ?? 0.0,
      minOrderAmount: int.tryParse(_minOrderCtrl.text) ?? 0,
      taxRate: double.tryParse(_taxRateCtrl.text) ?? 0.0,
      maxB2BCreditLimit: double.tryParse(_maxCreditCtrl.text) ?? 0.0,
      maxFailedLoginAttempts: int.tryParse(_maxLoginCtrl.text) ?? 5,
      enableB2B: _enableB2B,
      enableWallet: _enableWallet,
      enableCashOnDelivery: _enableCashOnDelivery,
      enableCardPayment: _enableCardPayment,
    );
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _isSaving = true);
    try {
      final service = ref.read(systemSettingsServiceProvider);
      await service.updateSettings(_buildSettings());
      ref.invalidate(systemSettingsProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('تم حفظ الإعدادات بنجاح'),
          backgroundColor: AppTheme.successColor,
        ));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(e.toString()),
          backgroundColor: AppTheme.errorColor,
        ));
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final settingsAsync = ref.watch(systemSettingsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('إعدادات النظام'), centerTitle: true),
      body: settingsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorState(
          message: 'فشل تحميل الإعدادات',
          onRetry: () => ref.invalidate(systemSettingsProvider),
        ),
        data: (settings) {
          if (settings == null) {
            return ErrorState(
              message: 'لا توجد إعدادات',
              onRetry: () => ref.invalidate(systemSettingsProvider),
            );
          }
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (_storeNameCtrl.text.isEmpty) _populateSettings(settings);
          });
          return _buildForm();
        },
      ),
    );
  }

  Widget _buildForm() {
    return Form(
      key: _formKey,
      child: Stack(
        children: [
          ListView(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 100),
            children: [
              _buildSection('الإعدادات العامة', [
                _buildTextField(_storeNameCtrl, 'اسم المتجر', icon: Icons.store),
                _buildTextField(_storeAddressCtrl, 'عنوان المتجر', icon: Icons.location_on, maxLines: 2),
                _buildTextField(_currencyCtrl, 'العملة', icon: Icons.currency_exchange),
                _buildTextField(_supportPhoneCtrl, 'رقم الدعم', icon: Icons.phone, keyboardType: TextInputType.phone),
                _buildTextField(_supportEmailCtrl, 'بريد الدعم', icon: Icons.email, keyboardType: TextInputType.emailAddress),
                _buildTextField(_whatsappCtrl, 'رقم واتساب', icon: Icons.chat, keyboardType: TextInputType.phone),
              ]),
              const SizedBox(height: 12),
              _buildSection('التوصيل', [
                _buildTextField(_deliveryFeeCtrl, 'رسوم التوصيل', icon: Icons.local_shipping, keyboardType: TextInputType.number, suffix: 'ج.م'),
                _buildTextField(_freeDeliveryThresholdCtrl, 'حد التوصيل المجاني', icon: Icons.card_giftcard, keyboardType: TextInputType.number, suffix: 'ج.م'),
                _buildTextField(_minOrderCtrl, 'الحد الأدنى للطلب', icon: Icons.shopping_cart, keyboardType: TextInputType.number, suffix: 'ج.م'),
              ]),
              const SizedBox(height: 12),
              _buildSection('الضرائب', [
                _buildTextField(_taxRateCtrl, 'نسبة الضريبة', icon: Icons.receipt, keyboardType: TextInputType.number, suffix: '%'),
              ]),
              const SizedBox(height: 12),
              _buildSection('طرق الدفع', [
                _buildSwitch('الدفع عند الاستلام', _enableCashOnDelivery, (v) => setState(() => _enableCashOnDelivery = v)),
                _buildSwitch('الدفع بالبطاقة', _enableCardPayment, (v) => setState(() => _enableCardPayment = v)),
                _buildSwitch('المحفظة', _enableWallet, (v) => setState(() => _enableWallet = v)),
              ]),
              const SizedBox(height: 12),
              _buildSection('B2B', [
                _buildSwitch('تفعيل B2B', _enableB2B, (v) => setState(() => _enableB2B = v)),
                if (_enableB2B) ...[
                  const SizedBox(height: 8),
                  _buildTextField(_maxCreditCtrl, 'الحد الأقصى للائتمان', icon: Icons.credit_card, keyboardType: TextInputType.number, suffix: 'ج.م'),
                ],
              ]),
              const SizedBox(height: 12),
              _buildSection('الأمان', [
                _buildTextField(_maxLoginCtrl, 'عدد محاولات تسجيل الدخول المسموحة', icon: Icons.security, keyboardType: TextInputType.number),
              ]),
            ],
          ),
          Positioned(
            left: 16,
            right: 16,
            bottom: 16,
            child: SizedBox(
              height: 52,
              child: ElevatedButton(
                onPressed: _isSaving ? null : _save,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.primaryColor,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                ),
                child: _isSaving
                    ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Text('حفظ الإعدادات', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSection(String title, List<Widget> children) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Divider(color: Colors.grey.shade200),
            const SizedBox(height: 8),
            ...children,
          ],
        ),
      ),
    );
  }

  Widget _buildTextField(
    TextEditingController controller,
    String label, {
    IconData? icon,
    TextInputType keyboardType = TextInputType.text,
    String? suffix,
    int maxLines = 1,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextFormField(
        controller: controller,
        decoration: InputDecoration(
          labelText: label,
          prefixIcon: icon != null ? Icon(icon, size: 20) : null,
          suffixText: suffix,
          isDense: true,
        ),
        keyboardType: keyboardType,
        maxLines: maxLines,
      ),
    );
  }

  Widget _buildSwitch(String label, bool value, ValueChanged<bool> onChanged) {
    return SwitchListTile(
      title: Text(label, style: const TextStyle(fontSize: 14)),
      value: value,
      onChanged: onChanged,
      activeTrackColor: AppTheme.primaryColor.withValues(alpha: 0.3),
      activeThumbColor: AppTheme.primaryColor,
      contentPadding: EdgeInsets.zero,
      dense: true,
    );
  }
}
