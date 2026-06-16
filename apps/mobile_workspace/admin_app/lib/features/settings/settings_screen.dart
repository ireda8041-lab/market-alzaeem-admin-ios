import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import '../../providers.dart';
import '../../services/ringtone_service.dart';

class AdminSettingsScreen extends ConsumerWidget {
  const AdminSettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final soundEnabled = ref.watch(notificationSoundEnabledProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('الإعدادات'), centerTitle: true),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Column(
              children: [
                SwitchListTile(
                  title: const Text('رنة الإشعارات'),
                  subtitle: Text(soundEnabled ? 'مفعلة' : 'متوقفة', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                  secondary: Icon(soundEnabled ? Icons.volume_up : Icons.volume_off, color: AppTheme.primaryColor),
                  value: soundEnabled,
                  onChanged: (value) {
                    ref.read(notificationSoundEnabledProvider.notifier).state = value;
                    RingtoneService.setMuted(!value);
                  },
                  activeColor: AppTheme.primaryColor,
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.store, color: AppTheme.primaryColor),
                  title: const Text('اختيار الفرع'),
                  subtitle: Text('تحديد فرع لعرض طلباته', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => _selectBranch(context, ref),
                ),
                const Divider(height: 1, indent: 72),
                ListTile(
                  leading: const Icon(Icons.language, color: AppTheme.primaryColor),
                  title: const Text('اللغة'),
                  subtitle: Text('العربية', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('اللغة العربية هي اللغة المدعومة حالياً'), behavior: SnackBarBehavior.floating),
                    );
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.info_outline, color: AppTheme.primaryColor),
                  title: const Text('حول التطبيق'),
                  subtitle: Text('الإصدار 1.0.0 - لوحة إدارة ماركت الزعيم', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                ),
                const Divider(height: 1, indent: 72),
                ListTile(
                  leading: const Icon(Icons.storage, color: AppTheme.primaryColor),
                  title: const Text('مسح الذاكرة المؤقتة'),
                  subtitle: Text('حذف الصور والبيانات المخزنة مؤقتاً', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                  onTap: () async {
                    try {
                      await DefaultCacheManager().emptyCache();
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('تم مسح الذاكرة المؤقتة'), behavior: SnackBarBehavior.floating),
                        );
                      }
                    } catch (_) {
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('فشل مسح الذاكرة المؤقتة'), behavior: SnackBarBehavior.floating),
                        );
                      }
                    }
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          SizedBox(
            height: 52,
            child: OutlinedButton.icon(
              onPressed: () => _logout(context, ref),
              icon: const Icon(Icons.logout, color: Colors.red),
              label: const Text('تسجيل الخروج', style: TextStyle(color: Colors.red)),
              style: OutlinedButton.styleFrom(
                side: const BorderSide(color: Colors.red),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _selectBranch(BuildContext context, WidgetRef ref) {
    showModalBottomSheet(
      context: context,
      builder: (ctx) => Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          ListTile(
            title: const Text('جميع الفروع'),
            leading: const Icon(Icons.all_inclusive),
            onTap: () {
              ref.read(selectedBranchIdProvider.notifier).state = null;
              Navigator.pop(ctx);
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('تم اختيار جميع الفروع'), behavior: SnackBarBehavior.floating),
              );
            },
          ),
          const Divider(height: 1),
          Container(
            padding: const EdgeInsets.all(16),
            child: TextField(
              decoration: const InputDecoration(
                labelText: 'أدخل رقم الفرع',
                prefixIcon: Icon(Icons.store),
              ),
              keyboardType: TextInputType.number,
              onSubmitted: (v) {
                final id = int.tryParse(v);
                if (id != null) {
                  ref.read(selectedBranchIdProvider.notifier).state = id;
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('تم اختيار الفرع رقم $id'), behavior: SnackBarBehavior.floating),
                  );
                }
              },
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _logout(BuildContext context, WidgetRef ref) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('تسجيل الخروج'),
        content: const Text('هل أنت متأكد من تسجيل الخروج؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('تسجيل الخروج', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirm != true) return;
    await ref.read(authServiceProvider).logout();
    if (!context.mounted) return;
    Navigator.of(context).pushNamedAndRemoveUntil('/login', (route) => false);
  }
}
