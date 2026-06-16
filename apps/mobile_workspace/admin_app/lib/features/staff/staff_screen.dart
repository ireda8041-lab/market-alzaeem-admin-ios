import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import '../../providers.dart';
import '../../services/admin_staff_service.dart';

class StaffNotifier extends StateNotifier<AsyncValue<List<AdminStaff>>> {
  final AdminStaffService _service;

  StaffNotifier(this._service) : super(const AsyncValue.loading()) {
    _load();
  }

  Future<void> _load() async {
    state = const AsyncValue.loading();
    try {
      final staff = await _service.getStaff();
      state = AsyncValue.data(staff);
    } catch (e, st) {
      state = AsyncValue.error(e, st);
    }
  }

  Future<void> refresh() => _load();

  Future<void> createStaff({
    required String name,
    required String email,
    required String phone,
    required String role,
  }) async {
    try {
      await _service.createStaff(name: name, email: email, phone: phone, role: role);
      await _load();
    } catch (e, st) {
      state = AsyncValue.error(e, st);
      rethrow;
    }
  }

  Future<void> updateStaff(int id, {String? name, String? role, bool? isActive}) async {
    try {
      await _service.updateStaff(id, name: name, role: role, isActive: isActive);
      await _load();
    } catch (e, st) {
      state = AsyncValue.error(e, st);
      rethrow;
    }
  }

  Future<void> deleteStaff(int id) async {
    try {
      await _service.deleteStaff(id);
      await _load();
    } catch (e, st) {
      state = AsyncValue.error(e, st);
      rethrow;
    }
  }

  Future<void> resetPassword(int id) async {
    try {
      await _service.resetPassword(id);
    } catch (e, st) {
      state = AsyncValue.error(e, st);
      rethrow;
    }
  }
}

final staffProvider = StateNotifierProvider<StaffNotifier, AsyncValue<List<AdminStaff>>>((ref) {
  return StaffNotifier(ref.watch(adminStaffServiceProvider));
});

class StaffScreen extends ConsumerStatefulWidget {
  const StaffScreen({super.key});

  @override
  ConsumerState<StaffScreen> createState() => _StaffScreenState();
}

class _StaffScreenState extends ConsumerState<StaffScreen> {
  final _searchCtrl = TextEditingController();
  String _searchQuery = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    ref.read(staffProvider.notifier).refresh();
  }

  void _onSearchChanged(String value) {
    setState(() => _searchQuery = value.trim().toLowerCase());
  }

  static const _roleColors = {
    'admin': Color(0xFFDC2626),
    'manager': Color(0xFF2563EB),
    'editor': Color(0xFFD97706),
    'viewer': Color(0xFF6B7280),
  };

  Color _roleColor(String role) => _roleColors[role] ?? AppTheme.primaryColor;

  @override
  Widget build(BuildContext context) {
    final staffAsync = ref.watch(staffProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('فريق العمل'), centerTitle: true),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showStaffDialog(),
        child: const Icon(Icons.person_add),
      ),
      body: Column(
        children: [
          _buildSearchBar(),
          Expanded(child: _buildBody(staffAsync)),
        ],
      ),
    );
  }

  Widget _buildSearchBar() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
      child: TextField(
        controller: _searchCtrl,
        onChanged: _onSearchChanged,
        decoration: InputDecoration(
          hintText: 'بحث بالاسم أو البريد الإلكتروني...',
          prefixIcon: const Icon(Icons.search, size: 20),
          suffixIcon: _searchCtrl.text.isNotEmpty
              ? IconButton(
                  icon: const Icon(Icons.clear, size: 18),
                  onPressed: () {
                    _searchCtrl.clear();
                    _onSearchChanged('');
                  },
                )
              : null,
          isDense: true,
        ),
      ),
    );
  }

  Widget _buildBody(AsyncValue<List<AdminStaff>> staffAsync) {
    return staffAsync.when(
      loading: () => ListView.builder(
        itemCount: 6,
        itemBuilder: (_, __) => const Padding(
          padding: EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          child: ShimmerLoading(
            isLoading: true,
            child: ShimmerListTile(),
          ),
        ),
      ),
      error: (e, _) => ErrorState(
        message: 'تعذر تحميل فريق العمل',
        onRetry: _refresh,
      ),
      data: (staff) {
        final filtered = _searchQuery.isEmpty
            ? staff
            : staff.where((s) =>
                s.name.toLowerCase().contains(_searchQuery) ||
                s.email.toLowerCase().contains(_searchQuery)).toList();

        if (filtered.isEmpty) {
          return EmptyState(
            icon: Icons.people_outline,
            title: _searchQuery.isEmpty ? 'لا يوجد أعضاء' : 'لا توجد نتائج',
            subtitle: _searchQuery.isEmpty
                ? 'لم يتم إضافة أعضاء بعد'
                : 'لم يتم العثور على أعضاء تطابق بحثك',
          );
        }

        return RefreshIndicator(
          onRefresh: _refresh,
          child: ListView.builder(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            itemCount: filtered.length,
            itemBuilder: (context, index) {
              final member = filtered[index];
              return _buildStaffItem(member);
            },
          ),
        );
      },
    );
  }

  Widget _buildStaffItem(AdminStaff member) {
    return Dismissible(
      key: ValueKey(member.id),
      direction: member.role == 'admin'
          ? DismissDirection.none
          : DismissDirection.endToStart,
      confirmDismiss: (_) => _confirmDelete(member),
      onDismissed: (_) => _deleteStaff(member.id),
      background: Container(
        alignment: Alignment.centerRight,
        padding: const EdgeInsets.only(right: 24),
        decoration: BoxDecoration(
          color: AppTheme.errorColor,
          borderRadius: BorderRadius.circular(12),
        ),
        child: const Icon(Icons.delete, color: Colors.white),
      ),
      child: Card(
        margin: const EdgeInsets.only(bottom: 6),
        clipBehavior: Clip.antiAlias,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              CircleAvatar(
                radius: 24,
                backgroundColor: member.isActive
                    ? AppTheme.successColor.withValues(alpha: 0.1)
                    : Colors.grey.shade200,
                child: Icon(
                  Icons.person,
                  color: member.isActive ? AppTheme.successColor : Colors.grey,
                  size: 26,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      member.name,
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        Icon(Icons.email_outlined, size: 12, color: Colors.grey.shade500),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            member.email,
                            style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: _roleColor(member.role).withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Text(
                            member.roleLabel,
                            style: TextStyle(
                              fontSize: 10,
                              color: _roleColor(member.role),
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        const SizedBox(width: 6),
                        GestureDetector(
                          onTap: () => _toggleActive(member),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: member.isActive
                                  ? AppTheme.successColor.withValues(alpha: 0.1)
                                  : AppTheme.errorColor.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(4),
                            ),
                            child: Text(
                              member.isActive ? 'نشط' : 'غير نشط',
                              style: TextStyle(
                                fontSize: 10,
                                color: member.isActive
                                    ? AppTheme.successColor
                                    : AppTheme.errorColor,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              PopupMenuButton<String>(
                icon: Icon(Icons.more_vert, color: Colors.grey.shade400, size: 20),
                onSelected: (value) => _handleAction(value, member),
                itemBuilder: (_) => [
                  const PopupMenuItem(value: 'edit', child: Row(
                    children: [Icon(Icons.edit, size: 18), SizedBox(width: 8), Text('تعديل')],
                  )),
                  const PopupMenuItem(value: 'reset_password', child: Row(
                    children: [Icon(Icons.lock_reset, size: 18), SizedBox(width: 8), Text('إعادة تعيين كلمة المرور')],
                  )),
                  if (member.role != 'admin')
                    const PopupMenuItem(value: 'delete', child: Row(
                      children: [Icon(Icons.delete, color: Colors.red, size: 18), SizedBox(width: 8), Text('حذف', style: TextStyle(color: Colors.red))],
                    )),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _handleAction(String value, AdminStaff member) {
    switch (value) {
      case 'edit':
        _showStaffDialog(member: member);
        break;
      case 'reset_password':
        _resetPassword(member);
        break;
      case 'delete':
        _confirmDelete(member).then((confirmed) {
          if (confirmed == true) _deleteStaff(member.id);
        });
        break;
    }
  }

  Future<void> _toggleActive(AdminStaff member) async {
    try {
      await ref.read(staffProvider.notifier).updateStaff(member.id, isActive: !member.isActive);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(member.isActive ? 'تم تعطيل العضو' : 'تم تفعيل العضو'),
          backgroundColor: AppTheme.successColor,
        ));
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('حدث خطأ أثناء التحديث'),
          backgroundColor: AppTheme.errorColor,
        ));
      }
    }
  }

  Future<void> _resetPassword(AdminStaff member) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('إعادة تعيين كلمة المرور'),
        content: Text('هل تريد إعادة تعيين كلمة المرور لـ "${member.name}"؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('إلغاء')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('تأكيد')),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await ref.read(staffProvider.notifier).resetPassword(member.id);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('تم إعادة تعيين كلمة المرور بنجاح'),
          backgroundColor: AppTheme.successColor,
        ));
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('حدث خطأ أثناء إعادة تعيين كلمة المرور'),
          backgroundColor: AppTheme.errorColor,
        ));
      }
    }
  }

  Future<bool?> _confirmDelete(AdminStaff member) async {
    return showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('حذف العضو'),
        content: Text('هل أنت متأكد من حذف "${member.name}"؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('حذف', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
  }

  Future<void> _deleteStaff(int id) async {
    try {
      await ref.read(staffProvider.notifier).deleteStaff(id);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('تم حذف العضو بنجاح'),
          backgroundColor: AppTheme.successColor,
        ));
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('حدث خطأ أثناء الحذف'),
          backgroundColor: AppTheme.errorColor,
        ));
        _refresh();
      }
    }
  }

  void _showStaffDialog({AdminStaff? member}) {
    final nameCtrl = TextEditingController(text: member?.name ?? '');
    final emailCtrl = TextEditingController(text: member?.email ?? '');
    final phoneCtrl = TextEditingController(text: member?.phone ?? '');
    String selectedRole = member?.role ?? 'editor';
    final isEditing = member != null;
    final formKey = GlobalKey<FormState>();

    showDialog(
      context: context,
      builder: (ctx) => Directionality(
        textDirection: TextDirection.rtl,
        child: StatefulBuilder(
          builder: (context, setDialogState) => AlertDialog(
            title: Text(isEditing ? 'تعديل عضو' : 'إضافة عضو جديد'),
            content: Form(
              key: formKey,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    TextFormField(
                      controller: nameCtrl,
                      decoration: const InputDecoration(labelText: 'الاسم', hintText: 'أدخل الاسم'),
                      validator: (v) => (v == null || v.trim().isEmpty) ? 'الاسم مطلوب' : null,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: emailCtrl,
                      decoration: const InputDecoration(labelText: 'البريد الإلكتروني', hintText: 'example@domain.com'),
                      keyboardType: TextInputType.emailAddress,
                      validator: (v) {
                        if (v == null || v.trim().isEmpty) return 'البريد الإلكتروني مطلوب';
                        if (!v.contains('@')) return 'بريد إلكتروني غير صالح';
                        return null;
                      },
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: phoneCtrl,
                      decoration: const InputDecoration(labelText: 'رقم الهاتف', hintText: 'أدخل رقم الهاتف'),
                      keyboardType: TextInputType.phone,
                      validator: (v) => (v == null || v.trim().isEmpty) ? 'رقم الهاتف مطلوب' : null,
                    ),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<String>(
                      value: selectedRole,
                      decoration: const InputDecoration(labelText: 'الصلاحية'),
                      items: const [
                        DropdownMenuItem(value: 'admin', child: Text('مدير')),
                        DropdownMenuItem(value: 'manager', child: Text('مشرف')),
                        DropdownMenuItem(value: 'editor', child: Text('محرر')),
                        DropdownMenuItem(value: 'viewer', child: Text('مشاهد')),
                      ],
                      onChanged: (v) {
                        if (v != null) setDialogState(() => selectedRole = v);
                      },
                    ),
                  ],
                ),
              ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('إلغاء'),
              ),
              ElevatedButton(
                onPressed: () async {
                  if (!formKey.currentState!.validate()) return;
                  Navigator.pop(ctx);
                  if (isEditing) {
                    await _updateStaff(member.id, name: nameCtrl.text.trim(), role: selectedRole);
                  } else {
                    await _createStaff(
                      name: nameCtrl.text.trim(),
                      email: emailCtrl.text.trim(),
                      phone: phoneCtrl.text.trim(),
                      role: selectedRole,
                    );
                  }
                },
                child: Text(isEditing ? 'حفظ' : 'إضافة'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _createStaff({required String name, required String email, required String phone, required String role}) async {
    try {
      await ref.read(staffProvider.notifier).createStaff(name: name, email: email, phone: phone, role: role);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('تم إضافة العضو بنجاح'),
          backgroundColor: AppTheme.successColor,
        ));
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('حدث خطأ أثناء إضافة العضو'),
          backgroundColor: AppTheme.errorColor,
        ));
      }
    }
  }

  Future<void> _updateStaff(int id, {String? name, String? role}) async {
    try {
      await ref.read(staffProvider.notifier).updateStaff(id, name: name, role: role);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('تم تحديث بيانات العضو بنجاح'),
          backgroundColor: AppTheme.successColor,
        ));
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('حدث خطأ أثناء التحديث'),
          backgroundColor: AppTheme.errorColor,
        ));
      }
    }
  }
}
