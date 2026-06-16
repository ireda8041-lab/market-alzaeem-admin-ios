import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:share_plus/share_plus.dart' show Share;
import 'package:intl/intl.dart';

final walletProvider = FutureProvider.autoDispose<Wallet>((ref) {
  return ref.watch(walletServiceProvider).getWallet();
});

class WalletScreen extends ConsumerStatefulWidget {
  const WalletScreen({super.key});

  @override
  ConsumerState<WalletScreen> createState() => _WalletScreenState();
}

class _WalletScreenState extends ConsumerState<WalletScreen> {
  final _codeController = TextEditingController();
  bool _applying = false;

  List<WalletTransaction> _transactions = [];
  bool _txLoading = true;
  bool _txLoadingMore = false;
  String? _txError;
  int _currentPage = 1;
  bool _hasMore = true;

  String _referralCode = '';
  String? _referralRewards;
  List<Map<String, dynamic>> _referralList = [];

  @override
  void initState() {
    super.initState();
    _loadTransactions(reset: true);
    _loadReferralData();
  }

  @override
  void dispose() {
    _codeController.dispose();
    super.dispose();
  }

  Future<void> _loadReferralData() async {
    try {
      final ws = ref.read(walletServiceProvider);
      _referralCode = await ws.getReferralCode();
      final client = ref.read(apiClientProvider);
      final res = await client.get('/api/referral/rewards');
      if (res.data['success'] == true) {
        final data = res.data['data'];
        _referralRewards = data['totalRewards']?.toString() ?? '0';
        if (data['rewards'] is List) {
          _referralList = (data['rewards'] as List).map((e) => e as Map<String, dynamic>).toList();
        }
      }
    } catch (_) {}
    if (mounted) setState(() {});
  }

  Future<void> _loadTransactions({bool reset = false}) async {
    if (reset) {
      _currentPage = 1;
      _hasMore = true;
      _txError = null;
    }
    if (!mounted) return;
    setState(() {
      if (reset) {
        _txLoading = true;
        _transactions = [];
      } else {
        _txLoadingMore = true;
      }
    });
    try {
      final list = await ref.read(walletServiceProvider).getTransactions(page: _currentPage, limit: 20);
      if (!mounted) return;
      setState(() {
        if (reset) {
          _transactions = list;
        } else {
          _transactions.addAll(list);
        }
        _hasMore = list.length >= 20;
        _txLoading = false;
        _txLoadingMore = false;
        _txError = null;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _txLoading = false;
        _txLoadingMore = false;
        _txError = e.toString();
      });
    }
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

  String _nextTierKey(String tier) {
    switch (tier) {
      case 'BRONZE': return 'SILVER';
      case 'SILVER': return 'GOLD';
      case 'GOLD': return 'PLATINUM';
      default: return '';
    }
  }

  String _nextTierLabel(String tier) {
    switch (tier) {
      case 'BRONZE': return 'فضي';
      case 'SILVER': return 'ذهبي';
      case 'GOLD': return 'بلاتيني';
      default: return '';
    }
  }

  List<String> _tierBenefits(String tier) {
    switch (tier) {
      case 'BRONZE':
        return ['نقاط ضعف الشراء', 'لا يوجد كاش باك', 'عروض أساسية'];
      case 'SILVER':
        return ['1.5x نقاط الشراء', 'كاش باك 2%', 'خيارات شحن أسرع'];
      case 'GOLD':
        return ['2x نقاط الشراء', 'كاش باك 5%', 'شحن مجاني', 'عروض حصرية'];
      case 'PLATINUM':
        return ['3x نقاط الشراء', 'كاش باك 10%', 'شحن مجاني فائق السرعة', 'دعم فني مخصص', 'هدايا العضوية'];
      default:
        return [];
    }
  }

  double _tierProgress(Wallet wallet) {
    const thresholds = <String, int>{'BRONZE': 0, 'SILVER': 500, 'GOLD': 2000, 'PLATINUM': 5000};
    final nextKey = _nextTierKey(wallet.tier);
    if (nextKey.isEmpty) return 1.0;
    final currentThreshold = thresholds[wallet.tier] ?? 0;
    final nextThreshold = thresholds[nextKey] ?? 500;
    final progress = (wallet.lifetimePoints - currentThreshold) / (nextThreshold - currentThreshold);
    return progress.clamp(0.0, 1.0);
  }

  int _pointsToNextTier(Wallet wallet) {
    const thresholds = <String, int>{'BRONZE': 0, 'SILVER': 500, 'GOLD': 2000, 'PLATINUM': 5000};
    final nextKey = _nextTierKey(wallet.tier);
    if (nextKey.isEmpty) return 0;
    final nextThreshold = thresholds[nextKey] ?? 500;
    return (nextThreshold - wallet.lifetimePoints).clamp(0, 999999);
  }

  Future<void> _shareReferralCode() async {
    if (_referralCode.isEmpty) return;
    final message = 'تسوق من ماركت الزعيم واستخدم كود الإحالة الخاص بي: $_referralCode\nاحصل على خصم على أول طلب!';
    try {
      await Share.share(message);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('فشل المشاركة'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }

  double _cashbackThisMonth(Wallet wallet) {
    const currentMonth = '2026-05';
    double total = 0;
    for (final tx in _transactions) {
      if (tx.type == 'ORDER_CASHBACK' && tx.createdAt.startsWith(currentMonth)) {
        total += tx.amount;
      }
    }
    return total;
  }

  @override
  Widget build(BuildContext context) {
    final walletAsync = ref.watch(walletProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('المحفظة وبرنامج الولاء')),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(walletProvider);
          _loadTransactions(reset: true);
          _loadReferralData();
        },
        child: walletAsync.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => ErrorState(
            message: 'خطأ في تحميل المحفظة',
            onRetry: () => ref.invalidate(walletProvider),
          ),
          data: (wallet) => SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                _buildTierCard(wallet, theme),
                const SizedBox(height: 12),
                _buildPointsCashbackCard(wallet, theme),
                const SizedBox(height: 12),
                _buildTierBenefits(wallet, theme),
                const SizedBox(height: 12),
                _buildReferralCard(theme),
                if (_referralList.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  _buildReferralRewardsList(theme),
                ],
                const SizedBox(height: 12),
                _buildTransactionsSection(theme),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildTierCard(Wallet wallet, ThemeData theme) {
    final tc = _tierColor(wallet.tier);
    return Card(
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(16),
          gradient: LinearGradient(
            colors: [tc.withValues(alpha: 0.08), tc.withValues(alpha: 0.02)],
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
          ),
        ),
        padding: const EdgeInsets.all(20),
        child: Column(children: [
          Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            Icon(_tierIcon(wallet.tier), color: tc, size: 28),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              decoration: BoxDecoration(color: tc.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(20)),
              child: Text(wallet.tierLabel, style: TextStyle(color: tc, fontWeight: FontWeight.bold, fontSize: 18)),
            ),
            const SizedBox(width: 4),
            Icon(Icons.verified, color: tc, size: 20),
          ]),
          const SizedBox(height: 16),
          Text('${wallet.balance.toStringAsFixed(2)} ج.م', style: const TextStyle(fontSize: 32, fontWeight: FontWeight.bold)),
          Text('الرصيد الحالي', style: TextStyle(color: Colors.grey.shade500, fontSize: 13)),
          const Divider(height: 24),
          Row(mainAxisAlignment: MainAxisAlignment.spaceAround, children: [
            Column(children: [
              Text('${wallet.points}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.orange)),
              Text('النقاط', style: TextStyle(color: Colors.grey.shade500, fontSize: 12)),
            ]),
            Column(children: [
              Text('${wallet.lifetimePoints}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              Text('نقاط مدى الحياة', style: TextStyle(color: Colors.grey.shade500, fontSize: 12)),
            ]),
          ]),
          if (_nextTierKey(wallet.tier).isNotEmpty) ...[
            const SizedBox(height: 16),
            Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Text('التقدم نحو المستوى ${_nextTierLabel(wallet.tier)}', style: const TextStyle(fontSize: 13, color: Colors.grey)),
                const Spacer(),
                Text('${_pointsToNextTier(wallet)} نقطة متبقية', style: TextStyle(fontSize: 12, color: _tierColor(_nextTierKey(wallet.tier)), fontWeight: FontWeight.w600)),
              ]),
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: BorderRadius.circular(6),
                child: LinearProgressIndicator(
                  value: _tierProgress(wallet),
                  minHeight: 10,
                  backgroundColor: Colors.grey.shade200,
                  valueColor: AlwaysStoppedAnimation(_tierColor(_nextTierKey(wallet.tier))),
                ),
              ),
              if (wallet.tier != 'BRONZE') ...[
                const SizedBox(height: 4),
                Text('${NumberFormat('#,###', 'en_US').format(wallet.lifetimePoints)} نقطة من ${NumberFormat('#,###', 'en_US').format(wallet.tier == 'SILVER' ? 2000 : 5000)}', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
              ],
            ]),
          ],
        ]),
      ),
    );
  }

  Widget _buildPointsCashbackCard(Wallet wallet, ThemeData theme) {
    final cashback = _cashbackThisMonth(wallet);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(mainAxisAlignment: MainAxisAlignment.spaceAround, children: [
          Column(children: [
            Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.green.shade50, borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.monetization_on, color: Colors.green, size: 24)),
            const SizedBox(height: 8),
            Text('${cashback.toStringAsFixed(2)} ج.م', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.green)),
            Text('كاش باك هذا الشهر', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
          ]),
          Column(children: [
            Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.orange.shade50, borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.star, color: Colors.orange, size: 24)),
            const SizedBox(height: 8),
            Text('${wallet.points}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.orange)),
            Text('النقاط المتاحة', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
          ]),
        ]),
      ),
    );
  }

  Widget _buildTierBenefits(Wallet wallet, ThemeData theme) {
    final benefits = _tierBenefits(wallet.tier);
    final allTiers = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'];
    final currentIdx = allTiers.indexOf(wallet.tier);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.amber.shade50, borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.card_giftcard, color: Colors.amber, size: 20)),
            const SizedBox(width: 12),
            const Text('مميزات المستوى', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ]),
          const SizedBox(height: 12),
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: allTiers.map((t) {
            final idx = allTiers.indexOf(t);
            final isUnlocked = idx <= currentIdx;
            final tc = _tierColor(t);
            return Column(mainAxisSize: MainAxisSize.min, children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: isUnlocked ? tc.withValues(alpha: 0.15) : Colors.grey.shade100,
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  t == 'SILVER' ? Icons.emoji_events : t == 'GOLD' ? Icons.star : t == 'PLATINUM' ? Icons.diamond : Icons.shield,
                  size: 20,
                  color: isUnlocked ? tc : Colors.grey.shade400,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                const {'BRONZE': 'برونزي', 'SILVER': 'فضي', 'GOLD': 'ذهبي', 'PLATINUM': 'بلاتيني'}[t] ?? t,
                style: TextStyle(fontSize: 9, color: isUnlocked ? tc : Colors.grey.shade400, fontWeight: isUnlocked ? FontWeight.bold : FontWeight.normal),
              ),
            ]);
          }).toList()),
          if (benefits.isNotEmpty) ...[
            const Divider(height: 20),
            ...benefits.map((b) => Padding(
              padding: const EdgeInsets.symmetric(vertical: 3),
              child: Row(children: [
                Icon(Icons.check_circle, size: 16, color: Colors.green.shade600),
                const SizedBox(width: 8),
                Text(b, style: const TextStyle(fontSize: 13)),
              ]),
            )),
          ],
        ]),
      ),
    );
  }

  Widget _buildReferralCard(ThemeData theme) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.purple.shade50, borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.person_add, color: Colors.purple, size: 20)),
            const SizedBox(width: 12),
            const Text('كود الإحالة', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            if (_referralRewards != null) ...[
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(color: Colors.purple.shade50, borderRadius: BorderRadius.circular(12)),
                child: Text('مكافآتي: $_referralRewards ج.م', style: TextStyle(fontSize: 12, color: Colors.purple.shade700, fontWeight: FontWeight.bold)),
              ),
            ],
          ]),
          const SizedBox(height: 12),
          if (_referralCode.isNotEmpty)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              decoration: BoxDecoration(
                color: Colors.grey.shade50,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.grey.shade200),
              ),
              child: Row(children: [
                Text(_referralCode, style: const TextStyle(fontSize: 20, fontFamily: 'monospace', letterSpacing: 3, fontWeight: FontWeight.bold)),
                const Spacer(),
                IconButton(
                  icon: const Icon(Icons.copy, size: 20),
                  tooltip: 'نسخ الكود',
                  onPressed: () {
                    Clipboard.setData(ClipboardData(text: _referralCode));
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم نسخ الكود'), behavior: SnackBarBehavior.floating, duration: Duration(seconds: 1)));
                  },
                ),
                IconButton(
                  icon: const Icon(Icons.share, size: 20, color: Colors.green),
                  tooltip: 'مشاركة الكود',
                  onPressed: _shareReferralCode,
                ),
              ]),
            )
          else
            const Text('جارٍ تحميل كود الإحالة...', style: TextStyle(color: Colors.grey)),
          const SizedBox(height: 12),
          Row(children: [
            Expanded(child: TextField(controller: _codeController, decoration: const InputDecoration(labelText: 'أدخل رمز الإحالة', border: OutlineInputBorder(), isDense: true))),
            const SizedBox(width: 8),
            ElevatedButton(
              onPressed: _applying ? null : () async {
                setState(() => _applying = true);
                try {
                  await ref.read(walletServiceProvider).applyReferralCode(_codeController.text);
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم تطبيق رمز الإحالة'), backgroundColor: AppTheme.successColor));
                    _codeController.clear();
                    ref.invalidate(walletProvider);
                    _loadReferralData();
                    _loadTransactions(reset: true);
                  }
                } catch (e) {
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e'), backgroundColor: Colors.red));
                  }
                }
                setState(() => _applying = false);
              },
              child: Text(_applying ? '...' : 'تطبيق'),
            ),
          ]),
        ]),
      ),
    );
  }

  Widget _buildReferralRewardsList(ThemeData theme) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.teal.shade50, borderRadius: BorderRadius.circular(8)),
              child: Icon(Icons.card_giftcard, color: Colors.teal, size: 20)),
            const SizedBox(width: 12),
            const Text('مكافآت الإحالة', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          ]),
          const SizedBox(height: 12),
          ..._referralList.map((r) => ListTile(
            dense: true,
            contentPadding: EdgeInsets.zero,
            leading: CircleAvatar(radius: 16, backgroundColor: Colors.green.shade50,
              child: const Icon(Icons.person, size: 16, color: Colors.green)),
            title: Text(r['referredUser']?['name'] as String? ?? 'مستخدم', style: const TextStyle(fontSize: 13)),
            subtitle: Text(r['createdAt'] as String? ?? '', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
            trailing: Text('+${(r['reward'] as num?)?.toStringAsFixed(2) ?? '0'} ج.م', style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.green)),
          )),
        ]),
      ),
    );
  }

  Widget _buildTransactionsSection(ThemeData theme) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Row(children: [
            Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.blue.shade50, borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.history, color: Colors.blue, size: 20)),
            const SizedBox(width: 12),
            const Text('سجل النقاط والمعاملات', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          ]),
        ),
        if (_txLoading)
          ...[const ShimmerListTile(), const ShimmerListTile(), const ShimmerListTile()]
        else if (_txError != null)
          Card(child: Padding(
            padding: const EdgeInsets.all(16),
            child: ErrorState(message: 'خطأ في تحميل المعاملات', onRetry: () => _loadTransactions(reset: true)),
          ))
        else if (_transactions.isEmpty)
          Card(child: Padding(
            padding: const EdgeInsets.all(32),
            child: const EmptyState(icon: Icons.receipt_long_outlined, title: 'لا توجد معاملات', subtitle: 'ستظهر هنا معاملات المحفظة'),
          ))
        else ...[
          Card(child: Column(children: [
            ..._transactions.map((t) => ListTile(
              dense: true,
              leading: CircleAvatar(
                radius: 18,
                backgroundColor: t.amount > 0 || t.points > 0 ? Colors.green.shade50 : Colors.red.shade50,
                child: Icon(
                  t.type == 'ORDER_CASHBACK' ? Icons.wallet : t.type == 'REFERRAL_REWARD' ? Icons.person_add : t.type == 'POINTS_REDEEM' ? Icons.remove_circle : Icons.swap_horiz,
                  size: 18,
                  color: t.amount > 0 || t.points > 0 ? Colors.green : Colors.red,
                ),
              ),
              title: Text(t.typeLabel, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500)),
              subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                if (t.description != null && t.description!.isNotEmpty)
                  Text(t.description!, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                Text(_formatDate(t.createdAt), style: TextStyle(fontSize: 10, color: Colors.grey.shade400)),
              ]),
              trailing: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  if (t.amount != 0) Text('${t.amount > 0 ? "+" : ""}${t.amount.toStringAsFixed(2)} ج.م',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: t.amount > 0 ? Colors.green : Colors.red)),
                  if (t.points != 0) Text('${t.points > 0 ? "+" : ""}${t.points} نقطة',
                    style: TextStyle(fontWeight: FontWeight.w600, fontSize: 11, color: t.points > 0 ? Colors.orange : Colors.red)),
                ],
              ),
            )),
          ])),
          if (_hasMore)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Center(
                child: _txLoadingMore
                    ? const Padding(padding: EdgeInsets.all(16), child: SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2)))
                    : TextButton(onPressed: () { _currentPage++; _loadTransactions(); }, child: const Text('عرض المزيد')),
              ),
            ),
        ],
      ],
    );
  }

  String _formatDate(String dateStr) {
    try {
      final dt = DateTime.parse(dateStr);
      final diff = DateTime.now().difference(dt);
      if (diff.inMinutes < 1) return 'الآن';
      if (diff.inHours < 1) return 'قبل ${diff.inMinutes} دقيقة';
      if (diff.inDays < 1) return 'قبل ${diff.inHours} ساعة';
      if (diff.inDays < 30) return 'قبل ${diff.inDays} يوم';
      return DateFormat('d MMM yyyy', 'ar').format(dt);
    } catch (_) {
      return dateStr;
    }
  }
}
