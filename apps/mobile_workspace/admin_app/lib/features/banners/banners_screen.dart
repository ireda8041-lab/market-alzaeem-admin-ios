import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../providers.dart';

class BannersState {
  final List<Map<String, dynamic>> banners;
  final bool initialLoading;
  final String? error;
  final String filterStatus;

  const BannersState({
    this.banners = const [],
    this.initialLoading = true,
    this.error,
    this.filterStatus = 'all',
  });

  List<Map<String, dynamic>> get filteredBanners {
    if (filterStatus == 'all') return banners;
    if (filterStatus == 'active') return banners.where((b) => b['isActive'] == true).toList();
    if (filterStatus == 'inactive') return banners.where((b) => b['isActive'] != true).toList();
    return banners;
  }

  BannersState copyWith({
    List<Map<String, dynamic>>? banners,
    bool? initialLoading,
    String? error,
    String? filterStatus,
    bool clearError = false,
  }) =>
      BannersState(
        banners: banners ?? this.banners,
        initialLoading: initialLoading ?? this.initialLoading,
        error: clearError ? null : (error ?? this.error),
        filterStatus: filterStatus ?? this.filterStatus,
      );
}

class BannersNotifier extends StateNotifier<BannersState> {
  final Ref _ref;

  BannersNotifier(this._ref) : super(const BannersState()) {
    _fetchBanners();
  }

  Future<void> _fetchBanners() async {
    try {
      final service = _ref.read(adminBannerServiceProvider);
      final banners = await service.getBanners();
      state = state.copyWith(
        banners: banners,
        initialLoading: false,
      );
    } catch (e) {
      state = state.copyWith(
        initialLoading: false,
        error: e.toString(),
      );
    }
  }

  Future<void> loadBanners() async {
    state = state.copyWith(initialLoading: true, error: null);
    await _fetchBanners();
  }

  void setFilter(String status) {
    state = state.copyWith(filterStatus: status);
  }

  Future<bool> createBanner(Map<String, dynamic> data) async {
    try {
      final service = _ref.read(adminBannerServiceProvider);
      await service.createBanner(data);
      await _fetchBanners();
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  Future<bool> updateBanner(int id, Map<String, dynamic> data) async {
    try {
      final service = _ref.read(adminBannerServiceProvider);
      await service.updateBanner(id, data);
      await _fetchBanners();
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  Future<bool> deleteBanner(int id) async {
    try {
      final service = _ref.read(adminBannerServiceProvider);
      await service.deleteBanner(id);
      state = state.copyWith(
        banners: state.banners.where((b) => b['id'] != id).toList(),
      );
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  Future<bool> toggleBanner(int id, bool isActive) async {
    try {
      final service = _ref.read(adminBannerServiceProvider);
      await service.toggleBanner(id, isActive);
      state = state.copyWith(
        banners: state.banners.map((b) {
          if (b['id'] == id) {
            return {...b, 'isActive': isActive};
          }
          return b;
        }).toList(),
      );
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  Future<bool> reorderBanners(int oldIndex, int newIndex) async {
    if (oldIndex < newIndex) newIndex -= 1;
    final list = List<Map<String, dynamic>>.from(state.banners);
    final item = list.removeAt(oldIndex);
    list.insert(newIndex, item);
    state = state.copyWith(banners: list);

    try {
      final service = _ref.read(adminBannerServiceProvider);
      await service.reorderBanners(list.map((b) => b['id'] as int).toList());
      return true;
    } catch (e) {
      await _fetchBanners();
      return false;
    }
  }
}

final bannersProvider = StateNotifierProvider<BannersNotifier, BannersState>((ref) {
  return BannersNotifier(ref);
});

class BannersScreen extends ConsumerStatefulWidget {
  const BannersScreen({super.key});

  @override
  ConsumerState<BannersScreen> createState() => _BannersScreenState();
}

class _BannersScreenState extends ConsumerState<BannersScreen> {
  int? _expandedIndex;

  Future<void> _onRefresh() async {
    _expandedIndex = null;
    ref.read(bannersProvider.notifier).loadBanners();
  }

  Future<void> _toggleActive(Map<String, dynamic> banner) async {
    final id = banner['id'] as int;
    final isActive = !(banner['isActive'] == true);
    try {
      final success = await ref.read(bannersProvider.notifier).toggleBanner(id, isActive);
      if (mounted && success) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(isActive ? 'تم تفعيل البنر' : 'تم تعطيل البنر'),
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

  Future<void> _deleteBanner(Map<String, dynamic> banner) async {
    final id = banner['id'] as int;
    final title = banner['title'] as String? ?? '';
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('حذف البنر'),
        content: Text('هل أنت متأكد من حذف البنر "$title"؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('حذف', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );
    if (confirm != true) return;

    try {
      final success = await ref.read(bannersProvider.notifier).deleteBanner(id);
      if (mounted && success) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('تم حذف البنر'),
          backgroundColor: AppTheme.successColor,
        ));
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('حدث خطأ أثناء الحذف'),
          backgroundColor: AppTheme.errorColor,
        ));
      }
    }
  }

  Future<void> _showBannerForm({Map<String, dynamic>? banner}) async {
    final isEdit = banner != null;
    final titleCtrl = TextEditingController(text: banner?['title'] as String? ?? '');
    final subtitleCtrl = TextEditingController(text: banner?['subtitle'] as String? ?? '');
    final imageUrlCtrl = TextEditingController(text: banner?['imageUrl'] as String? ?? '');
    final linkCtrl = TextEditingController(text: banner?['link'] as String? ?? '');
    final formKey = GlobalKey<FormState>();
    String type = banner?['type'] as String? ?? 'main';

    final result = await showDialog<bool>(
      context: context,
      builder: (ctx) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: Text(isEdit ? 'تعديل البنر' : 'إضافة بنر جديد'),
          content: Form(
            key: formKey,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextFormField(
                    controller: titleCtrl,
                    textDirection: TextDirection.rtl,
                    decoration: const InputDecoration(
                      labelText: 'العنوان',
                      border: OutlineInputBorder(),
                    ),
                    validator: (v) => v == null || v.trim().isEmpty ? 'الحقل مطلوب' : null,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: subtitleCtrl,
                    textDirection: TextDirection.rtl,
                    decoration: const InputDecoration(
                      labelText: 'العنوان الفرعي',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: imageUrlCtrl,
                    textDirection: TextDirection.ltr,
                    decoration: const InputDecoration(
                      labelText: 'رابط الصورة',
                      border: OutlineInputBorder(),
                    ),
                    validator: (v) => v == null || v.trim().isEmpty ? 'الحقل مطلوب' : null,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: linkCtrl,
                    textDirection: TextDirection.ltr,
                    decoration: const InputDecoration(
                      labelText: 'رابط الوجهة',
                      border: OutlineInputBorder(),
                      hintText: 'اختياري',
                    ),
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    value: type,
                    decoration: const InputDecoration(
                      labelText: 'نوع البنر',
                      border: OutlineInputBorder(),
                    ),
                    items: const [
                      DropdownMenuItem(value: 'main', child: Text('رئيسي')),
                      DropdownMenuItem(value: 'promo', child: Text('ترويجي')),
                      DropdownMenuItem(value: 'seasonal', child: Text('موسمي')),
                    ],
                    onChanged: (v) {
                      setState(() => type = v!);
                    },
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
                  'title': titleCtrl.text.trim(),
                  'subtitle': subtitleCtrl.text.trim(),
                  'imageUrl': imageUrlCtrl.text.trim(),
                  'type': type,
                };
                if (linkCtrl.text.trim().isNotEmpty) {
                  data['link'] = linkCtrl.text.trim();
                }

                bool success;
                if (isEdit) {
                  success = await ref.read(bannersProvider.notifier).updateBanner(banner['id'] as int, data);
                } else {
                  success = await ref.read(bannersProvider.notifier).createBanner(data);
                }
                if (ctx.mounted && success) Navigator.pop(ctx, true);
              },
              child: Text(isEdit ? 'حفظ' : 'إضافة'),
            ),
          ],
        ),
      ),
    );

    titleCtrl.dispose();
    subtitleCtrl.dispose();
    imageUrlCtrl.dispose();
    linkCtrl.dispose();

    if (result == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(isEdit ? 'تم تحديث البنر' : 'تم إضافة البنر'),
        backgroundColor: AppTheme.successColor,
      ));
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(bannersProvider);

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('إدارة البنرات'),
          actions: [
            IconButton(
              icon: const Icon(Icons.refresh),
              onPressed: _onRefresh,
            ),
          ],
        ),
        body: Column(
          children: [
            _buildFilterChips(state),
            Expanded(child: _buildBody(state)),
          ],
        ),
        floatingActionButton: FloatingActionButton(
          heroTag: 'add_banner',
          onPressed: () => _showBannerForm(),
          backgroundColor: AppTheme.primaryColor,
          child: const Icon(Icons.add, color: Colors.white),
        ),
      ),
    );
  }

  Widget _buildFilterChips(BannersState state) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
      child: Row(
        children: [
          _buildFilterChip('الكل', 'all', state.filterStatus),
          const SizedBox(width: 8),
          _buildFilterChip('نشط', 'active', state.filterStatus),
          const SizedBox(width: 8),
          _buildFilterChip('غير نشط', 'inactive', state.filterStatus),
        ],
      ),
    );
  }

  Widget _buildFilterChip(String label, String value, String current) {
    final isSelected = current == value;
    return GestureDetector(
      onTap: () => ref.read(bannersProvider.notifier).setFilter(value),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: isSelected ? AppTheme.primaryColor : Colors.grey.shade100,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: isSelected ? Colors.white : Colors.grey.shade700,
            fontWeight: FontWeight.w600,
            fontSize: 13,
          ),
        ),
      ),
    );
  }

  Widget _buildBody(BannersState state) {
    if (state.initialLoading) {
      return ListView.builder(
        itemCount: 6,
        itemBuilder: (_, __) => const Padding(
          padding: EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          child: ShimmerLoading(
            isLoading: true,
            child: ShimmerListTile(),
          ),
        ),
      );
    }

    if (state.error != null && state.banners.isEmpty) {
      return ErrorState(
        message: 'تعذر تحميل البنرات',
        onRetry: () => ref.read(bannersProvider.notifier).loadBanners(),
      );
    }

    if (state.banners.isEmpty) {
      return EmptyState(
        icon: Icons.view_carousel_outlined,
        title: 'لا توجد بنرات',
        subtitle: 'أضف أول بنر للبدء في عرض الإعلانات والترويجات',
        actionLabel: 'إضافة بنر',
        onAction: () => _showBannerForm(),
      );
    }

    final filtered = state.filteredBanners;
    if (filtered.isEmpty) {
      return EmptyState(
        icon: Icons.filter_alt_outlined,
        title: 'لا توجد نتائج',
        subtitle: 'لا توجد بنرات تطابق الفلتر المحدد',
      );
    }

    return RefreshIndicator(
      onRefresh: _onRefresh,
      child: ReorderableListView.builder(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        itemCount: filtered.length,
        onReorderItem: (oldIndex, newIndex) {
          ref.read(bannersProvider.notifier).reorderBanners(oldIndex, newIndex);
        },
        itemBuilder: (context, index) {
          final banner = filtered[index];
          return _buildBannerItem(banner, index, key: ValueKey(banner['id']));
        },
      ),
    );
  }

  Widget _buildBannerItem(Map<String, dynamic> banner, int index, {required Key key}) {
    final isExpanded = _expandedIndex == index;
    final isActive = banner['isActive'] == true;
    final title = banner['title'] as String? ?? '';
    final subtitle = banner['subtitle'] as String? ?? '';
    final imageUrl = banner['imageUrl'] as String? ?? '';
    final type = banner['type'] as String? ?? 'main';
    final sortOrder = banner['sortOrder'] as int? ?? 0;

    String typeLabel;
    switch (type) {
      case 'promo':
        typeLabel = 'ترويجي';
        break;
      case 'seasonal':
        typeLabel = 'موسمي';
        break;
      default:
        typeLabel = 'رئيسي';
    }

    return Dismissible(
      key: key,
      direction: DismissDirection.endToStart,
      background: Container(
        alignment: Alignment.centerRight,
        padding: const EdgeInsets.only(right: 24),
        decoration: BoxDecoration(
          color: AppTheme.errorColor,
          borderRadius: BorderRadius.circular(12),
        ),
        child: const Icon(Icons.delete_outline, color: Colors.white, size: 28),
      ),
      confirmDismiss: (_) async {
        final confirm = await showDialog<bool>(
          context: context,
          builder: (ctx) => AlertDialog(
            title: const Text('حذف البنر'),
            content: Text('هل أنت متأكد من حذف البنر "$title"؟'),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
              TextButton(
                onPressed: () => Navigator.pop(ctx, true),
                child: const Text('حذف', style: TextStyle(color: Colors.red)),
              ),
            ],
          ),
        );
        return confirm ?? false;
      },
      onDismissed: (_) => _deleteBanner(banner),
      child: Card(
        key: ValueKey('card_${banner['id']}'),
        margin: const EdgeInsets.only(bottom: 8),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => setState(() => _expandedIndex = isExpanded ? null : index),
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  children: [
                    ReorderableDragStartListener(
                      index: index,
                      child: Container(
                        padding: const EdgeInsets.all(4),
                        decoration: BoxDecoration(
                          color: Colors.grey.shade100,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(Icons.drag_handle, color: Colors.grey, size: 20),
                      ),
                    ),
                    const SizedBox(width: 12),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: imageUrl.isNotEmpty
                          ? CachedNetworkImage(
                              imageUrl: imageUrl,
                              width: 56,
                              height: 56,
                              fit: BoxFit.cover,
                              placeholder: (_, __) => Container(
                                width: 56,
                                height: 56,
                                color: Colors.grey.shade200,
                                child: const Icon(Icons.image, color: Colors.grey),
                              ),
                              errorWidget: (_, __, ___) => Container(
                                width: 56,
                                height: 56,
                                color: Colors.grey.shade200,
                                child: const Icon(Icons.broken_image, color: Colors.grey),
                              ),
                            )
                          : Container(
                              width: 56,
                              height: 56,
                              color: Colors.grey.shade200,
                              child: const Icon(Icons.image, color: Colors.grey),
                            ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  title,
                                  style: const TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w600,
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              const SizedBox(width: 4),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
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
                                    color: isActive ? AppTheme.successColor : AppTheme.errorColor,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          if (subtitle.isNotEmpty)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 2),
                              child: Text(
                                subtitle,
                                style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: AppTheme.primaryColor.withValues(alpha: 0.1),
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                child: Text(
                                  typeLabel,
                                  style: const TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w600,
                                    color: AppTheme.primaryColor,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                'ترتيب: $sortOrder',
                                style: TextStyle(fontSize: 11, color: Colors.grey.shade500),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    Icon(
                      isExpanded ? Icons.expand_less : Icons.expand_more,
                      color: Colors.grey.shade400,
                      size: 20,
                    ),
                  ],
                ),
              ),
              if (isExpanded)
                Container(
                  decoration: BoxDecoration(
                    color: Colors.grey.shade50,
                    border: Border(top: BorderSide(color: Colors.grey.shade200)),
                  ),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  child: Row(
                    children: [
                      _actionButton(
                        icon: Icons.edit_outlined,
                        label: 'تعديل',
                        color: AppTheme.infoColor,
                        onTap: () => _showBannerForm(banner: banner),
                      ),
                      const SizedBox(width: 12),
                      _actionButton(
                        icon: isActive ? Icons.visibility_off : Icons.visibility,
                        label: isActive ? 'تعطيل' : 'تفعيل',
                        color: isActive ? AppTheme.errorColor : AppTheme.successColor,
                        onTap: () => _toggleActive(banner),
                      ),
                      const SizedBox(width: 12),
                      _actionButton(
                        icon: Icons.delete_outline,
                        label: 'حذف',
                        color: AppTheme.errorColor,
                        onTap: () => _deleteBanner(banner),
                      ),
                    ],
                  ),
                ),
            ],
          ),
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
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
    );
  }
}
