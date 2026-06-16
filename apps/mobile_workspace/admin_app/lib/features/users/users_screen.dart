import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class UsersState {
  final List<Map<String, dynamic>> users;
  final bool initialLoading;
  final bool loadingMore;
  final String? error;
  final int currentPage;
  final bool hasMore;
  final String searchQuery;

  const UsersState({
    this.users = const [],
    this.initialLoading = true,
    this.loadingMore = false,
    this.error,
    this.currentPage = 1,
    this.hasMore = true,
    this.searchQuery = '',
  });

  UsersState copyWith({
    List<Map<String, dynamic>>? users,
    bool? initialLoading,
    bool? loadingMore,
    String? error,
    int? currentPage,
    bool? hasMore,
    String? searchQuery,
    bool clearError = false,
  }) =>
      UsersState(
        users: users ?? this.users,
        initialLoading: initialLoading ?? this.initialLoading,
        loadingMore: loadingMore ?? this.loadingMore,
        error: clearError ? null : (error ?? this.error),
        currentPage: currentPage ?? this.currentPage,
        hasMore: hasMore ?? this.hasMore,
        searchQuery: searchQuery ?? this.searchQuery,
      );
}

class UsersNotifier extends StateNotifier<UsersState> {
  final Ref _ref;
  static const int _limit = 20;

  UsersNotifier(this._ref) : super(const UsersState()) {
    _fetchUsers();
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

  Future<void> _fetchUsers({bool append = false}) async {
    final page = append ? state.currentPage + 1 : 1;
    try {
      final client = _ref.read(apiClientProvider);
      final response = await client.get(
        '/api/admin/users',
        queryParameters: _buildQuery(page: page),
      );
      if (response.data['success'] != true) throw Exception('فشل تحميل المستخدمين');
      final list = (response.data['data']['users'] as List)
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
      final pagination = response.data['data']['pagination'];
      final totalPages = pagination['totalPages'] as int;
      state = state.copyWith(
        users: append ? [...state.users, ...list] : list,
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

  Future<void> loadUsers() async {
    state = state.copyWith(initialLoading: true, error: null);
    await _fetchUsers();
  }

  Future<void> loadMore() async {
    if (state.loadingMore || !state.hasMore) return;
    state = state.copyWith(loadingMore: true);
    await _fetchUsers(append: true);
  }

  void setSearch(String value) {
    state = state.copyWith(searchQuery: value);
    loadUsers();
  }

  Future<void> toggleActive(Map<String, dynamic> user) async {
    final client = _ref.read(apiClientProvider);
    await client.patch('/api/admin/users/${user['id']}', data: {
      'isActive': !(user['isActive'] == true),
    });
    loadUsers();
  }

  Future<void> changeRole(int userId, String newRole) async {
    final client = _ref.read(apiClientProvider);
    await client.patch('/api/admin/users/$userId', data: {
      'role': newRole,
    });
    loadUsers();
  }
}

final usersProvider =
    StateNotifierProvider<UsersNotifier, UsersState>((ref) {
  return UsersNotifier(ref);
});

class UsersScreen extends ConsumerStatefulWidget {
  const UsersScreen({super.key});

  @override
  ConsumerState<UsersScreen> createState() => _UsersScreenState();
}

class _UsersScreenState extends ConsumerState<UsersScreen> {
  final _searchCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();
  int? _expandedIndex;

  static const _roles = [
    'ADMIN',
    'MANAGER',
    'BRANCH_MANAGER',
    'ACCOUNTANT',
    'INVENTORY_MANAGER',
    'DELIVERY_MANAGER',
    'DELIVERY_AGENT',
    'SALES_REP',
    'CUSTOMER',
  ];

  static const _roleLabels = {
    'ADMIN': 'مدير',
    'MANAGER': 'مدير تنفيذي',
    'BRANCH_MANAGER': 'مدير فرع',
    'ACCOUNTANT': 'محاسب',
    'INVENTORY_MANAGER': 'مدير مخزون',
    'DELIVERY_MANAGER': 'مدير توصيل',
    'DELIVERY_AGENT': 'مندوب توصيل',
    'SALES_REP': 'مندوب مبيعات',
    'CUSTOMER': 'عميل',
  };

  @override
  void initState() {
    super.initState();
    _scrollCtrl.addListener(_onScroll);
  }

  void _onScroll() {
    if (_scrollCtrl.position.pixels >=
        _scrollCtrl.position.maxScrollExtent - 200) {
      ref.read(usersProvider.notifier).loadMore();
    }
  }

  Future<void> _onRefresh() async {
    _expandedIndex = null;
    ref.read(usersProvider.notifier).loadUsers();
  }

  void _onSearchChanged(String value) {
    _expandedIndex = null;
    ref.read(usersProvider.notifier).setSearch(value.trim());
  }

  Future<void> _toggleActive(Map<String, dynamic> user) async {
    try {
      await ref.read(usersProvider.notifier).toggleActive(user);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(user['isActive'] == true ? 'تم تعطيل المستخدم' : 'تم تفعيل المستخدم'),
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

  Future<void> _showChangeRoleDialog(Map<String, dynamic> user) async {
    final currentRole = user['role'] as String? ?? 'CUSTOMER';
    String selectedRole = currentRole;

    await showDialog(
      context: context,
      builder: (ctx) => Directionality(
        textDirection: TextDirection.rtl,
        child: StatefulBuilder(
          builder: (context, setDialogState) => AlertDialog(
            title: const Text('تغيير دور المستخدم'),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: _roles.map((role) {
                return RadioListTile<String>(
                  title: Text(_roleLabels[role] ?? role),
                  value: role,
                  groupValue: selectedRole,
                  onChanged: (v) {
                    setDialogState(() => selectedRole = v!);
                  },
                  activeColor: AppTheme.primaryColor,
                );
              }).toList(),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('إلغاء'),
              ),
              ElevatedButton(
                onPressed: () {
                  Navigator.pop(ctx);
                  _changeRole(user['id'] as int, selectedRole);
                },
                child: const Text('حفظ'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _changeRole(int userId, String newRole) async {
    try {
      await ref.read(usersProvider.notifier).changeRole(userId, newRole);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('تم تغيير الدور بنجاح'),
          backgroundColor: AppTheme.successColor,
        ));
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('حدث خطأ أثناء تغيير الدور'),
          backgroundColor: AppTheme.errorColor,
        ));
      }
    }
  }

  String _roleLabel(String? role) {
    return _roleLabels[role] ?? role ?? '---';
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
    final state = ref.watch(usersProvider);

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        appBar: AppBar(title: const Text('إدارة المستخدمين')),
        body: Column(
          children: [
            _buildSearchBar(),
            Expanded(child: _buildBody(state)),
          ],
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
          hintText: 'بحث عن مستخدم...',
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

  Widget _buildBody(UsersState state) {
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

    if (state.error != null && state.users.isEmpty) {
      return ErrorState(
        message: 'تعذر تحميل المستخدمين',
        onRetry: () => ref.read(usersProvider.notifier).loadUsers(),
      );
    }

    if (state.users.isEmpty) {
      return EmptyState(
        icon: Icons.people_outline,
        title: 'لا يوجد مستخدمين',
        subtitle: 'لم يتم العثور على مستخدمين تطابق معايير البحث',
      );
    }

    return RefreshIndicator(
      onRefresh: _onRefresh,
      child: ListView.builder(
        controller: _scrollCtrl,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        itemCount: state.users.length + (state.loadingMore ? 1 : 0),
        itemBuilder: (context, index) {
          if (index == state.users.length) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
            );
          }
          final user = state.users[index];
          return _buildUserItem(user, index);
        },
      ),
    );
  }

  Widget _buildUserItem(Map<String, dynamic> user, int index) {
    final isExpanded = _expandedIndex == index;
    final isActive = user['isActive'] == true;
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
                      Icons.person,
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
                          user['name'] ?? '',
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
                              user['phone'] ?? '---',
                              style: TextStyle(
                                  fontSize: 12, color: Colors.grey.shade600),
                            ),
                          ],
                        ),
                        const SizedBox(height: 2),
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: AppTheme.primaryColor.withValues(alpha: 0.1),
                                borderRadius: BorderRadius.circular(4),
                              ),
                              child: Text(
                                _roleLabel(user['role'] as String?),
                                style: const TextStyle(
                                  fontSize: 10,
                                  color: AppTheme.primaryColor,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                            const SizedBox(width: 6),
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
                                  color: isActive
                                      ? AppTheme.successColor
                                      : AppTheme.errorColor,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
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
                      onTap: () => _toggleActive(user),
                    ),
                    const SizedBox(width: 8),
                    _actionButton(
                      icon: Icons.swap_horiz,
                      label: 'تغيير الدور',
                      color: AppTheme.infoColor,
                      onTap: () => _showChangeRoleDialog(user),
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
