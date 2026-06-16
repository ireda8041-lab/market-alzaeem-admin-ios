import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'stock_transfer_screen.dart';

final branchListProvider = FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  final client = ref.read(apiClientProvider);
  final res = await client.get('/api/admin/branches');
  return List<Map<String, dynamic>>.from(res.data['data']['branches'] ?? []);
});

final inventorySearchProvider = StateProvider<String>((ref) => '');
final inventoryBranchProvider = StateProvider<int?>((ref) => null);

class InventoryState {
  final List<Map<String, dynamic>> items;
  final bool isLoading;
  final bool isLoadingMore;
  final bool hasMore;
  final String? error;

  const InventoryState({
    this.items = const [],
    this.isLoading = false,
    this.isLoadingMore = false,
    this.hasMore = true,
    this.error,
  });

  InventoryState copyWith({
    List<Map<String, dynamic>>? items,
    bool? isLoading,
    bool? isLoadingMore,
    bool? hasMore,
    String? error,
  }) {
    return InventoryState(
      items: items ?? this.items,
      isLoading: isLoading ?? this.isLoading,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
      hasMore: hasMore ?? this.hasMore,
      error: error,
    );
  }
}

class InventoryNotifier extends StateNotifier<InventoryState> {
  final ApiClient _client;
  int _page = 1;
  String _search = '';
  int? _branchId;
  static const int _limit = 20;

  InventoryNotifier(this._client) : super(const InventoryState());

  Future<void> loadInitial({int? branchId, String search = ''}) async {
    _page = 1;
    _search = search;
    _branchId = branchId;
    state = state.copyWith(isLoading: true, error: null);
    try {
      final params = <String, dynamic>{
        'page': '$_page',
        'limit': '$_limit',
      };
      if (branchId != null) params['branchId'] = branchId.toString();
      if (search.isNotEmpty) params['search'] = search;
      final res = await _client.get('/api/admin/inventory', queryParameters: params);
      final items = List<Map<String, dynamic>>.from(res.data['data']['inventory'] ?? []);
      final total = res.data['data']['total'] as int? ?? items.length;
      state = state.copyWith(
        items: items,
        isLoading: false,
        hasMore: _page * _limit < total,
      );
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<void> loadMore() async {
    if (state.isLoadingMore || !state.hasMore) return;
    state = state.copyWith(isLoadingMore: true);
    _page++;
    try {
      final params = <String, dynamic>{
        'page': '$_page',
        'limit': '$_limit',
      };
      if (_branchId != null) params['branchId'] = _branchId.toString();
      if (_search.isNotEmpty) params['search'] = _search;
      final res = await _client.get('/api/admin/inventory', queryParameters: params);
      final newItems = List<Map<String, dynamic>>.from(res.data['data']['inventory'] ?? []);
      final total = res.data['data']['total'] as int? ?? (_page * _limit);
      state = state.copyWith(
        items: [...state.items, ...newItems],
        isLoadingMore: false,
        hasMore: _page * _limit < total,
      );
    } catch (_) {
      _page--;
      state = state.copyWith(isLoadingMore: false);
    }
  }

  Future<void> refresh() async {
    await loadInitial(branchId: _branchId, search: _search);
  }
}

final inventoryProvider = StateNotifierProvider<InventoryNotifier, InventoryState>((ref) {
  final client = ref.read(apiClientProvider);
  return InventoryNotifier(client);
});

class InventoryScreen extends ConsumerStatefulWidget {
  const InventoryScreen({super.key});

  @override
  ConsumerState<InventoryScreen> createState() => _InventoryScreenState();
}

class _InventoryScreenState extends ConsumerState<InventoryScreen> {
  final _searchCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
    _scrollCtrl.addListener(_onScroll);
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  void _load() {
    final branchId = ref.read(inventoryBranchProvider);
    final search = ref.read(inventorySearchProvider);
    ref.read(inventoryProvider.notifier).loadInitial(branchId: branchId, search: search);
  }

  void _onScroll() {
    if (_scrollCtrl.position.pixels >= _scrollCtrl.position.maxScrollExtent - 200) {
      ref.read(inventoryProvider.notifier).loadMore();
    }
  }

  Future<void> _showAdjustDialog(Map<String, dynamic> item) async {
    final qtyCtrl = TextEditingController();
    final noteCtrl = TextEditingController();
    String action = 'add';

    await showDialog(
      context: context,
      builder: (ctx) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: Text('تعديل المخزون - ${(item['product'] as Map?)?['name'] ?? ''}'),
          content: StatefulBuilder(
            builder: (ctx, setDlgState) => Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('المخزون الحالي: ${item['quantity']}', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                const SizedBox(height: 12),
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'add', label: Text('إضافة')),
                    ButtonSegment(value: 'subtract', label: Text('خصم')),
                  ],
                  selected: {action},
                  onSelectionChanged: (v) => setDlgState(() => action = v.first),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: qtyCtrl,
                  keyboardType: TextInputType.number,
                  textDirection: TextDirection.rtl,
                  decoration: const InputDecoration(labelText: 'الكمية', prefixIcon: Icon(Icons.numbers), border: OutlineInputBorder()),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: noteCtrl,
                  textDirection: TextDirection.rtl,
                  decoration: const InputDecoration(labelText: 'ملاحظة (اختياري)', prefixIcon: Icon(Icons.note), border: OutlineInputBorder()),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
            ElevatedButton(
              onPressed: () async {
                final qty = int.tryParse(qtyCtrl.text.trim());
                if (qty == null || qty <= 0) return;
                Navigator.pop(ctx);
                try {
                  final client = ref.read(apiClientProvider);
                  await client.patch('/api/admin/inventory', data: {
                    'action': action == 'add' ? 'add' : 'remove',
                    'productId': item['productId'] ?? (item['product'] as Map?)?['id'],
                    'branchId': item['branchId'],
                    'quantity': qty,
                    'note': noteCtrl.text.trim(),
                  });
                  if (mounted) {
                    ref.read(inventoryProvider.notifier).refresh();
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم التحديث'), backgroundColor: AppTheme.successColor));
                  }
                } catch (e) {
                  if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('خطأ: $e'), backgroundColor: Colors.red));
                }
              },
              child: Text(action == 'add' ? 'إضافة' : 'خصم'),
            ),
          ],
        ),
      ),
    );
    qtyCtrl.dispose();
    noteCtrl.dispose();
  }

  Color _qtyColor(int qty) {
    if (qty == 0) return AppTheme.errorColor;
    if (qty <= 10) return AppTheme.warningColor;
    return AppTheme.successColor;
  }

  Color _qtyBgColor(int qty) {
    if (qty == 0) return AppTheme.errorColor.withValues(alpha: 0.12);
    if (qty <= 10) return AppTheme.warningColor.withValues(alpha: 0.12);
    return AppTheme.successColor.withValues(alpha: 0.12);
  }

  @override
  Widget build(BuildContext context) {
    final branchesAsync = ref.watch(branchListProvider);
    final selectedBranch = ref.watch(inventoryBranchProvider);
    final inventoryState = ref.watch(inventoryProvider);

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('المخزون'),
        ),
        body: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
              child: TextField(
                controller: _searchCtrl,
                textDirection: TextDirection.rtl,
                decoration: InputDecoration(
                  hintText: 'بحث باسم المنتج...',
                  prefixIcon: const Icon(Icons.search),
                  suffixIcon: _searchCtrl.text.isNotEmpty
                      ? IconButton(icon: const Icon(Icons.clear), onPressed: () { _searchCtrl.clear(); ref.read(inventorySearchProvider.notifier).state = ''; ref.read(inventoryBranchProvider.notifier).state = selectedBranch; _load(); })
                      : null,
                  isDense: true,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                ),
                onChanged: (v) {
                  ref.read(inventorySearchProvider.notifier).state = v;
                  _load();
                },
              ),
            ),
            branchesAsync.when(
              data: (branches) => branches.isEmpty
                  ? const SizedBox.shrink()
                  : SizedBox(
                      height: 44,
                      child: ListView.builder(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        itemCount: branches.length,
                        itemBuilder: (_, i) {
                          final b = branches[i];
                          final isSelected = selectedBranch == b['id'];
                          return Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 4),
                            child: ChoiceChip(
                              label: Text(b['name'] ?? ''),
                              selected: isSelected,
                              onSelected: (_) {
                                ref.read(inventoryBranchProvider.notifier).state = isSelected ? null : b['id'] as int?;
                                _load();
                              },
                              selectedColor: AppTheme.primaryLight,
                            ),
                          );
                        },
                      ),
                    ),
              loading: () => const SizedBox(height: 44),
              error: (_, __) => const SizedBox(height: 44),
            ),
            Expanded(
              child: inventoryState.isLoading
                  ? const Center(child: CircularProgressIndicator())
                  : inventoryState.error != null
                      ? ErrorState(message: inventoryState.error!, onRetry: _load)
                      : inventoryState.items.isEmpty
                          ? EmptyState(icon: Icons.inventory_2_outlined, title: 'لا توجد منتجات في المخزون', subtitle: 'جرب تغيير الفرع أو البحث')
                          : RefreshIndicator(
                              onRefresh: () => ref.read(inventoryProvider.notifier).refresh(),
                              child: ListView.builder(
                                controller: _scrollCtrl,
                                padding: const EdgeInsets.fromLTRB(12, 4, 12, 80),
                                itemCount: inventoryState.items.length + (inventoryState.isLoadingMore ? 1 : 0),
                                itemBuilder: (_, i) {
                                  if (i == inventoryState.items.length) {
                                    return const Padding(
                                      padding: EdgeInsets.all(16),
                                      child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
                                    );
                                  }
                                  final item = inventoryState.items[i];
                                  final product = item['product'] as Map<String, dynamic>?;
                                  final qty = item['quantity'] as int? ?? 0;
                                  final warehouse = item['warehouseLocation'] as String? ?? item['warehouse'] as String? ?? '';
                                  return Card(
                                    margin: const EdgeInsets.only(bottom: 8),
                                    child: InkWell(
                                      borderRadius: BorderRadius.circular(16),
                                      onTap: () => _showAdjustDialog(item),
                                      child: Padding(
                                        padding: const EdgeInsets.all(12),
                                        child: Row(
                                          children: [
                                            Expanded(
                                              child: Column(
                                                crossAxisAlignment: CrossAxisAlignment.start,
                                                children: [
                                                  Text(product?['name'] ?? 'بدون اسم', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                                                  const SizedBox(height: 4),
                                                  Row(
                                                    children: [
                                                      Text('SKU: ${product?['sku'] ?? '-'}', style: TextStyle(color: Colors.grey.shade600, fontSize: 12)),
                                                      if (warehouse.isNotEmpty) ...[
                                                        const SizedBox(width: 12),
                                                        Icon(Icons.location_on_outlined, size: 12, color: Colors.grey.shade500),
                                                        const SizedBox(width: 2),
                                                        Text(warehouse, style: TextStyle(color: Colors.grey.shade500, fontSize: 12)),
                                                      ],
                                                    ],
                                                  ),
                                                ],
                                              ),
                                            ),
                                            Container(
                                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                                              decoration: BoxDecoration(
                                                color: _qtyBgColor(qty),
                                                borderRadius: BorderRadius.circular(10),
                                              ),
                                              child: Text('$qty', style: TextStyle(fontWeight: FontWeight.bold, color: _qtyColor(qty), fontSize: 15)),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  );
                                },
                              ),
                            ),
            ),
          ],
        ),
        floatingActionButton: FloatingActionButton(
          heroTag: 'stockTransfer',
          backgroundColor: AppTheme.primaryColor,
          onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const StockTransferScreen())),
          child: const Icon(Icons.swap_horiz, color: Colors.white),
        ),
      ),
    );
  }
}
