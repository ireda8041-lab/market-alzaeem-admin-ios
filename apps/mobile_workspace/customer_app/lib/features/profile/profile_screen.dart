import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import '../address/address_screen.dart';
import 'change_password_screen.dart';

final _walletTierProvider = FutureProvider.autoDispose<String?>((ref) async {
  try {
    final wallet = await ref.read(walletServiceProvider).getWallet();
    return wallet.tier;
  } catch (_) {
    return null;
  }
});

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  User? _user;
  int _addressCount = 0;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final profile = await ref.read(profileServiceProvider).getProfile();
      final addresses = await ref.read(addressServiceProvider).getAddresses();
      if (mounted) setState(() { _user = profile; _addressCount = addresses.length; _loading = false; });
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'فشل تحميل الملف الشخصي';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      final loggedIn = await AuthStorage.isLoggedIn();
      if (!loggedIn && mounted) {
        Navigator.of(context).pushNamedAndRemoveUntil('/login', (_) => false);
        return;
      }
      setState(() { _loading = false; _error = errorMessage; });
    }
  }

  Future<void> _changePassword() async {
    await Navigator.push(context, MaterialPageRoute(builder: (_) => const ChangePasswordScreen()));
  }

  Future<void> _logout() async {
    await ref.read(authServiceProvider).logout();
    if (!mounted) return;
    Navigator.of(context).pushNamedAndRemoveUntil('/login', (_) => false);
  }

  Color _tierColor(String tier) {
    switch (tier) {
      case 'SILVER': return Colors.grey;
      case 'GOLD': return Colors.amber;
      case 'PLATINUM': return Colors.purple;
      default: return Colors.brown;
    }
  }

  IconData _tierIcon(String tier) {
    switch (tier) {
      case 'SILVER': return Icons.emoji_events;
      case 'GOLD': return Icons.star;
      case 'PLATINUM': return Icons.diamond;
      default: return Icons.shield;
    }
  }

  Widget _buildShimmerProfile() {
    return ShimmerLoading(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(children: [
          Center(child: ShimmerItem(width: 80, height: 80, borderRadius: 40)),
          const SizedBox(height: 12),
          Center(child: ShimmerItem(width: 120, height: 20)),
          const SizedBox(height: 8),
          Center(child: ShimmerItem(width: 100, height: 14)),
          const SizedBox(height: 24),
          Card(
            child: Column(
              children: List.generate(11, (_) => const ShimmerListTile()),
            ),
          ),
        ]),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('حسابي')),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_loading) return _buildShimmerProfile();
    if (_error != null) {
      return ErrorState(message: _error!, onRetry: () {
        setState(() { _loading = true; _error = null; });
        _load();
      });
    }
    final tierAsync = ref.watch(_walletTierProvider);

    return RefreshIndicator(
      onRefresh: _load,
      child: SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(20),
      child: Column(children: [
        Stack(
          children: [
            CircleAvatar(
              radius: 40,
              backgroundColor: AppTheme.primaryColor,
              child: Text(
                (_user?.name.isNotEmpty == true ? _user!.name.characters.first : '?'),
                style: const TextStyle(fontSize: 32, color: Colors.white),
              ),
            ),
            if (tierAsync.valueOrNull != null && tierAsync.valueOrNull != 'BRONZE')
              Positioned(
                bottom: 0, right: 0,
                child: Container(
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(
                    color: _tierColor(tierAsync.valueOrNull!),
                    shape: BoxShape.circle,
                    border: Border.all(color: Colors.white, width: 2),
                  ),
                  child: Icon(_tierIcon(tierAsync.valueOrNull!), size: 16, color: Colors.white),
                ),
              ),
          ],
        ),
        const SizedBox(height: 12),
        Text(_user?.name ?? '', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
        Text(_user?.phone ?? '', style: TextStyle(color: Colors.grey.shade600)),
        const SizedBox(height: 4),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (_user?.isB2B == true)
              Container(
                margin: const EdgeInsets.symmetric(horizontal: 4),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                decoration: BoxDecoration(color: AppTheme.primaryLight, borderRadius: BorderRadius.circular(12)),
                child: const Text('حساب تجاري B2B', style: TextStyle(color: Color(0xFF059669), fontWeight: FontWeight.w600, fontSize: 12)),
              ),
            if (tierAsync.valueOrNull != null)
              tierAsync.when(
                data: (tier) {
                  if (tier == null) return const SizedBox.shrink();
                  final tc = _tierColor(tier);
                  return Container(
                    margin: const EdgeInsets.symmetric(horizontal: 4),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                    decoration: BoxDecoration(color: tc.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(12)),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      Icon(_tierIcon(tier), size: 14, color: tc),
                      const SizedBox(width: 4),
                      Text(
                        const {'BRONZE': 'عميل برونزي', 'SILVER': 'عميل فضي', 'GOLD': 'عميل ذهبي', 'PLATINUM': 'عميل بلاتيني'}[tier] ?? tier,
                        style: TextStyle(color: tc, fontWeight: FontWeight.w600, fontSize: 12),
                      ),
                    ]),
                  );
                },
                loading: () => const SizedBox.shrink(),
                error: (_, __) => const SizedBox.shrink(),
              ),
          ],
        ),
        const SizedBox(height: 24),
        Card(
          child: Column(children: [
            _Tile(icon: Icons.account_balance_wallet, title: 'المحفظة وبرنامج الولاء', onTap: () => Navigator.pushNamed(context, '/wallet').then((_) => _load())),
            _Tile(icon: Icons.edit, title: 'تعديل الملف الشخصي', onTap: () => Navigator.pushNamed(context, '/edit-profile').then((_) => _load())),
            _Tile(icon: Icons.settings, title: 'الإعدادات', onTap: () => Navigator.pushNamed(context, '/settings')),
            _Tile(icon: Icons.lock_outline, title: 'تغيير كلمة المرور', onTap: _changePassword),
            _Tile(icon: Icons.location_on_outlined, title: 'عناويني ($_addressCount)', onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AddressScreen())).then((_) => _load())),
            _Tile(icon: Icons.receipt_long_outlined, title: 'طلباتي', onTap: () => Navigator.pushNamed(context, '/orders')),
            _Tile(icon: Icons.favorite_outline, title: 'المفضلة', onTap: () => Navigator.pushNamed(context, '/wishlist')),
            _Tile(icon: Icons.replay, title: 'إعادة طلب سابق', onTap: () => Navigator.pushNamed(context, '/reorder')),
            if (_user?.isB2B == true) _Tile(icon: Icons.description, title: 'طلب عرض سعر', onTap: () => Navigator.pushNamed(context, '/quotation')),
            _Tile(icon: Icons.notifications_outlined, title: 'الإشعارات', onTap: () => Navigator.pushNamed(context, '/notifications')),
            if (_user?.isB2B == true) _Tile(icon: Icons.business_outlined, title: 'حالة طلب B2B', onTap: () => Navigator.pushNamed(context, '/b2b-status')),
            if (_user?.isB2B != true) _Tile(icon: Icons.business, title: 'تقديم طلب B2B', onTap: () => Navigator.pushNamed(context, '/b2b-apply')),
            _Tile(icon: Icons.support_agent, title: 'الدعم الفني', onTap: () => Navigator.pushNamed(context, '/support')),
            _Tile(icon: Icons.description_outlined, title: 'الشروط والأحكام', onTap: () => Navigator.pushNamed(context, '/terms')),
            _Tile(icon: Icons.assignment_return_outlined, title: 'سياسة الإرجاع', onTap: () => Navigator.pushNamed(context, '/return-policy')),
            _Tile(icon: Icons.verified_outlined, title: 'التراخيص', onTap: () => Navigator.pushNamed(context, '/licenses')),
            _Tile(icon: Icons.logout, title: 'تسجيل الخروج', onTap: _logout, isDestructive: true),
          ]),
        ),
      ]),
      ),
    );
  }
}

class _Tile extends StatelessWidget {
  final IconData icon;
  final String title;
  final VoidCallback? onTap;
  final bool isDestructive;

  const _Tile({required this.icon, required this.title, this.onTap, this.isDestructive = false});

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(icon, color: isDestructive ? Colors.red : AppTheme.primaryColor),
      title: Text(title, style: TextStyle(color: isDestructive ? Colors.red : null, fontSize: 15)),
      trailing: const Icon(Icons.chevron_right),
      onTap: onTap,
    );
  }
}
