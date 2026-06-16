import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class AddressScreen extends ConsumerStatefulWidget {
  const AddressScreen({super.key});

  @override
  ConsumerState<AddressScreen> createState() => _AddressScreenState();
}

class _AddressScreenState extends ConsumerState<AddressScreen> {
  List<Address> _addresses = [];
  bool _loading = true;
  String? _error;
  int? _deletingId;

  @override
  void initState() {
    super.initState();
    _loadAddresses();
  }

  Future<void> _loadAddresses() async {
    setState(() { _loading = true; _error = null; });
    try {
      final service = ref.read(addressServiceProvider);
      final addresses = await service.getAddresses();
      if (!mounted) return;
      setState(() { _addresses = addresses; _loading = false; });
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'فشل تحميل العناوين';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      setState(() { _loading = false; _error = errorMessage; });
    }
  }

  Future<void> _deleteAddress(int id) async {
    final confirm = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => _DeleteDialog(),
    );
    if (confirm != true) return;
    setState(() => _deletingId = id);
    try {
      await ref.read(addressServiceProvider).deleteAddress(id);
      if (!mounted) return;
      setState(() => _deletingId = null);
      _loadAddresses();
    } catch (e) {
      if (!mounted) return;
      setState(() => _deletingId = null);
      String errorMessage = 'فشل الحذف';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(errorMessage)));
    }
  }

  Future<void> _openAddressForm({Address? address}) async {
    await Navigator.push<bool>(context, MaterialPageRoute(builder: (_) => _AddressFormScreen(address: address)));
    _loadAddresses();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
        appBar: AppBar(title: const Text('عناويني'), actions: [
          IconButton(icon: const Icon(Icons.add), onPressed: () => _openAddressForm()),
        ]),
        body: _loading
            ? ListView.builder(
                padding: const EdgeInsets.all(16),
                itemCount: 6,
                itemBuilder: (_, __) => const Card(
                  margin: EdgeInsets.only(bottom: 12),
                  child: ShimmerListTile(),
                ),
              )
            : _error != null
                ? ErrorState(
                    message: _error!,
                    onRetry: _loadAddresses,
                  )
                : _addresses.isEmpty
                    ? RefreshIndicator(
                        onRefresh: _loadAddresses,
                        child: ListView(physics: const AlwaysScrollableScrollPhysics(), children: [
                          SizedBox(height: MediaQuery.of(context).size.height * 0.25),
                          EmptyState(
                            icon: Icons.location_off_outlined,
                            title: 'لا توجد عناوين محفوظة',
                            subtitle: 'أضف عنوان التوصيل الأول',
                            actionLabel: 'إضافة عنوان',
                            onAction: () => _openAddressForm(),
                          ),
                        ]),
                      )
                      : RefreshIndicator(
                          onRefresh: _loadAddresses,
                          child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _addresses.length,
                        itemBuilder: (_, i) {
                          final a = _addresses[i];
                          final isDeleting = _deletingId == a.id;
                          return Dismissible(
                            key: Key('address-${a.id}'),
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
                                  title: const Text('حذف العنوان'),
                                  content: const Text('هل أنت متأكد من حذف هذا العنوان؟'),
                                  actions: [
                                    TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('إلغاء')),
                                    TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('حذف', style: TextStyle(color: Colors.red))),
                                  ],
                                ),
                              );
                              if (confirm == true) {
                                final removedAddress = a;
                                final index = _addresses.indexOf(a);
                                setState(() => _addresses.removeAt(index));
                                try {
                                  await ref.read(addressServiceProvider).deleteAddress(a.id);
                                  if (mounted) {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      SnackBar(
                                        content: const Text('تم حذف العنوان'),
                                        behavior: SnackBarBehavior.floating,
                                        action: SnackBarAction(
                                          label: 'تراجع',
                                          onPressed: () async {
                                            try {
                                              await ref.read(addressServiceProvider).createAddress(
                                                fullAddress: removedAddress.fullAddress,
                                                title: removedAddress.title,
                                                city: removedAddress.city,
                                                area: removedAddress.area,
                                                isDefault: removedAddress.isDefault,
                                              );
                                              _loadAddresses();
                                            } catch (_) {}
                                          },
                                        ),
                                      ),
                                    );
                                  }
                                } catch (_) {
                                  if (mounted) {
                                    _loadAddresses();
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      const SnackBar(content: Text('فشل الحذف'), behavior: SnackBarBehavior.floating),
                                    );
                                  }
                                }
                              }
                              return false;
                            },
                            child: Card(
                              margin: const EdgeInsets.only(bottom: 12),
                              child: InkWell(
                                onLongPress: () => _openAddressForm(address: a),
                                borderRadius: BorderRadius.circular(16),
                                child: ListTile(
                                  leading: Icon(a.isDefault ? Icons.check_circle : Icons.location_on,
                                      color: a.isDefault ? AppTheme.successColor : AppTheme.primaryColor),
                                  title: Text(a.title ?? 'عنوان ${i + 1}'),
                                  subtitle: Text(a.fullAddress, maxLines: 3, overflow: TextOverflow.ellipsis),
                                  trailing: Row(mainAxisSize: MainAxisSize.min, children: [
                                    IconButton(icon: const Icon(Icons.edit, size: 20), onPressed: isDeleting ? null : () => _openAddressForm(address: a)),
                                    if (isDeleting)
                                      const Padding(
                                        padding: EdgeInsets.symmetric(horizontal: 12),
                                        child: SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2)),
                                      )
                                    else
                                      IconButton(icon: const Icon(Icons.delete, size: 20, color: Colors.red), onPressed: () => _deleteAddress(a.id)),
                                  ]),
                                ),
                              ),
                            ),
                          );
                        },
                      ),
                      ),
        floatingActionButton: FloatingActionButton.extended(
          onPressed: () => _openAddressForm(),
          icon: const Icon(Icons.add),
          label: const Text('إضافة عنوان'),
        ),
    );
  }
}

class _DeleteDialog extends StatefulWidget {
  @override
  State<_DeleteDialog> createState() => _DeleteDialogState();
}

class _DeleteDialogState extends State<_DeleteDialog> {
  bool _loading = false;

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('حذف العنوان'),
      content: const Text('هل أنت متأكد من حذف هذا العنوان؟'),
      actions: [
        TextButton(
          onPressed: _loading ? null : () => Navigator.pop(context, false),
          child: const Text('إلغاء'),
        ),
        TextButton(
          onPressed: _loading
              ? null
              : () {
                  setState(() => _loading = true);
                  Navigator.pop(context, true);
                },
          child: _loading
              ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
              : const Text('حذف', style: TextStyle(color: Colors.red)),
        ),
      ],
    );
  }
}

class _AddressFormScreen extends ConsumerStatefulWidget {
  final Address? address;
  const _AddressFormScreen({this.address});

  @override
  ConsumerState<_AddressFormScreen> createState() => _AddressFormScreenState();
}

class _AddressFormScreenState extends ConsumerState<_AddressFormScreen> {
  late final TextEditingController _titleCtrl;
  late final TextEditingController _fullCtrl;
  late final TextEditingController _cityCtrl;
  late final TextEditingController _areaCtrl;
  bool _isDefault = false;
  bool _saving = false;

  bool get _isEdit => widget.address != null;

  @override
  void initState() {
    super.initState();
    _titleCtrl = TextEditingController(text: widget.address?.title ?? '');
    _fullCtrl = TextEditingController(text: widget.address?.fullAddress ?? '');
    _cityCtrl = TextEditingController(text: widget.address?.city ?? '');
    _areaCtrl = TextEditingController(text: widget.address?.area ?? '');
    _isDefault = widget.address?.isDefault ?? false;
  }

Future<void> _save() async {
      if (_fullCtrl.text.trim().isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('العنوان مطلوب')));
        return;
      }
      setState(() => _saving = true);
      try {
        final svc = ref.read(addressServiceProvider);
        if (_isEdit) {
          await svc.updateAddress(widget.address!.id,
            fullAddress: _fullCtrl.text.trim(),
            title: _titleCtrl.text.trim().isEmpty ? null : _titleCtrl.text.trim(),
            city: _cityCtrl.text.trim().isEmpty ? null : _cityCtrl.text.trim(),
            area: _areaCtrl.text.trim().isEmpty ? null : _areaCtrl.text.trim(),
            isDefault: _isDefault,
          );
        } else {
          await svc.createAddress(
            fullAddress: _fullCtrl.text.trim(),
            title: _titleCtrl.text.trim().isEmpty ? null : _titleCtrl.text.trim(),
            city: _cityCtrl.text.trim().isEmpty ? null : _cityCtrl.text.trim(),
            area: _areaCtrl.text.trim().isEmpty ? null : _areaCtrl.text.trim(),
            isDefault: _isDefault,
          );
        }
        if (!mounted) return;
        Navigator.pop(context, true);
      } catch (e) {
        if (!mounted) return;
        setState(() => _saving = false);
        String errorMessage = 'خطأ: ${e.toString()}';
        if (e is SocketException) {
          errorMessage = 'تحقق من الاتصال بالإنترنت';
        } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
          errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
        }
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(errorMessage)));
      }
    }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
        appBar: AppBar(title: Text(_isEdit ? 'تعديل عنوان' : 'إضافة عنوان')),
        body: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(children: [
            TextField(controller: _titleCtrl, decoration: const InputDecoration(labelText: 'اسم العنوان (مثال: المنزل)', prefixIcon: Icon(Icons.label))),
            const SizedBox(height: 12),
            TextField(controller: _fullCtrl, decoration: const InputDecoration(labelText: 'العنوان الكامل *', prefixIcon: Icon(Icons.location_on)), maxLines: 3),
            const SizedBox(height: 12),
            TextField(controller: _cityCtrl, decoration: const InputDecoration(labelText: 'المدينة', prefixIcon: Icon(Icons.location_city))),
            const SizedBox(height: 12),
            TextField(controller: _areaCtrl, decoration: const InputDecoration(labelText: 'المنطقة', prefixIcon: Icon(Icons.map))),
            const SizedBox(height: 16),
            SwitchListTile(value: _isDefault, onChanged: (v) => setState(() => _isDefault = v), title: const Text('عنوان افتراضي'), activeColor: AppTheme.primaryColor),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _saving ? null : _save,
                child: _saving
                    ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white))
                    : Text(_isEdit ? 'تحديث' : 'حفظ'),
              ),
            ),
          ]),
        ),
    );
  }

  @override
  void dispose() {
    _titleCtrl.dispose(); _fullCtrl.dispose(); _cityCtrl.dispose(); _areaCtrl.dispose();
    super.dispose();
  }
}
