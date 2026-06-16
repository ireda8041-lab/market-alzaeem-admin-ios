import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class AddressFormScreen extends ConsumerStatefulWidget {
  final Address? address;
  const AddressFormScreen({super.key, this.address});

  @override
  ConsumerState<AddressFormScreen> createState() => _AddressFormScreenState();
}

class _AddressFormScreenState extends ConsumerState<AddressFormScreen> {
  late final TextEditingController _titleCtrl;
  late final TextEditingController _streetCtrl;
  late final TextEditingController _buildingCtrl;
  late final TextEditingController _cityCtrl;
  late final TextEditingController _areaCtrl;
  late final TextEditingController _phoneCtrl;
  late final TextEditingController _instructionsCtrl;

  final _formKey = GlobalKey<FormState>();
  bool _saving = false;
  String? _submitError;

  bool get _isEdit => widget.address != null;

  static const List<String> _egyptianCities = [
    'القاهرة', 'الإسكندرية', 'الجيزة', 'شبرا الخيمة',
    'بورسعيد', 'السويس', 'المحلة الكبرى', 'طنطا',
    'المنصورة', 'أسيوط', 'الزقازيق', 'الفيوم',
    'الإسماعيلية', 'كفر الشيخ', 'دمياط', 'دمنهور',
    'بني سويف', 'قنا', 'سوهاج', 'شبين الكوم',
    'بنها', 'المنيا', 'مرسى مطروح', 'الأقصر',
    'أسوان', 'العريش', 'الغردقة', 'شرم الشيخ',
    '6 أكتوبر', 'برج العرب', 'العاشر من رمضان',
    'العبور', 'الشروق', 'مدينة نصر', 'المعادي',
  ];

  static const List<String> _titleChips = ['منزل', 'عمل', 'آخر'];

  @override
  void initState() {
    super.initState();
    final addr = widget.address;
    _titleCtrl = TextEditingController(text: addr?.title ?? '');
    _streetCtrl = TextEditingController(text: '');
    _buildingCtrl = TextEditingController(text: '');
    _cityCtrl = TextEditingController(text: addr?.city ?? '');
    _areaCtrl = TextEditingController(text: addr?.area ?? '');
    _phoneCtrl = TextEditingController(text: '');
    _instructionsCtrl = TextEditingController(text: '');

    if (addr != null) {
      _parseFullAddress(addr.fullAddress);
    }
  }

  void _parseFullAddress(String full) {
    final parts = full.split(' - ');
    _streetCtrl.text = parts[0];
    if (parts.length > 1) {
      _buildingCtrl.text = parts.sublist(1).join(' - ');
    }
  }

  String _buildFullAddress() {
    final street = _streetCtrl.text.trim();
    final building = _buildingCtrl.text.trim();
    if (building.isEmpty) return street;
    return '$street - $building';
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _saving = true;
      _submitError = null;
    });

    try {
      final svc = ref.read(addressServiceProvider);
      final fullAddress = _buildFullAddress();
      final title = _titleCtrl.text.trim();
      final city = _cityCtrl.text.trim();
      final area = _areaCtrl.text.trim();
      if (_isEdit) {
        await svc.updateAddress(
          widget.address!.id,
          fullAddress: fullAddress,
          title: title.isEmpty ? null : title,
          city: city.isEmpty ? null : city,
          area: area.isEmpty ? null : area,
        );
      } else {
        await svc.createAddress(
          fullAddress: fullAddress,
          title: title.isEmpty ? null : title,
          city: city.isEmpty ? null : city,
          area: area.isEmpty ? null : area,
        );
      }

      if (!mounted) return;
      Navigator.pop(context, true);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _saving = false;
        _submitError = _friendlyError(e);
      });
    }
  }

  String _friendlyError(dynamic e) {
    if (e.toString().contains('SocketException') || e.toString().contains('Failed host lookup')) {
      return 'تحقق من الاتصال بالإنترنت';
    }
    if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
      return 'انتهاء وقت الطلب، حاول مرة أخرى';
    }
    return 'حدث خطأ أثناء حفظ العنوان، حاول مرة أخرى';
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    _streetCtrl.dispose();
    _buildingCtrl.dispose();
    _cityCtrl.dispose();
    _areaCtrl.dispose();
    _phoneCtrl.dispose();
    _instructionsCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_isEdit ? 'تعديل العنوان' : 'إضافة عنوان جديد')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildTitleSection(),
              const SizedBox(height: 20),
              _buildCityAutocomplete(),
              const SizedBox(height: 16),
              _buildTextField(
                controller: _areaCtrl,
                label: 'المنطقة',
                icon: Icons.map,
              ),
              const SizedBox(height: 16),
              _buildTextField(
                controller: _streetCtrl,
                label: 'الشارع *',
                icon: Icons.signpost,
                validator: (v) => (v == null || v.trim().isEmpty) ? 'الشارع مطلوب' : null,
              ),
              const SizedBox(height: 16),
              _buildTextField(
                controller: _buildingCtrl,
                label: 'المبنى / الشقة',
                icon: Icons.home,
              ),
              const SizedBox(height: 16),
              _buildTextField(
                controller: _phoneCtrl,
                label: 'رقم الهاتف *',
                icon: Icons.phone,
                keyboardType: TextInputType.phone,
                validator: _validatePhone,
              ),
              const SizedBox(height: 16),
              _buildTextField(
                controller: _instructionsCtrl,
                label: 'تعليمات التوصيل (اختياري)',
                icon: Icons.notes,
                maxLines: 3,
              ),
              if (_submitError != null) ...[
                const SizedBox(height: 16),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppTheme.errorColor.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.error_outline, color: AppTheme.errorColor, size: 20),
                      const SizedBox(width: 8),
                      Expanded(child: Text(_submitError!, style: const TextStyle(color: AppTheme.errorColor))),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _saving ? null : _save,
                  child: _saving
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white),
                        )
                      : Text(_isEdit ? 'تحديث العنوان' : 'حفظ العنوان'),
                ),
              ),
              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildTitleSection() {
    final selected = _titleCtrl.text;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('نوع العنوان', style: Theme.of(context).textTheme.labelLarge),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _titleChips.map((chip) {
            final isSelected = selected == chip;
            return ChoiceChip(
              label: Text(chip),
              selected: isSelected,
              onSelected: (value) {
                setState(() => _titleCtrl.text = value ? chip : '');
              },
              selectedColor: AppTheme.primaryLight,
              backgroundColor: Colors.grey.shade100,
              side: isSelected
                  ? const BorderSide(color: AppTheme.primaryColor)
                  : BorderSide(color: Colors.grey.shade300),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildCityAutocomplete() {
    return Autocomplete<String>(
      optionsBuilder: (textEditingValue) {
        if (textEditingValue.text.isEmpty) return [];
        return _egyptianCities.where((city) =>
            city.contains(textEditingValue.text));
      },
      initialValue: TextEditingValue(text: _cityCtrl.text),
      onSelected: (value) => _cityCtrl.text = value,
      fieldViewBuilder: (context, controller, focusNode, onSubmitted) {
        return TextFormField(
          controller: controller,
          focusNode: focusNode,
          decoration: const InputDecoration(
            labelText: 'المدينة *',
            prefixIcon: Icon(Icons.location_city),
          ),
          validator: (v) => (v == null || v.trim().isEmpty) ? 'المدينة مطلوبة' : null,
          onFieldSubmitted: (_) => onSubmitted(),
        );
      },
    );
  }

  Widget _buildTextField({
    required TextEditingController controller,
    required String label,
    required IconData icon,
    TextInputType? keyboardType,
    int maxLines = 1,
    String? Function(String?)? validator,
  }) {
    return TextFormField(
      controller: controller,
      decoration: InputDecoration(
        labelText: label,
        prefixIcon: Icon(icon),
      ),
      keyboardType: keyboardType,
      maxLines: maxLines,
      validator: validator,
    );
  }

  String? _validatePhone(String? value) {
    if (value == null || value.trim().isEmpty) return 'رقم الهاتف مطلوب';
    final digits = value.trim().replaceAll(' ', '');
    if (digits.length != 11) return 'رقم الهاتف يجب أن يكون 11 رقمًا';
    if (!digits.startsWith('01')) return 'رقم الهاتف يجب أن يبدأ بـ 01';
    if (!RegExp(r'^\d+$').hasMatch(digits)) return 'رقم الهاتف يجب أن يحتوي على أرقام فقط';
    return null;
  }
}
