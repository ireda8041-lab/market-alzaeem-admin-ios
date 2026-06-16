import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:core_package/core_package.dart';

class SupportScreen extends ConsumerStatefulWidget {
  const SupportScreen({super.key});

  @override
  ConsumerState<SupportScreen> createState() => _SupportScreenState();
}

class _SupportScreenState extends ConsumerState<SupportScreen> {
  String? _phone;
  String? _whatsapp;
  String? _email;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadSettings();
  }

  Future<void> _loadSettings() async {
    try {
      final client = ref.read(apiClientProvider);
      final res = await client.get('/api/settings');
      if (res.data['success'] == true) {
        final s = res.data['data']['settings'] as Map<String, dynamic>;
        if (mounted) {
          setState(() {
            _phone = s['supportPhone']?.toString();
            _whatsapp = s['supportWhatsapp']?.toString();
            _email = s['supportEmail']?.toString();
            _loading = false;
          });
        }
        return;
      }
    } catch (_) {
      if (!mounted) return;
      setState(() => _loading = false);
      return;
    }
    if (!mounted) { setState(() => _loading = false); }
  }

  Future<void> _launchUrl(String url) async {
    try {
      final uri = Uri.parse(url);
      if (await canLaunchUrl(uri)) {
        await launchUrl(uri);
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('الدعم الفني')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => Navigator.pushNamed(context, '/create-ticket'),
        icon: const Icon(Icons.add),
        label: const Text('تذكرة جديدة'),
        backgroundColor: AppTheme.primaryColor,
        foregroundColor: Colors.white,
      ),
      body: _loading
        ? const Center(child: CircularProgressIndicator())
        : RefreshIndicator(
        onRefresh: _loadSettings,
        child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.phone, color: Colors.green),
                  title: const Text('اتصل بنا'),
                  subtitle: Text(_phone ?? 'لا توجد بيانات اتصال متاحة'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: _phone != null ? () => _launchUrl('tel:${_phone!.replaceAll(RegExp(r'\s+'), '')}') : null,
                ),
                const Divider(height: 1),
                ListTile(
                  leading: Icon(Icons.message, color: Colors.green),
                  title: const Text('واتساب'),
                  subtitle: Text(_whatsapp ?? 'لا توجد بيانات اتصال متاحة'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: _whatsapp != null ? () => _launchUrl('https://wa.me/${_whatsapp!.replaceAll(RegExp(r'[\s+]'), '')}') : null,
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.email, color: Colors.blue),
                  title: const Text('البريد الإلكتروني'),
                  subtitle: Text(_email ?? 'لا توجد بيانات اتصال متاحة'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: _email != null ? () => _launchUrl('mailto:$_email') : null,
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('الأسئلة الشائعة', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 12),
                  // Static FAQ content — rarely changes, fetched from API only when needed
                  _FaqItem('كيف يمكنني تتبع طلبي؟', 'يمكنك تتبع طلبك من خلال قسم "طلباتي" في التطبيق، حيث ستظهر حالة الطلب خطوة بخطوة.'),
                  _FaqItem('ما هي أوقات التوصيل؟', 'أوقات التوصيل من الساعة 8 صباحاً حتى 11 مساءً، طوال أيام الأسبوع.'),
                  _FaqItem('هل يمكنني تغيير عنوان التوصيل؟', 'نعم، يمكنك تغيير عنوان التوصيل قبل تأكيد الطلب من خلال صفحة الدفع.'),
                  _FaqItem('كيف يمكنني إرجاع منتج؟', 'يرجى التواصل مع خدمة العملاء خلال 24 ساعة من استلام الطلب لترتيب عملية الإرجاع.'),
                ],
              ),
            ),
          ),
        ],
        ),
      ),
    );
  }
}

class _FaqItem extends StatefulWidget {
  final String question;
  final String answer;

  const _FaqItem(this.question, this.answer);

  @override
  State<_FaqItem> createState() => _FaqItemState();
}

class _FaqItemState extends State<_FaqItem> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        InkWell(
          onTap: () => setState(() => _expanded = !_expanded),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: Row(
              children: [
                Expanded(child: Text(widget.question, style: const TextStyle(fontWeight: FontWeight.w500))),
                Icon(_expanded ? Icons.expand_less : Icons.expand_more, color: Colors.grey),
              ],
            ),
          ),
        ),
        if (_expanded) Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Text(widget.answer, style: TextStyle(color: Colors.grey.shade600, height: 1.5)),
        ),
        const Divider(height: 1),
      ],
    );
  }
}
