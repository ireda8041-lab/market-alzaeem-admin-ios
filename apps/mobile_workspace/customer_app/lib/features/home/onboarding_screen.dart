import 'package:flutter/material.dart';
import 'package:core_package/core_package.dart';

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final PageController _controller = PageController();
  int _currentPage = 0;

  final List<_OnboardingPage> _pages = [
    _OnboardingPage(
      title: 'مرحباً بكم في\nماركت الزعيم',
      subtitle: 'متجرك المتكامل للخضروات الطازجة والمنتجات عالية الجودة واحتياجات الجملة.',
      icon: Icons.shopping_bag,
      color: AppTheme.primaryColor,
    ),
    _OnboardingPage(
      title: 'طلب سريع\nوسهل',
      subtitle: 'تصفح المنتجات وأضف للسلة واطلب في ثوانٍ. تتبع طلبك في الوقت الفعلي.',
      icon: Icons.rocket_launch,
      color: const Color(0xFF3B82F6),
    ),
    _OnboardingPage(
      title: 'حلول\nالجملة',
      subtitle: 'صاحب مؤسسة؟ احصل على أسعار الجملة، والائتمان، والطلبات بالجملة لشركتك.',
      icon: Icons.business,
      color: const Color(0xFF8B5CF6),
    ),
  ];

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _goToLogin() {
    Navigator.of(context).pushReplacementNamed('/login');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Column(children: [
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton(
              onPressed: _goToLogin,
              child: Text('تخطي', style: TextStyle(color: Colors.grey.shade500)),
            ),
          ),
          Expanded(
            child: PageView.builder(
              controller: _controller,
              itemCount: _pages.length,
              onPageChanged: (i) => setState(() => _currentPage = i),
              itemBuilder: (context, index) {
                final page = _pages[index];
                return Padding(
                  padding: const EdgeInsets.all(40),
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                    Container(
                      width: 160, height: 160,
                      decoration: BoxDecoration(shape: BoxShape.circle, color: page.color.withValues(alpha: 0.1)),
                      child: Icon(page.icon, size: 80, color: page.color),
                    ),
                    const SizedBox(height: 48),
                    Text(page.title, style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.bold, height: 1.3), textAlign: TextAlign.center),
                    const SizedBox(height: 16),
                    Text(page.subtitle, style: TextStyle(fontSize: 15, color: Colors.grey.shade600, height: 1.5), textAlign: TextAlign.center),
                  ]),
                );
              },
            ),
          ),
          Row(mainAxisAlignment: MainAxisAlignment.center, children: List.generate(_pages.length, (i) => AnimatedContainer(duration: const Duration(milliseconds: 300), margin: const EdgeInsets.symmetric(horizontal: 4), width: _currentPage == i ? 24 : 8, height: 8, decoration: BoxDecoration(color: _currentPage == i ? _pages[i].color : Colors.grey.shade300, borderRadius: BorderRadius.circular(4))))),
          Padding(
            padding: const EdgeInsets.all(32),
            child: SizedBox(width: double.infinity, child: ElevatedButton(
              onPressed: () => _currentPage < _pages.length - 1 ? _controller.nextPage(duration: const Duration(milliseconds: 300), curve: Curves.easeInOut) : _goToLogin(),
              style: ElevatedButton.styleFrom(backgroundColor: _pages[_currentPage].color),
              child: Text(_currentPage < _pages.length - 1 ? 'التالي' : 'ابدأ الآن', style: const TextStyle(fontSize: 16)),
            )),
          ),
        ]),
      ),
    );
  }
}

class _OnboardingPage {
  final String title, subtitle;
  final IconData icon;
  final Color color;
  const _OnboardingPage({required this.title, required this.subtitle, required this.icon, required this.color});
}
