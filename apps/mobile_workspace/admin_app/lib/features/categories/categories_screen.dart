import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class AdminCategoriesState {
  final List<Map<String, dynamic>> categories;
  final bool initialLoading;
  final bool loadingMore;
  final String? error;
  final int currentPage;
  final bool hasMore;
  final String searchQuery;

  const AdminCategoriesState({
    this.categories = const [],
    this.initialLoading = true,
    this.loadingMore = false,
    this.error,
    this.currentPage = 1,
    this.hasMore = true,
    this.searchQuery = '',
  });

  AdminCategoriesState copyWith({
    List<Map<String, dynamic>>? categories,
    bool? initialLoading,
    bool? loadingMore,
    String? error,
    int? currentPage,
    bool? hasMore,
    String? searchQuery,
    bool clearError = false,
  }) =>
      AdminCategoriesState(
        categories: categories ?? this.categories,
        initialLoading: initialLoading ?? this.initialLoading,
        loadingMore: loadingMore ?? this.loadingMore,
        error: clearError ? null : (error ?? this.error),
        currentPage: currentPage ?? this.currentPage,
        hasMore: hasMore ?? this.hasMore,
        searchQuery: searchQuery ?? this.searchQuery,
      );
}

class AdminCategoriesNotifier extends StateNotifier<AdminCategoriesState> {
  final Ref _ref;
  static const int _limit = 20;

  AdminCategoriesNotifier(this._ref) : super(const AdminCategoriesState()) {
    _fetchCategories();
  }

  Map<String, dynamic> _buildQuery({required int page}) {
    final q = <String, dynamic>{
      'page': page,
      'limit': _limit,
      'sort': 'sortOrder',
      'order': 'asc',
    };
    if (state.searchQuery.isNotEmpty) q['search'] = state.searchQuery;
    return q;
  }

  Future<void> _fetchCategories({bool append = false}) async {
    final page = append ? state.currentPage + 1 : 1;
    try {
      final client = _ref.read(apiClientProvider);
      final response = await client.get(
        '/api/admin/categories',
        queryParameters: _buildQuery(page: page),
      );
      if (response.data['success'] != true) throw Exception('فشل تحميل التصنيفات');
      final list = (response.data['data']['categories'] as List)
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
      final pagination = response.data['data']['pagination'];
      final totalPages = pagination['totalPages'] as int;
      state = state.copyWith(
        categories: append ? [...state.categories, ...list] : list,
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

  Future<void> loadCategories() async {
    state = state.copyWith(initialLoading: true, error: null);
    await _fetchCategories();
  }

  Future<void> loadMore() async {
    if (state.loadingMore || !state.hasMore) return;
    state = state.copyWith(loadingMore: true);
    await _fetchCategories(append: true);
  }

  void setSearch(String value) {
    state = state.copyWith(searchQuery: value);
    loadCategories();
  }

  Future<void> saveCategory(Map<String, dynamic> data, {int? id}) async {
    final client = _ref.read(apiClientProvider);
    if (id != null) {
      await client.patch('/api/admin/categories/$id', data: data);
    } else {
      await client.post('/api/admin/categories', data: data);
    }
    loadCategories();
  }

  Future<void> toggleActive(Map<String, dynamic> category) async {
    final client = _ref.read(apiClientProvider);
    await client.patch('/api/admin/categories/${category['id']}', data: {
      'isActive': !(category['isActive'] == true),
    });
    loadCategories();
  }
}

final adminCategoriesProvider =
    StateNotifierProvider<AdminCategoriesNotifier, AdminCategoriesState>((ref) {
  return AdminCategoriesNotifier(ref);
});

class CategoriesScreen extends ConsumerStatefulWidget {
  const CategoriesScreen({super.key});

  @override
  ConsumerState<CategoriesScreen> createState() => _CategoriesScreenState();
}

class _CategoriesScreenState extends ConsumerState<CategoriesScreen> {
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
      ref.read(adminCategoriesProvider.notifier).loadMore();
    }
  }

  Future<void> _onRefresh() async {
    _expandedIndex = null;
    ref.read(adminCategoriesProvider.notifier).loadCategories();
  }

  void _onSearchChanged(String value) {
    _expandedIndex = null;
    ref.read(adminCategoriesProvider.notifier).setSearch(value.trim());
  }

  Future<void> _toggleActive(Map<String, dynamic> category) async {
    try {
      await ref.read(adminCategoriesProvider.notifier).toggleActive(category);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(category['isActive'] == true ? 'تم تعطيل التصنيف' : 'تم تفعيل التصنيف'),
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

  Future<void> _showCategoryForm({Map<String, dynamic>? category}) async {
    final nameCtrl = TextEditingController(text: category?['name'] ?? '');
    final slugCtrl = TextEditingController(text: category?['slug'] ?? '');
    final descriptionCtrl = TextEditingController(text: category?['description'] ?? '');
    final imageCtrl = TextEditingController(text: category?['imageUrl'] ?? '');
    final sortOrderCtrl = TextEditingController(
      text: (category?['sortOrder'] ?? 0).toString(),
    );
    final formKey = GlobalKey<FormState>();
    final isEdit = category != null;

    final result = await showDialog<bool>(
      context: context,
      builder: (ctx) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: Text(isEdit ? 'تعديل التصنيف' : 'إضافة تصنيف جديد'),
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
                      labelText: 'اسم التصنيف',
                      border: OutlineInputBorder(),
                    ),
                    validator: (v) => v == null || v.trim().isEmpty ? 'الحقل مطلوب' : null,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: slugCtrl,
                    textDirection: TextDirection.rtl,
                    decoration: const InputDecoration(
                      labelText: 'الرابط المختصر (slug)',
                      border: OutlineInputBorder(),
                      hintText: 'category-name',
                    ),
                    validator: (v) => v == null || v.trim().isEmpty ? 'الحقل مطلوب' : null,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: descriptionCtrl,
                    textDirection: TextDirection.rtl,
                    maxLines: 3,
                    decoration: const InputDecoration(
                      labelText: 'الوصف',
                      border: OutlineInputBorder(),
                      hintText: 'اختياري',
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: imageCtrl,
                    textDirection: TextDirection.rtl,
                    decoration: const InputDecoration(
                      labelText: 'رابط الصورة',
                      border: OutlineInputBorder(),
                      hintText: 'https://...',
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: sortOrderCtrl,
                    textDirection: TextDirection.rtl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'ترتيب العرض',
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
                  'slug': slugCtrl.text.trim(),
                  'description': descriptionCtrl.text.trim(),
                  'imageUrl': imageCtrl.text.trim(),
                  'sortOrder': int.tryParse(sortOrderCtrl.text.trim()) ?? 0,
                };
                try {
                  await ref.read(adminCategoriesProvider.notifier).saveCategory(
                    data,
                    id: category?['id'] as int?,
                  );
                  if (ctx.mounted) Navigator.pop(ctx, true);
                } catch (_) {
                  if (ctx.mounted) {
                    ScaffoldMessenger.of(ctx).showSnackBar(const SnackBar(
                      content: Text('فشل حفظ التصنيف'),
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
    slugCtrl.dispose();
    descriptionCtrl.dispose();
    imageCtrl.dispose();
    sortOrderCtrl.dispose();

    if (result == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(isEdit ? 'تم تحديث التصنيف' : 'تم إضافة التصنيف'),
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
    final state = ref.watch(adminCategoriesProvider);

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        appBar: AppBar(title: const Text('إدارة التصنيفات')),
        body: Column(
          children: [
            _buildSearchBar(),
            Expanded(child: _buildBody(state)),
          ],
        ),
        floatingActionButton: FloatingActionButton(
          heroTag: 'add_category',
          onPressed: () => _showCategoryForm(),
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
          hintText: 'بحث عن تصنيف...',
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

  Widget _buildBody(AdminCategoriesState state) {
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

    if (state.error != null && state.categories.isEmpty) {
      return ErrorState(
        message: 'تعذر تحميل التصنيفات',
        onRetry: () => ref.read(adminCategoriesProvider.notifier).loadCategories(),
      );
    }

    if (state.categories.isEmpty) {
      return EmptyState(
        icon: Icons.category_outlined,
        title: 'لا توجد تصنيفات',
        subtitle: 'لم يتم العثور على تصنيفات تطابق معايير البحث',
      );
    }

    return RefreshIndicator(
      onRefresh: _onRefresh,
      child: ListView.builder(
        controller: _scrollCtrl,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        itemCount: state.categories.length + (state.loadingMore ? 1 : 0),
        itemBuilder: (context, index) {
          if (index == state.categories.length) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
            );
          }
          final category = state.categories[index];
          return _buildCategoryItem(category, index);
        },
      ),
    );
  }

  Widget _buildCategoryItem(Map<String, dynamic> category, int index) {
    final isExpanded = _expandedIndex == index;
    final isActive = category['isActive'] == true;
    final firstLetter = (category['name'] as String?)?.isNotEmpty == true
        ? (category['name'] as String)[0]
        : '?';
    final imageUrl = category['imageUrl'] as String?;
    final productCount = category['_count'] is Map
        ? ((category['_count'] as Map)['products'] ?? 0)
        : (category['productCount'] ?? 0);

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
                    backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
                    child: imageUrl != null && imageUrl.isNotEmpty
                        ? ClipOval(
                            child: Image.network(
                              imageUrl,
                              width: 48,
                              height: 48,
                              fit: BoxFit.cover,
                              errorBuilder: (_, __, ___) => Text(
                                firstLetter,
                                style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                    color: AppTheme.primaryColor),
                              ),
                            ),
                          )
                        : Text(
                            firstLetter,
                            style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                color: AppTheme.primaryColor),
                          ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          category['name'] ?? '',
                          style: const TextStyle(
                              fontSize: 14, fontWeight: FontWeight.w600),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 2),
                        Row(
                          children: [
                            Text(
                              'الرابط: ${category['slug'] ?? '---'}',
                              style: TextStyle(
                                  fontSize: 11, color: Colors.grey.shade600),
                            ),
                            if (productCount > 0) ...[
                              const SizedBox(width: 8),
                              Text(
                                '$productCount منتج',
                                style: TextStyle(
                                    fontSize: 11, color: Colors.grey.shade600),
                              ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 2),
                        Row(
                          children: [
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
                            if (category['sortOrder'] != null) ...[
                              const SizedBox(width: 8),
                              Text(
                                'ترتيب: ${category['sortOrder']}',
                                style: TextStyle(
                                    fontSize: 11, color: Colors.grey.shade600),
                              ),
                            ],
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
                      icon: Icons.edit,
                      label: 'تعديل',
                      color: AppTheme.infoColor,
                      onTap: () => _showCategoryForm(category: category),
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
                      onTap: () => _toggleActive(category),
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
