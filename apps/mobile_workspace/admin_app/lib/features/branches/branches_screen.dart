import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class BranchesState {
  final List<Map<String, dynamic>> branches;
  final bool initialLoading;
  final bool loadingMore;
  final String? error;
  final int currentPage;
  final bool hasMore;
  final String searchQuery;

  const BranchesState({
    this.branches = const [],
    this.initialLoading = true,
    this.loadingMore = false,
    this.error,
    this.currentPage = 1,
    this.hasMore = true,
    this.searchQuery = '',
  });

  BranchesState copyWith({
    List<Map<String, dynamic>>? branches,
    bool? initialLoading,
    bool? loadingMore,
    String? error,
    int? currentPage,
    bool? hasMore,
    String? searchQuery,
    bool clearError = false,
  }) =>
      BranchesState(
        branches: branches ?? this.branches,
        initialLoading: initialLoading ?? this.initialLoading,
        loadingMore: loadingMore ?? this.loadingMore,
        error: clearError ? null : (error ?? this.error),
        currentPage: currentPage ?? this.currentPage,
        hasMore: hasMore ?? this.hasMore,
        searchQuery: searchQuery ?? this.searchQuery,
      );
}

class BranchesNotifier extends StateNotifier<BranchesState> {
  final Ref _ref;
  static const int _limit = 20;

  BranchesNotifier(this._ref) : super(const BranchesState()) {
    _fetchBranches();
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

  Future<void> _fetchBranches({bool append = false}) async {
    final page = append ? state.currentPage + 1 : 1;
    try {
      final client = _ref.read(apiClientProvider);
      final response = await client.get(
        '/api/admin/branches',
        queryParameters: _buildQuery(page: page),
      );
      if (response.data['success'] != true) throw Exception('فشل تحميل الفروع');
      final list = (response.data['data']['branches'] as List)
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
      final pagination = response.data['data']['pagination'];
      final totalPages = pagination['totalPages'] as int;
      state = state.copyWith(
        branches: append ? [...state.branches, ...list] : list,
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

  Future<void> loadBranches() async {
    state = state.copyWith(initialLoading: true, error: null);
    await _fetchBranches();
  }

  Future<void> loadMore() async {
    if (state.loadingMore || !state.hasMore) return;
    state = state.copyWith(loadingMore: true);
    await _fetchBranches(append: true);
  }

  void setSearch(String value) {
    state = state.copyWith(searchQuery: value);
    loadBranches();
  }

  Future<void> saveBranch(Map<String, dynamic> data, {int? id}) async {
    final client = _ref.read(apiClientProvider);
    if (id != null) {
      await client.patch('/api/admin/branches/$id', data: data);
    } else {
      await client.post('/api/admin/branches', data: data);
    }
    loadBranches();
  }

  Future<void> toggleActive(Map<String, dynamic> branch) async {
    final client = _ref.read(apiClientProvider);
    await client.patch('/api/admin/branches/${branch['id']}', data: {
      'isActive': !(branch['isActive'] == true),
    });
    loadBranches();
  }
}

final branchesProvider =
    StateNotifierProvider<BranchesNotifier, BranchesState>((ref) {
  return BranchesNotifier(ref);
});

class BranchesScreen extends ConsumerStatefulWidget {
  const BranchesScreen({super.key});

  @override
  ConsumerState<BranchesScreen> createState() => _BranchesScreenState();
}

class _BranchesScreenState extends ConsumerState<BranchesScreen> {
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
      ref.read(branchesProvider.notifier).loadMore();
    }
  }

  Future<void> _onRefresh() async {
    _expandedIndex = null;
    ref.read(branchesProvider.notifier).loadBranches();
  }

  void _onSearchChanged(String value) {
    _expandedIndex = null;
    ref.read(branchesProvider.notifier).setSearch(value.trim());
  }

  Future<void> _toggleActive(Map<String, dynamic> branch) async {
    try {
      await ref.read(branchesProvider.notifier).toggleActive(branch);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(branch['isActive'] == true ? 'تم تعطيل الفرع' : 'تم تفعيل الفرع'),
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

  Future<void> _showBranchForm({Map<String, dynamic>? branch}) async {
    final nameCtrl = TextEditingController(text: branch?['name'] ?? '');
    final phoneCtrl = TextEditingController(text: branch?['phone'] ?? '');
    final addressCtrl = TextEditingController(text: branch?['address'] ?? '');
    final cityCtrl = TextEditingController(text: branch?['city'] ?? '');
    final formKey = GlobalKey<FormState>();
    final isEdit = branch != null;

    final result = await showDialog<bool>(
      context: context,
      builder: (ctx) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: Text(isEdit ? 'تعديل الفرع' : 'إضافة فرع جديد'),
          content: Form(
            key: formKey,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextFormField(
                    controller: nameCtrl,
                    textDirection: TextDirection.rtl,
                    decoration: const InputDecoration(
                      labelText: 'اسم الفرع',
                      border: OutlineInputBorder(),
                    ),
                    validator: (v) => v == null || v.trim().isEmpty ? 'الحقل مطلوب' : null,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: phoneCtrl,
                    textDirection: TextDirection.rtl,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(
                      labelText: 'رقم الهاتف',
                      border: OutlineInputBorder(),
                    ),
                    validator: (v) => v == null || v.trim().isEmpty ? 'الحقل مطلوب' : null,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: addressCtrl,
                    textDirection: TextDirection.rtl,
                    decoration: const InputDecoration(
                      labelText: 'العنوان',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: cityCtrl,
                    textDirection: TextDirection.rtl,
                    decoration: const InputDecoration(
                      labelText: 'المدينة',
                      border: OutlineInputBorder(),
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
                  'name': nameCtrl.text.trim(),
                  'phone': phoneCtrl.text.trim(),
                  'address': addressCtrl.text.trim(),
                  'city': cityCtrl.text.trim(),
                };
                try {
                  await ref.read(branchesProvider.notifier).saveBranch(
                    data,
                    id: branch?['id'] as int?,
                  );
                  if (ctx.mounted) Navigator.pop(ctx, true);
                } catch (_) {
                  if (ctx.mounted) {
                    ScaffoldMessenger.of(ctx).showSnackBar(const SnackBar(
                      content: Text('فشل حفظ الفرع'),
                      backgroundColor: AppTheme.errorColor,
                    ));
                  }
                }
              },
              child: Text(isEdit ? 'تحديث' : 'إضافة'),
            ),
          ],
        ),
      ),
    );

    nameCtrl.dispose();
    phoneCtrl.dispose();
    addressCtrl.dispose();
    cityCtrl.dispose();

    if (result == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(isEdit ? 'تم تحديث الفرع' : 'تم إضافة الفرع'),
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
    final state = ref.watch(branchesProvider);

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        appBar: AppBar(title: const Text('إدارة الفروع')),
        body: Column(
          children: [
            _buildSearchBar(),
            Expanded(child: _buildBody(state)),
          ],
        ),
        floatingActionButton: FloatingActionButton(
          heroTag: 'add_branch',
          onPressed: () => _showBranchForm(),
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
          hintText: 'بحث عن فرع...',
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

  Widget _buildBody(BranchesState state) {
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

    if (state.error != null && state.branches.isEmpty) {
      return ErrorState(
        message: 'تعذر تحميل الفروع',
        onRetry: () => ref.read(branchesProvider.notifier).loadBranches(),
      );
    }

    if (state.branches.isEmpty) {
      return EmptyState(
        icon: Icons.store_outlined,
        title: 'لا توجد فروع',
        subtitle: 'لم يتم العثور على فروع تطابق معايير البحث',
      );
    }

    return RefreshIndicator(
      onRefresh: _onRefresh,
      child: ListView.builder(
        controller: _scrollCtrl,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        itemCount: state.branches.length + (state.loadingMore ? 1 : 0),
        itemBuilder: (context, index) {
          if (index == state.branches.length) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
            );
          }
          final branch = state.branches[index];
          return _buildBranchItem(branch, index);
        },
      ),
    );
  }

  Widget _buildBranchItem(Map<String, dynamic> branch, int index) {
    final isExpanded = _expandedIndex == index;
    final isActive = branch['isActive'] == true;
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
                        ? AppTheme.successColor.withValues(alpha: 0.1)
                        : Colors.grey.shade200,
                    child: Icon(
                      Icons.store,
                      color: isActive ? AppTheme.successColor : Colors.grey,
                      size: 26,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          branch['name'] ?? '',
                          style: const TextStyle(
                              fontSize: 14, fontWeight: FontWeight.w600),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 2),
                        Row(
                          children: [
                            Icon(Icons.phone, size: 12, color: Colors.grey.shade500),
                            const SizedBox(width: 4),
                            Text(
                              branch['phone'] ?? '---',
                              style: TextStyle(
                                  fontSize: 12, color: Colors.grey.shade600),
                            ),
                          ],
                        ),
                        if (branch['city'] != null &&
                            (branch['city'] as String).isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Row(
                            children: [
                              Icon(Icons.location_city, size: 12, color: Colors.grey.shade500),
                              const SizedBox(width: 4),
                              Text(
                                branch['city'],
                                style: TextStyle(
                                    fontSize: 12, color: Colors.grey.shade600),
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: isActive
                          ? AppTheme.successColor.withValues(alpha: 0.1)
                          : AppTheme.errorColor.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      isActive ? 'نشط' : 'غير نشط',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: isActive
                            ? AppTheme.successColor
                            : AppTheme.errorColor,
                      ),
                    ),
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
                      icon: Icons.edit,
                      label: 'تعديل',
                      color: AppTheme.infoColor,
                      onTap: () => _showBranchForm(branch: branch),
                    ),
                    const SizedBox(width: 8),
                    _actionButton(
                      icon: isActive
                          ? Icons.block
                          : Icons.check_circle,
                      label: isActive ? 'تعطيل' : 'تفعيل',
                      color: isActive
                          ? AppTheme.errorColor
                          : AppTheme.successColor,
                      onTap: () => _toggleActive(branch),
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
