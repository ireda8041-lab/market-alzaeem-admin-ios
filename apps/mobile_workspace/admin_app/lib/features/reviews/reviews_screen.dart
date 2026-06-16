import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:intl/intl.dart';
import '../../providers.dart';
import '../../services/admin_review_service.dart';

class ReviewsScreen extends ConsumerStatefulWidget {
  const ReviewsScreen({super.key});

  @override
  ConsumerState<ReviewsScreen> createState() => _ReviewsScreenState();
}

class _ReviewsScreenState extends ConsumerState<ReviewsScreen> {
  final _searchCtrl = TextEditingController();
  final _scrollController = ScrollController();
  List<AdminReview> _reviews = [];
  ReviewStats? _stats;
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;
  int _page = 1;
  int _totalPages = 1;
  int _currentTab = 0;
  int? _ratingFilter;

  @override
  void initState() {
    super.initState();
    _load();
    _loadStats();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  bool get _hasMore => _page < _totalPages;

  String? get _statusFilter {
    switch (_currentTab) {
      case 0: return null;
      case 1: return 'PENDING';
      case 2: return 'REJECTED';
      default: return null;
    }
  }

  void _onScroll() {
    if (_scrollController.hasClients &&
        _scrollController.position.pixels >= _scrollController.position.maxScrollExtent - 200 &&
        _hasMore && !_loadingMore) {
      _loadMore();
    }
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; _page = 1; _reviews = []; });
    try {
      final result = await ref.read(adminReviewServiceProvider).getReviews(
        page: 1,
        limit: 20,
        search: _searchCtrl.text.isEmpty ? null : _searchCtrl.text,
        status: _statusFilter,
        minRating: _ratingFilter != null ? _ratingFilter!.toDouble() : null,
        maxRating: _ratingFilter != null ? _ratingFilter!.toDouble() : null,
      );
      if (!mounted) return;
      setState(() {
        _reviews = result.reviews;
        _totalPages = result.totalPages;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'تعذر تحميل المراجعات';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      setState(() { _error = errorMessage; _loading = false; });
    }
  }

  Future<void> _loadMore() async {
    if (_loadingMore || !_hasMore) return;
    setState(() => _loadingMore = true);
    try {
      final nextPage = _page + 1;
      final result = await ref.read(adminReviewServiceProvider).getReviews(
        page: nextPage,
        limit: 20,
        search: _searchCtrl.text.isEmpty ? null : _searchCtrl.text,
        status: _statusFilter,
        minRating: _ratingFilter != null ? _ratingFilter!.toDouble() : null,
        maxRating: _ratingFilter != null ? _ratingFilter!.toDouble() : null,
      );
      if (!mounted) return;
      setState(() {
        _reviews.addAll(result.reviews);
        _page = nextPage;
        _totalPages = result.totalPages;
        _loadingMore = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loadingMore = false);
    }
  }

  Future<void> _loadStats() async {
    try {
      final stats = await ref.read(adminReviewServiceProvider).getReviewStats();
      if (!mounted) return;
      setState(() => _stats = stats);
    } catch (_) {}
  }

  Future<void> _approveReview(AdminReview review) async {
    try {
      await ref.read(adminReviewServiceProvider).approveReview(review.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تم قبول المراجعة'), backgroundColor: AppTheme.successColor),
      );
      _load();
      _loadStats();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('فشل قبول المراجعة'), backgroundColor: AppTheme.errorColor),
      );
    }
  }

  Future<void> _rejectReview(AdminReview review) async {
    final reasonCtrl = TextEditingController();
    final reason = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('رفض المراجعة'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('هل أنت متأكد من رفض هذه المراجعة؟'),
            const SizedBox(height: 16),
            TextField(
              controller: reasonCtrl,
              decoration: const InputDecoration(
                labelText: 'سبب الرفض (اختياري)',
                border: OutlineInputBorder(),
              ),
              maxLines: 3,
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('تراجع')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, reasonCtrl.text),
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.errorColor, foregroundColor: Colors.white),
            child: const Text('رفض'),
          ),
        ],
      ),
    );
    if (reason == null) return;
    try {
      await ref.read(adminReviewServiceProvider).rejectReview(review.id, reason: reason.isEmpty ? null : reason);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تم رفض المراجعة'), backgroundColor: AppTheme.warningColor),
      );
      _load();
      _loadStats();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('فشل رفض المراجعة'), backgroundColor: AppTheme.errorColor),
      );
    }
  }

  Future<void> _deleteReview(AdminReview review) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('حذف المراجعة'),
        content: Text('هل أنت متأكد من حذف مراجعة "${review.userName}"؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.errorColor, foregroundColor: Colors.white),
            child: const Text('حذف'),
          ),
        ],
      ),
    );
    if (confirm != true) return;
    try {
      await ref.read(adminReviewServiceProvider).deleteReview(review.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تم حذف المراجعة'), backgroundColor: AppTheme.errorColor),
      );
      _load();
      _loadStats();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('فشل حذف المراجعة'), backgroundColor: AppTheme.errorColor),
      );
    }
  }

  void _onSearch() {
    _load();
    _loadStats();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('إدارة المراجعات'),
        centerTitle: true,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () { _load(); _loadStats(); },
          ),
        ],
      ),
      body: Column(
        children: [
          _buildStatsBar(),
          _buildSearchBar(),
          _buildRatingFilter(),
          _buildTabs(),
          Expanded(child: _buildBody()),
        ],
      ),
    );
  }

  Widget _buildStatsBar() {
    final s = _stats;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Colors.grey.shade200)),
      ),
      child: Row(
        children: [
          _StatBadge(label: 'الإجمالي', value: '${s?.total ?? 0}', color: AppTheme.primaryColor, icon: Icons.rate_review),
          const SizedBox(width: 8),
          _StatBadge(label: 'مقبول', value: '${s?.approved ?? 0}', color: AppTheme.successColor, icon: Icons.check_circle),
          const SizedBox(width: 8),
          _StatBadge(label: 'قيد المراجعة', value: '${s?.pending ?? 0}', color: AppTheme.warningColor, icon: Icons.pending),
          const SizedBox(width: 8),
          _StatBadge(label: 'مرفوض', value: '${s?.rejected ?? 0}', color: AppTheme.errorColor, icon: Icons.cancel),
        ],
      ),
    );
  }

  Widget _buildSearchBar() {
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
      color: Colors.white,
      child: TextField(
        controller: _searchCtrl,
        decoration: InputDecoration(
          hintText: 'بحث عن مستخدم أو منتج...',
          prefixIcon: const Icon(Icons.search, size: 20),
          suffixIcon: _searchCtrl.text.isNotEmpty
              ? IconButton(
                  icon: const Icon(Icons.clear, size: 18),
                  onPressed: () { _searchCtrl.clear(); _onSearch(); },
                )
              : null,
          filled: true,
          fillColor: Colors.grey.shade100,
          contentPadding: const EdgeInsets.symmetric(vertical: 0, horizontal: 12),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
        ),
        textInputAction: TextInputAction.search,
        onSubmitted: (_) => _onSearch(),
        onChanged: (v) {
          if (v.isEmpty) _onSearch();
        },
      ),
    );
  }

  Widget _buildRatingFilter() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      color: Colors.white,
      child: Row(
        children: [
          Text('تقييم: ', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
          ...List.generate(5, (i) {
            final star = i + 1;
            final selected = _ratingFilter == star;
            return GestureDetector(
              onTap: () {
                setState(() => _ratingFilter = selected ? null : star);
                _load();
              },
              child: Container(
                margin: const EdgeInsets.symmetric(horizontal: 2),
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: selected ? AppTheme.warningColor : Colors.grey.shade100,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text('$star', style: TextStyle(fontSize: 12, color: selected ? Colors.white : Colors.grey.shade700, fontWeight: FontWeight.w600)),
                    const SizedBox(width: 2),
                    Icon(Icons.star, size: 14, color: selected ? Colors.white : Colors.grey.shade400),
                  ],
                ),
              ),
            );
          }),
          if (_ratingFilter != null)
            GestureDetector(
              onTap: () { setState(() => _ratingFilter = null); _load(); },
              child: Padding(
                padding: const EdgeInsets.only(left: 8),
                child: Icon(Icons.close, size: 14, color: Colors.grey.shade500),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildTabs() {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Colors.grey.shade200)),
      ),
      child: Row(
        children: [
          _TabItem(label: 'كل المراجعات', count: _stats?.total ?? 0, selected: _currentTab == 0, onTap: () => _switchTab(0)),
          _TabItem(label: 'قيد المراجعة', count: _stats?.pending ?? 0, selected: _currentTab == 1, onTap: () => _switchTab(1)),
          _TabItem(label: 'تم الرفض', count: _stats?.rejected ?? 0, selected: _currentTab == 2, onTap: () => _switchTab(2)),
        ],
      ),
    );
  }

  void _switchTab(int index) {
    if (_currentTab == index) return;
    setState(() => _currentTab = index);
    _load();
    _loadStats();
  }

  Widget _buildBody() {
    if (_loading) {
      return ListView.builder(
        itemCount: 6,
        padding: const EdgeInsets.all(12),
        itemBuilder: (_, __) => const Padding(
          padding: EdgeInsets.only(bottom: 12),
          child: Card(child: ShimmerListTile()),
        ),
      );
    }

    if (_error != null) {
      return ErrorState(message: _error!, onRetry: () { _load(); _loadStats(); });
    }

    if (_reviews.isEmpty) {
      final messages = {
        0: 'لا توجد مراجعات بعد',
        1: 'لا توجد مراجعات قيد المراجعة',
        2: 'لا توجد مراجعات مرفوضة',
      };
      return EmptyState(
        icon: Icons.rate_review_outlined,
        title: messages[_currentTab]!,
        subtitle: _ratingFilter != null ? 'جرب إزالة فلتر التقييم' : null,
      );
    }

    return RefreshIndicator(
      onRefresh: () async { await _load(); await _loadStats(); },
      child: ListView.builder(
        controller: _scrollController,
        padding: const EdgeInsets.all(12),
        itemCount: _reviews.length + (_hasMore ? 1 : 0),
        itemBuilder: (context, index) {
          if (index == _reviews.length) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
            );
          }
          return _ReviewCard(
            review: _reviews[index],
            onApprove: _currentTab != 0 ? () => _approveReview(_reviews[index]) : null,
            onReject: _currentTab != 2 ? () => _rejectReview(_reviews[index]) : null,
            onDelete: () => _deleteReview(_reviews[index]),
          );
        },
      ),
    );
  }
}

class _StatBadge extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  final IconData icon;

  const _StatBadge({required this.label, required this.value, required this.color, required this.icon});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 6),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Column(
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 12, color: color),
                const SizedBox(width: 3),
                Text(value, style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: color)),
              ],
            ),
            const SizedBox(height: 2),
            Text(label, style: TextStyle(fontSize: 9, color: Colors.grey.shade600)),
          ],
        ),
      ),
    );
  }
}

class _TabItem extends StatelessWidget {
  final String label;
  final int count;
  final bool selected;
  final VoidCallback onTap;

  const _TabItem({required this.label, required this.count, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12),
          decoration: BoxDecoration(
            border: Border(
              bottom: BorderSide(
                color: selected ? AppTheme.primaryColor : Colors.transparent,
                width: 2.5,
              ),
            ),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                label,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: selected ? FontWeight.bold : FontWeight.normal,
                  color: selected ? AppTheme.primaryColor : Colors.grey.shade600,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                '$count',
                style: TextStyle(
                  fontSize: 11,
                  color: selected ? AppTheme.primaryColor : Colors.grey.shade400,
                  fontWeight: selected ? FontWeight.w600 : FontWeight.normal,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ReviewCard extends StatelessWidget {
  final AdminReview review;
  final VoidCallback? onApprove;
  final VoidCallback? onReject;
  final VoidCallback onDelete;

  const _ReviewCard({
    required this.review,
    this.onApprove,
    this.onReject,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    final dateStr = DateFormat('yyyy/MM/dd', 'ar').format(review.createdAt);

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 18,
                  backgroundImage: review.userImageUrl != null
                      ? CachedNetworkImageProvider(review.userImageUrl!)
                      : null,
                  child: review.userImageUrl == null
                      ? Text(review.userName.isNotEmpty ? review.userName[0] : '?', style: const TextStyle(fontWeight: FontWeight.bold))
                      : null,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(review.userName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                      const SizedBox(height: 2),
                      Text(review.productName, style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: List.generate(5, (i) => Icon(
                        i < review.rating.round() ? Icons.star : Icons.star_border,
                        size: 16,
                        color: AppTheme.warningColor,
                      )),
                    ),
                    const SizedBox(height: 2),
                    Text(dateStr, style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                  ],
                ),
              ],
            ),
            if (review.comment.isNotEmpty) ...[
              const SizedBox(height: 10),
              Text(review.comment, style: TextStyle(fontSize: 13, color: Colors.grey.shade700, height: 1.4)),
            ],
            if (review.images.isNotEmpty) ...[
              const SizedBox(height: 8),
              SizedBox(
                height: 60,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: review.images.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 6),
                  itemBuilder: (_, i) => ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: CachedNetworkImage(
                      imageUrl: review.images[i],
                      width: 60,
                      height: 60,
                      fit: BoxFit.cover,
                      placeholder: (_, __) => Container(color: Colors.grey.shade100),
                      errorWidget: (_, __, ___) => Container(color: Colors.grey.shade100, child: const Icon(Icons.broken_image, size: 20)),
                    ),
                  ),
                ),
              ),
            ],
            if (review.rejectionReason != null) ...[
              const SizedBox(height: 8),
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: AppTheme.errorColor.withValues(alpha: 0.06),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: AppTheme.errorColor.withValues(alpha: 0.15)),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(Icons.info_outline, size: 14, color: AppTheme.errorColor),
                    const SizedBox(width: 6),
                    Expanded(child: Text(
                      review.rejectionReason!,
                      style: TextStyle(fontSize: 12, color: AppTheme.errorColor.shade700),
                    )),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 10),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                if (onApprove != null)
                  _ActionButton(
                    icon: Icons.check_circle_outline,
                    label: 'قبول',
                    color: AppTheme.successColor,
                    onTap: onApprove!,
                  ),
                if (onReject != null) ...[
                  const SizedBox(width: 8),
                  _ActionButton(
                    icon: Icons.cancel_outlined,
                    label: 'رفض',
                    color: AppTheme.errorColor,
                    onTap: onReject!,
                  ),
                ],
                const SizedBox(width: 8),
                _ActionButton(
                  icon: Icons.delete_outline,
                  label: 'حذف',
                  color: Colors.grey,
                  onTap: onDelete,
                ),
              ],
            ),
            if (review.isApproved)
              Positioned(
                top: 0, left: 0,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(
                    color: AppTheme.successColor,
                    borderRadius: const BorderRadius.only(topLeft: Radius.circular(16), bottomRight: Radius.circular(8)),
                  ),
                  child: const Text('مقبول', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  const _ActionButton({required this.icon, required this.label, required this.color, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: color.withValues(alpha: 0.08),
      borderRadius: BorderRadius.circular(8),
      child: InkWell(
        borderRadius: BorderRadius.circular(8),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 16, color: color),
              const SizedBox(width: 4),
              Text(label, style: TextStyle(fontSize: 12, color: color, fontWeight: FontWeight.w600)),
            ],
          ),
        ),
      ),
    );
  }
}

extension _ColorShade on Color {
  Color get shade700 {
    final h = HSVColor.fromColor(this);
    return h.withValue(h.value * 0.7).toColor();
  }
}
