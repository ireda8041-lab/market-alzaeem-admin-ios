import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import '../../l10n/app_localizations.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = ref.watch(localeProvider);
    final loc = AppLocalizations(locale.locale);

    return Scaffold(
      appBar: AppBar(title: Text(loc.settings), centerTitle: true),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Column(
              children: [
                SwitchListTile(
                  secondary: const Icon(Icons.language, color: AppTheme.primaryColor),
                  title: Text(loc.language),
                  subtitle: Text(locale.code == 'ar' ? loc.arabic : loc.english, style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                  value: locale.code == 'ar',
                  onChanged: (_) {
                    final newLocale = locale.code == 'ar' ? AppLocale.english : AppLocale.arabic;
                    ref.read(localeProvider.notifier).state = newLocale;
                    LocaleHelper.setLocale(newLocale.code);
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
                  leading: const Icon(Icons.notifications, color: AppTheme.primaryColor),
                  title: const Text('الإشعارات'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.pushNamed(context, '/notifications'),
                ),
                const Divider(height: 1, indent: 72),
                ListTile(
                  leading: const Icon(Icons.location_on_outlined, color: AppTheme.primaryColor),
                  title: const Text('عناويني'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.pushNamed(context, '/address'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Column(
              children: [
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
          const SizedBox(height: 12),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.info_outline, color: AppTheme.primaryColor),
                  title: const Text('حول التطبيق'),
                  subtitle: Text('الإصدار 1.0.0', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                ),
                const Divider(height: 1, indent: 72),
                ListTile(
                  leading: const Icon(Icons.verified_outlined, color: AppTheme.primaryColor),
                  title: const Text('التراخيص'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.pushNamed(context, '/licenses'),
                ),
                const Divider(height: 1, indent: 72),
                ListTile(
                  leading: const Icon(Icons.description_outlined, color: AppTheme.primaryColor),
                  title: const Text('الشروط والأحكام'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.pushNamed(context, '/terms'),
                ),
                const Divider(height: 1, indent: 72),
                ListTile(
                  leading: const Icon(Icons.assignment_return_outlined, color: AppTheme.primaryColor),
                  title: const Text('سياسة الإرجاع'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.pushNamed(context, '/return-policy'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
