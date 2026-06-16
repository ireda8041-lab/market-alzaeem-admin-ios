import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class CouponsState {
  final List<Map<String, dynamic>> coupons;
  final bool initialLoading;
  final bool loadingMore;
  final String? error;
  final int currentPage;
  final bool hasMore;
  final String searchQuery;

  const CouponsState({
    this.coupons = const [],
    this.initialLoading = true,
    this.loadingMore = false,
    this.error,
    this.currentPage = 1,
    this.hasMore = true,
    this.searchQuery = '',
  });

  CouponsState copyWith({
    List<Map<String, dynamic>>? coupons,
    bool? initialLoading,
    bool? loadingMore,
    String? error,
    int? currentPage,
    bool? hasMore,
    String? searchQuery,
    bool clearError = false,
  }) =>
      CouponsState(
        coupons: coupons ?? this.coupons,
        initialLoading: initialLoading ?? this.initialLoading,
        loadingMore: loadingMore ?? this.loadingMore,
        error: clearError ? null : (error ?? this.error),
        currentPage: currentPage ?? this.currentPage,
        hasMore: hasMore ?? this.hasMore,
        searchQuery: searchQuery ?? this.searchQuery,
      );
}

class CouponsNotifier extends StateNotifier<CouponsState> {
  final Ref _ref;
  static const int _limit = 20;

  CouponsNotifier(this._ref) : super(const CouponsState()) {
    _fetchCoupons();
  }

  Map<String, dynamic> _buildQuery({required int page}) {
    final q = <String, dynamic>{
      'page': page,
      'limit': _limit,
      'sort': 'createdAt',
      'order': 'desc',
    };
    if (state.searchQuery.isNotEmpty) q['search'] = state.searchQuery;
    return q;
  }

  Future<void> _fetchCoupons({bool append = false}) async {
    final page = append ? state.currentPage + 1 : 1;
    try {
      final client = _ref.read(apiClientProvider);
      final response = await client.get(
        '/api/admin/coupons',
        queryParameters: _buildQuery(page: page),
      );
      if (response.data['success'] != true) throw Exception('فشل تحميل الكوبونات');
      final list = (response.data['data']['coupons'] as List)
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
      final pagination = response.data['data']['pagination'];
      final totalPages = pagination['totalPages'] as int;
      state = state.copyWith(
        coupons: append ? [...state.coupons, ...list] : list,
        initialLoading: false,
        loadingMore: false,
        currentPage: page,
        hasMore: page < totalPages,
      );
    } catch (e) {
      state = state.copyWith(
        initialLoading: false,
        loadingMore: false,
        error: e.toString(),
      );
    }
  }

  Future<void> loadCoupons() async {
    state = state.copyWith(initialLoading: true, error: null);
    await _fetchCoupons();
  }

  Future<void> loadMore() async {
    if (state.loadingMore || !state.hasMore) return;
    state = state.copyWith(loadingMore: true);
    await _fetchCoupons(append: true);
  }

  void setSearch(String value) {
    state = state.copyWith(searchQuery: value);
    loadCoupons();
  }

  Future<void> addCoupon(Map<String, dynamic> data) async {
    final client = _ref.read(apiClientProvider);
    await client.post('/api/admin/coupons', data: data);
    loadCoupons();
  }

  Future<void> toggleActive(Map<String, dynamic> coupon) async {
    final client = _ref.read(apiClientProvider);
    await client.patch('/api/admin/coupons/${coupon['id']}', data: {
      'isActive': !(coupon['isActive'] == true),
    });
    loadCoupons();
  }
}

final couponsProvider =
    StateNotifierProvider<CouponsNotifier, CouponsState>((ref) {
  return CouponsNotifier(ref);
});

class CouponsScreen extends ConsumerStatefulWidget {
  const CouponsScreen({super.key});

  @override
  ConsumerState<CouponsScreen> createState() => _CouponsScreenState();
}

class _CouponsScreenState extends ConsumerState<CouponsScreen> {
  final _searchCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();
  int? _expandedIndex;

  @override
  void initState() {
    super.initState();
    _scrollCtrl.addListener(_onScroll);
  }

  void _onScroll() {
    if (_scrollCtrl.position.pixels >=
        _scrollCtrl.position.maxScrollExtent - 200) {
      ref.read(couponsProvider.notifier).loadMore();
    }
  }

  Future<void> _onRefresh() async {
    _expandedIndex = null;
    ref.read(couponsProvider.notifier).loadCoupons();
  }

  void _onSearchChanged(String value) {
    _expandedIndex = null;
    ref.read(couponsProvider.notifier).setSearch(value.trim());
  }

  Future<void> _toggleActive(Map<String, dynamic> coupon) async {
    try {
      await ref.read(couponsProvider.notifier).toggleActive(coupon);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(coupon['isActive'] == true ? 'تم تعطيل الكوبون' : 'تم تفعيل الكوبون'),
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

  Future<void> _showAddCouponDialog() async {
    final codeCtrl = TextEditingController();
    final discountValueCtrl = TextEditingController();
    final maxDiscountCtrl = TextEditingController();
    final minOrderCtrl = TextEditingController();
    final usageLimitCtrl = TextEditingController();
    final formKey = GlobalKey<FormState>();
    String discountType = 'PERCENTAGE';
    final formValid = ValueNotifier<bool>(false);

    final result = await showDialog<bool>(
      context: context,
      builder: (ctx) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: const Text('إضافة كوبون جديد'),
          content: Form(
            key: formKey,
            onChanged: () => formValid.value = formKey.currentState?.validate() ?? false,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextFormField(
                    controller: codeCtrl,
                    textDirection: TextDirection.rtl,
                    textCapitalization: TextCapitalization.characters,
                    decoration: const InputDecoration(
                      labelText: 'كود الكوبون',
                      border: OutlineInputBorder(),
                      hintText: 'WELCOME10',
                    ),
                    validator: (v) => v == null || v.trim().isEmpty ? 'الحقل مطلوب' : null,
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    value: discountType,
                    decoration: const InputDecoration(
                      labelText: 'نوع الخصم',
                      border: OutlineInputBorder(),
                    ),
                    items: const [
                      DropdownMenuItem(value: 'PERCENTAGE', child: Text('نسبة مئوية')),
                      DropdownMenuItem(value: 'FIXED', child: Text('قيمة ثابتة')),
                    ],
                    onChanged: (v) {
                      setState(() => discountType = v!);
                    },
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: discountValueCtrl,
                    textDirection: TextDirection.rtl,
                    keyboardType: TextInputType.number,
                    decoration: InputDecoration(
                      labelText: discountType == 'PERCENTAGE' ? 'قيمة الخصم (%)' : 'قيمة الخصم (ر.س)',
                      border: const OutlineInputBorder(),
                    ),
                    validator: (v) {
                      if (v == null || v.trim().isEmpty) return 'الحقل مطلوب';
                      if (double.tryParse(v.trim()) == null) return 'رقم غير صالح';
                      return null;
                    },
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: maxDiscountCtrl,
                    textDirection: TextDirection.rtl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'الحد الأقصى للخصم (ر.س)',
                      border: OutlineInputBorder(),
                      hintText: 'اختياري',
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: minOrderCtrl,
                    textDirection: TextDirection.rtl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'الحد الأدنى للطلب (ر.س)',
                      border: OutlineInputBorder(),
                      hintText: 'اختياري',
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: usageLimitCtrl,
                    textDirection: TextDirection.rtl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'حد الاستخدام',
                      border: OutlineInputBorder(),
                      hintText: 'اختياري',
                    ),
                  ),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('إلغاء'),
            ),
            ElevatedButton(
              onPressed: () async {
                if (!formKey.currentState!.validate()) return;
                final data = <String, dynamic>{
                  'code': codeCtrl.text.trim().toUpperCase(),
                  'discountType': discountType,
                  'discountValue': double.tryParse(discountValueCtrl.text.trim()) ?? 0,
                };
                if (maxDiscountCtrl.text.trim().isNotEmpty) {
                  data['maxDiscount'] = double.tryParse(maxDiscountCtrl.text.trim());
                }
                if (minOrderCtrl.text.trim().isNotEmpty) {
                  data['minOrder'] = double.tryParse(minOrderCtrl.text.trim());
                }
                if (usageLimitCtrl.text.trim().isNotEmpty) {
                  data['usageLimit'] = int.tryParse(usageLimitCtrl.text.trim());
                }
                try {
                  await ref.read(couponsProvider.notifier).addCoupon(data);
                  if (ctx.mounted) Navigator.pop(ctx, true);
                } catch (_) {
                  if (ctx.mounted) {
                    ScaffoldMessenger.of(ctx).showSnackBar(const SnackBar(
                      content: Text('فشل إضافة الكوبون'),
                      backgroundColor: AppTheme.errorColor,
                    ));
                  }
                }
              },
              child: const Text('إضافة'),
            ),
          ],
        ),
      ),
    );

    codeCtrl.dispose();
    discountValueCtrl.dispose();
    maxDiscountCtrl.dispose();
    minOrderCtrl.dispose();
    usageLimitCtrl.dispose();

    if (result == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('تم إضافة الكوبون'),
        backgroundColor: AppTheme.successColor,
      ));
    }
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _scrollCtrl.removeListener(_onScroll);
    _scrollCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(couponsProvider);

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        appBar: AppBar(title: const Text('إدارة الكوبونات')),
        body: Column(
          children: [
            _buildSearchBar(),
            Expanded(child: _buildBody(state)),
          ],
        ),
        floatingActionButton: FloatingActionButton(
          heroTag: 'add_coupon',
          onPressed: _showAddCouponDialog,
          backgroundColor: AppTheme.primaryColor,
          child: const Icon(Icons.add, color: Colors.white),
        ),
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
          hintText: 'بحث عن كوبون...',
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

  Widget _buildBody(CouponsState state) {
    if (state.initialLoading) {
      return ListView.builder(
        itemCount: 8,
        itemBuilder: (_, __) => const Padding(
          padding: EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          child: ShimmerLoading(
            isLoading: true,
            child: ShimmerListTile(),
          ),
        ),
      );
    }

    if (state.error != null && state.coupons.isEmpty) {
      return ErrorState(
        message: 'تعذر تحميل الكوبونات',
        onRetry: () => ref.read(couponsProvider.notifier).loadCoupons(),
      );
    }

    if (state.coupons.isEmpty) {
      return EmptyState(
        icon: Icons.discount_outlined,
        title: 'لا توجد كوبونات',
        subtitle: 'لم يتم العثور على كوبونات تطابق معايير البحث',
      );
    }

    return RefreshIndicator(
      onRefresh: _onRefresh,
      child: ListView.builder(
        controller: _scrollCtrl,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        itemCount: state.coupons.length + (state.loadingMore ? 1 : 0),
        itemBuilder: (context, index) {
          if (index == state.coupons.length) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
            );
          }
          final coupon = state.coupons[index];
          return _buildCouponItem(coupon, index);
        },
      ),
    );
  }

  Widget _buildCouponItem(Map<String, dynamic> coupon, int index) {
    final isExpanded = _expandedIndex == index;
    final isActive = coupon['isActive'] == true;
    final discountType = coupon['discountType'] ?? 'PERCENTAGE';
    final discountValue = coupon['discountValue'] ?? 0;
    final usageCount = coupon['usageCount'] ?? 0;
    final usageLimit = coupon['usageLimit'];

    return Card(
      margin: const EdgeInsets.only(bottom: 6),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => setState(() => _expandedIndex = isExpanded ? null : index),
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.all(12),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 24,
                    backgroundColor: isActive
                        ? AppTheme.warningColor.withValues(alpha: 0.1)
                        : Colors.grey.shade200,
                    child: Icon(
                      Icons.discount,
                      color: isActive ? AppTheme.warningColor : Colors.grey,
                      size: 26,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: AppTheme.primaryColor.withValues(alpha: 0.1),
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: Text(
                                coupon['code'] ?? '',
                                style: const TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.bold,
                                  color: AppTheme.primaryColor,
                                  letterSpacing: 1,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: isActive
                                    ? AppTheme.successColor.withValues(alpha: 0.1)
                                    : AppTheme.errorColor.withValues(alpha: 0.1),
                                borderRadius: BorderRadius.circular(4),
                              ),
                              child: Text(
                                isActive ? 'نشط' : 'غير نشط',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w600,
                                  color: isActive
                                      ? AppTheme.successColor
                                      : AppTheme.errorColor,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Text(
                              discountType == 'PERCENTAGE'
                                  ? '$discountValue%'
                                  : '$discountValue ر.س',
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                                color: AppTheme.warningColor,
                              ),
                            ),
                            const SizedBox(width: 8),
                            if (usageLimit != null)
                              Text(
                                'مستخدم: $usageCount/$usageLimit',
                                style: TextStyle(
                                    fontSize: 11, color: Colors.grey.shade600),
                              )
                            else
                              Text(
                                'مستخدم: $usageCount',
                                style: TextStyle(
                                    fontSize: 11, color: Colors.grey.shade600),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  Icon(
                    isExpanded ? Icons.expand_less : Icons.expand_more,
                    color: Colors.grey.shade400,
                  ),
                ],
              ),
            ),
            if (isExpanded)
              Container(
                decoration: BoxDecoration(
                  color: Colors.grey.shade50,
                  border: Border(
                      top: BorderSide(color: Colors.grey.shade200)),
                ),
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                child: Row(
                  children: [
                    _actionButton(
                      icon: isActive
                          ? Icons.block
                          : Icons.check_circle,
                      label: isActive ? 'تعطيل' : 'تفعيل',
                      color: isActive
                          ? AppTheme.errorColor
                          : AppTheme.successColor,
                      onTap: () => _toggleActive(coupon),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _actionButton({
    required IconData icon,
    required String label,
    required Color color,
    required VoidCallback onTap,
  }) {
    return Expanded(
      child: OutlinedButton.icon(
        onPressed: onTap,
        icon: Icon(icon, size: 16),
        label: Text(label, style: const TextStyle(fontSize: 12)),
        style: OutlinedButton.styleFrom(
          foregroundColor: color,
          side: BorderSide(color: color.withValues(alpha: 0.4)),
          padding: const EdgeInsets.symmetric(vertical: 8),
          shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(8)),
        ),
      ),
    );
  }
}
