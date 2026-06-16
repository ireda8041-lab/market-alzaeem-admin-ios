import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';

// -------- Helpers --------
String _methodLabel(String m) {
  switch (m) {
    case 'CARD': return 'بطاقة ائتمان';
    case 'BANK_TRANSFER': return 'تحويل بنكي';
    case 'WALLET': return 'المحفظة';
    case 'COD': return 'الدفع عند الاستلام';
    default: return m;
  }
}

String _statusLabel(String s) {
  switch (s) {
    case 'COMPLETED': return 'مكتمل';
    case 'PENDING': return 'قيد الانتظار';
    case 'FAILED': return 'فاشل';
    case 'REFUNDED': return 'مسترجع';
    case 'APPROVED': return 'معتمد';
    case 'REJECTED': return 'مرفوض';
    default: return s;
  }
}

Color _statusColor(String s) {
  switch (s) {
    case 'COMPLETED': case 'APPROVED': return const Color(0xFF059669);
    case 'PENDING': return const Color(0xFFF59E0B);
    case 'FAILED': case 'REJECTED': return const Color(0xFFEF4444);
    case 'REFUNDED': return const Color(0xFF6366F1);
    default: return Colors.grey;
  }
}

IconData _methodIcon(String m) {
  switch (m) {
    case 'CARD': return Icons.credit_card;
    case 'BANK_TRANSFER': return Icons.account_balance;
    case 'WALLET': return Icons.account_balance_wallet;
    case 'COD': return Icons.money;
    default: return Icons.payment;
  }
}

String _formatDate(String iso) {
  try {
    final dt = DateTime.parse(iso);
    return DateFormat('yyyy/MM/dd HH:mm', 'ar').format(dt);
  } catch (_) {
    return iso;
  }
}

// -------- Models --------
class _Transaction {
  final int id;
  final String orderNumber;
  final String userName;
  final double amount;
  final String method;
  final String status;
  final String createdAt;
  _Transaction({
    required this.id, required this.orderNumber, required this.userName,
    required this.amount, required this.method, required this.status, required this.createdAt,
  });
  factory _Transaction.fromJson(Map<String, dynamic> j) => _Transaction(
    id: j['id'] as int,
    orderNumber: j['orderNumber'] as String? ?? '',
    userName: j['userName'] as String? ?? '',
    amount: (j['amount'] as num?)?.toDouble() ?? 0,
    method: j['method'] as String? ?? '',
    status: j['status'] as String? ?? '',
    createdAt: j['createdAt'] as String? ?? '',
  );
}

class _BankTransfer {
  final int id;
  final String orderNumber;
  final double amount;
  final String receiptImage;
  final String note;
  final String userName;
  final String status;
  final String createdAt;
  _BankTransfer({
    required this.id, required this.orderNumber, required this.amount,
    required this.receiptImage, required this.note, required this.userName,
    required this.status, required this.createdAt,
  });
  factory _BankTransfer.fromJson(Map<String, dynamic> j) => _BankTransfer(
    id: j['id'] as int,
    orderNumber: j['orderNumber'] as String? ?? '',
    amount: (j['amount'] as num?)?.toDouble() ?? 0,
    receiptImage: j['receiptImage'] as String? ?? '',
    note: j['note'] as String? ?? '',
    userName: j['userName'] as String? ?? '',
    status: j['status'] as String? ?? '',
    createdAt: j['createdAt'] as String? ?? '',
  );
}

class _PaymentStats {
  final double totalToday;
  final double totalPending;
  final double totalFailed;
  _PaymentStats({required this.totalToday, required this.totalPending, required this.totalFailed});
  factory _PaymentStats.fromJson(Map<String, dynamic>? j) => _PaymentStats(
    totalToday: (j?['totalToday'] as num?)?.toDouble() ?? 0,
    totalPending: (j?['totalPending'] as num?)?.toDouble() ?? 0,
    totalFailed: (j?['totalFailed'] as num?)?.toDouble() ?? 0,
  );
}

// -------- Providers --------
final _searchProvider = StateProvider.autoDispose<String>((ref) => '');

final _transactionsProvider = FutureProvider.autoDispose<({List<_Transaction> transactions, _PaymentStats stats})>((ref) async {
  final search = ref.watch(_searchProvider);
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/admin/payments/transactions', queryParameters: {
    'page': '1', 'limit': '20', if (search.isNotEmpty) 'search': search,
  });
  if (response.data['success'] != true) throw Exception('فشل تحميل المعاملات');
  final data = response.data['data'] as Map<String, dynamic>;
  final transactions = (data['transactions'] as List?)?.map((e) => _Transaction.fromJson(e)).toList() ?? [];
  final stats = _PaymentStats.fromJson(data['stats'] as Map<String, dynamic>?);
  return (transactions: transactions, stats: stats);
});

final _bankTransfersProvider = FutureProvider.autoDispose<List<_BankTransfer>>((ref) async {
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/admin/payments/bank-transfers', queryParameters: {'status': 'PENDING'});
  if (response.data['success'] != true) throw Exception('فشل تحميل التحويلات البنكية');
  final data = response.data['data'] as Map<String, dynamic>;
  return (data['transfers'] as List?)?.map((e) => _BankTransfer.fromJson(e)).toList() ?? [];
});

final _invoicesProvider = FutureProvider.autoDispose<List<_Transaction>>((ref) async {
  final search = ref.watch(_searchProvider);
  final client = ref.read(apiClientProvider);
  final response = await client.get('/api/admin/payments/transactions', queryParameters: {
    'page': '1', 'limit': '20', if (search.isNotEmpty) 'search': search,
  });
  if (response.data['success'] != true) throw Exception('فشل تحميل الفواتير');
  final data = response.data['data'] as Map<String, dynamic>;
  return (data['transactions'] as List?)?.map((e) => _Transaction.fromJson(e)).toList() ?? [];
});

// -------- Main Screen --------
class PaymentsScreen extends ConsumerStatefulWidget {
  const PaymentsScreen({super.key});
  @override
  ConsumerState<PaymentsScreen> createState() => _PaymentsScreenState();
}

class _PaymentsScreenState extends ConsumerState<PaymentsScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    _tabController.addListener(() {
      if (!_tabController.indexIsChanging) setState(() {});
    });
  }

  @override
  void dispose() {
    _tabController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  void _onSearch(String query) {
    ref.read(_searchProvider.notifier).state = query;
  }

  Future<void> _refresh() {
    ref.invalidate(_transactionsProvider);
    ref.invalidate(_bankTransfersProvider);
    ref.invalidate(_invoicesProvider);
    return Future.wait([
      ref.refresh(_transactionsProvider.future),
      ref.refresh(_bankTransfersProvider.future),
      ref.refresh(_invoicesProvider.future),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final statsAsync = ref.watch(_transactionsProvider);
    return Scaffold(
      appBar: AppBar(
        title: const Text('إدارة المدفوعات', style: TextStyle(fontWeight: FontWeight.bold)),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(180),
          child: Column(
            children: [
              // Stats cards
              statsAsync.when(
                data: (result) => _StatsRow(stats: result.stats),
                loading: () => const SizedBox(height: 72),
                error: (_, __) => const SizedBox(height: 72),
              ),
              // Search field
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 0, 12, 4),
                child: TextField(
                  controller: _searchController,
                  decoration: InputDecoration(
                    hintText: 'بحث برقم الطلب أو اسم العميل...',
                    prefixIcon: const Icon(Icons.search, size: 20),
                    suffixIcon: _searchController.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear, size: 18),
                            onPressed: () { _searchController.clear(); _onSearch(''); },
                          )
                        : null,
                    filled: true,
                    fillColor: Colors.grey.shade100,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                    contentPadding: const EdgeInsets.symmetric(vertical: 10),
                  ),
                  style: const TextStyle(fontSize: 14),
                  onSubmitted: _onSearch,
                ),
              ),
              TabBar(
                controller: _tabController,
                tabs: const [
                  Tab(text: 'كل المعاملات'),
                  Tab(text: 'قيد المراجعة'),
                  Tab(text: 'الفواتير'),
                ],
                indicatorColor: const Color(0xFF1F2937),
                labelColor: const Color(0xFF1F2937),
                unselectedLabelColor: Colors.grey,
                labelStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _TransactionsTab(onRefresh: _refresh),
          _BankTransfersTab(onRefresh: _refresh),
          _InvoicesTab(onRefresh: _refresh),
        ],
      ),
    );
  }
}

// -------- Stats Row --------
class _StatsRow extends StatelessWidget {
  final _PaymentStats stats;
  const _StatsRow({required this.stats});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      child: Row(
        children: [
          Expanded(child: _StatCard(
            icon: Icons.today, label: 'اليوم', amount: stats.totalToday,
            color: const Color(0xFF059669), bgColor: const Color(0xFFD1FAE5),
          )),
          const SizedBox(width: 8),
          Expanded(child: _StatCard(
            icon: Icons.hourglass_empty, label: 'قيد الانتظار', amount: stats.totalPending,
            color: const Color(0xFFD97706), bgColor: const Color(0xFFFEF3C7),
          )),
          const SizedBox(width: 8),
          Expanded(child: _StatCard(
            icon: Icons.cancel_outlined, label: 'فاشل', amount: stats.totalFailed,
            color: const Color(0xFFDC2626), bgColor: const Color(0xFFFEE2E2),
          )),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final double amount;
  final Color color;
  final Color bgColor;
  const _StatCard({required this.icon, required this.label, required this.amount, required this.color, required this.bgColor});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(color: bgColor, borderRadius: BorderRadius.circular(12)),
      child: Column(
        children: [
          Icon(icon, color: color, size: 20),
          const SizedBox(height: 4),
          Text(amount.toStringAsFixed(2), style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: color)),
          Text(label, style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w500)),
        ],
      ),
    );
  }
}

// -------- Transactions Tab --------
class _TransactionsTab extends ConsumerWidget {
  final Future<void> Function() onRefresh;
  const _TransactionsTab({required this.onRefresh});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(_transactionsProvider);
    return async.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerLoading(child: Column(children: [
          ShimmerProductCard(), SizedBox(height: 8), ShimmerProductCard(), SizedBox(height: 8), ShimmerProductCard(),
        ])),
      ),
      error: (err, stack) => ErrorState(
        message: 'فشل تحميل المعاملات',
        onRetry: () => ref.invalidate(_transactionsProvider),
      ),
      data: (result) {
        if (result.transactions.isEmpty) {
          return RefreshIndicator(
            onRefresh: onRefresh,
            child: ListView(
              children: const [SizedBox(height: 200, child: EmptyState(icon: Icons.receipt_long, title: 'لا توجد معاملات', subtitle: 'لم يتم العثور على أي معاملة'))],
            ),
          );
        }
        return RefreshIndicator(
          onRefresh: onRefresh,
          child: ListView.builder(
            padding: const EdgeInsets.all(12),
            itemCount: result.transactions.length,
            itemBuilder: (_, i) => _TransactionCard(tx: result.transactions[i]),
          ),
        );
      },
    );
  }
}

// -------- Transaction Card --------
class _TransactionCard extends StatelessWidget {
  final _Transaction tx;
  const _TransactionCard({required this.tx});

  Color _statusBgColor(Color c) => c.withValues(alpha: 0.12);

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      elevation: 1,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: () => _showDetail(context),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(
              children: [
                Icon(_methodIcon(tx.method), size: 16, color: Colors.grey),
                const SizedBox(width: 6),
                Text(tx.orderNumber, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                const Spacer(),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: _statusBgColor(_statusColor(tx.status)),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(_statusLabel(tx.status), style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: _statusColor(tx.status))),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                const Icon(Icons.person_outline, size: 16, color: Colors.grey),
                const SizedBox(width: 6),
                Expanded(child: Text(tx.userName, style: const TextStyle(fontSize: 13))),
                Text('${tx.amount.toStringAsFixed(2)} ج.م', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
              ],
            ),
            const SizedBox(height: 6),
            Row(
              children: [
                Text(_methodLabel(tx.method), style: const TextStyle(fontSize: 12, color: Colors.grey)),
                const Spacer(),
                Text(_formatDate(tx.createdAt), style: const TextStyle(fontSize: 12, color: Colors.grey)),
              ],
            ),
          ]),
        ),
      ),
    );
  }

  void _showDetail(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => DraggableScrollableSheet(
        initialChildSize: 0.55,
        maxChildSize: 0.8,
        minChildSize: 0.4,
        expand: false,
        builder: (_, scrollController) => Padding(
          padding: const EdgeInsets.all(16),
          child: ListView(
            controller: scrollController,
            children: [
              Center(child: Text(tx.orderNumber, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold))),
              const SizedBox(height: 4),
              Center(child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  color: _statusBgColor(_statusColor(tx.status)),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(_statusLabel(tx.status), style: TextStyle(color: _statusColor(tx.status), fontWeight: FontWeight.w600)),
              )),
              const SizedBox(height: 20),
              _detailRow(Icons.person, 'العميل', tx.userName),
              _detailRow(Icons.payment, 'طريقة الدفع', _methodLabel(tx.method)),
              _detailRow(Icons.monetization_on, 'المبلغ', '${tx.amount.toStringAsFixed(2)} ج.م'),
              _detailRow(Icons.receipt, 'رقم المعاملة', '#${tx.id}'),
              _detailRow(Icons.calendar_today, 'التاريخ', _formatDate(tx.createdAt)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _detailRow(IconData icon, String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        children: [
          Icon(icon, size: 18, color: Colors.grey),
          const SizedBox(width: 8),
          Text('$label: ', style: const TextStyle(fontSize: 13, color: Colors.grey)),
          Expanded(child: Text(value, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500))),
        ],
      ),
    );
  }
}

// -------- Bank Transfers Tab --------
class _BankTransfersTab extends ConsumerWidget {
  final Future<void> Function() onRefresh;
  const _BankTransfersTab({required this.onRefresh});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(_bankTransfersProvider);
    return async.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerLoading(child: Column(children: [
          ShimmerProductCard(), SizedBox(height: 8), ShimmerProductCard(), SizedBox(height: 8), ShimmerProductCard(),
        ])),
      ),
      error: (err, stack) => ErrorState(
        message: 'فشل تحميل التحويلات البنكية',
        onRetry: () => ref.invalidate(_bankTransfersProvider),
      ),
      data: (transfers) {
        if (transfers.isEmpty) {
          return RefreshIndicator(
            onRefresh: onRefresh,
            child: ListView(
              children: const [SizedBox(height: 200, child: EmptyState(icon: Icons.account_balance, title: 'لا توجد تحويلات', subtitle: 'لا توجد تحويلات بنكية قيد المراجعة'))],
            ),
          );
        }
        return RefreshIndicator(
          onRefresh: onRefresh,
          child: ListView.builder(
            padding: const EdgeInsets.all(12),
            itemCount: transfers.length,
            itemBuilder: (_, i) => _BankTransferCard(transfer: transfers[i], onRefresh: onRefresh),
          ),
        );
      },
    );
  }
}

// -------- Bank Transfer Card --------
class _BankTransferCard extends ConsumerWidget {
  final _BankTransfer transfer;
  final Future<void> Function() onRefresh;
  const _BankTransferCard({required this.transfer, required this.onRefresh});

  Future<void> _handleAction(BuildContext context, WidgetRef ref, String status) async {
    final noteController = TextEditingController();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(status == 'APPROVED' ? 'اعتماد التحويل؟' : 'رفض التحويل؟'),
        content: TextField(
          controller: noteController,
          decoration: const InputDecoration(labelText: 'ملاحظة (اختياري)', border: OutlineInputBorder()),
          maxLines: 2,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('إلغاء')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: status == 'APPROVED' ? const Color(0xFF059669) : const Color(0xFFEF4444)),
            child: Text(status == 'APPROVED' ? 'اعتماد' : 'رفض', style: const TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      final client = ref.read(apiClientProvider);
      await client.patch('/api/admin/payments/bank-transfers/${transfer.id}', data: {
        'status': status,
        'adminNote': noteController.text,
      });
      ref.invalidate(_bankTransfersProvider);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(status == 'APPROVED' ? 'تم اعتماد التحويل' : 'تم رفض التحويل'),
        ));
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('فشل: $e'), backgroundColor: Colors.red));
      }
    }
    noteController.dispose();
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      elevation: 1,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(
            children: [
              const Icon(Icons.account_balance, size: 16, color: Colors.grey),
              const SizedBox(width: 6),
              Text(transfer.orderNumber, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xFFF59E0B).withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Text('قيد المراجعة', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFFF59E0B))),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              const Icon(Icons.person_outline, size: 16, color: Colors.grey),
              const SizedBox(width: 6),
              Expanded(child: Text(transfer.userName, style: const TextStyle(fontSize: 13))),
              Text('${transfer.amount.toStringAsFixed(2)} ج.م', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
            ],
          ),
          if (transfer.note.isNotEmpty) ...[
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: Colors.blue.shade50, borderRadius: BorderRadius.circular(8)),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.note_alt_outlined, size: 16, color: Colors.blue),
                  const SizedBox(width: 6),
                  Expanded(child: Text(transfer.note, style: TextStyle(fontSize: 12, color: Colors.blue.shade800))),
                ],
              ),
            ),
          ],
          if (transfer.receiptImage.isNotEmpty) ...[
            const SizedBox(height: 8),
            GestureDetector(
              onTap: () => _showReceiptImage(context),
              child: Container(
                height: 120,
                width: double.infinity,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(8),
                  image: DecorationImage(image: NetworkImage(transfer.receiptImage), fit: BoxFit.cover),
                  border: Border.all(color: Colors.grey.shade300),
                ),
                child: Container(
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(8),
                    color: Colors.black26,
                  ),
                  child: const Center(child: Icon(Icons.zoom_in, color: Colors.white, size: 28)),
                ),
              ),
            ),
          ],
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: SizedBox(
                  height: 40,
                  child: ElevatedButton.icon(
                    onPressed: () => _handleAction(context, ref, 'APPROVED'),
                    icon: const Icon(Icons.check, size: 18),
                    label: const Text('اعتماد'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF059669),
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: SizedBox(
                  height: 40,
                  child: ElevatedButton.icon(
                    onPressed: () => _handleAction(context, ref, 'REJECTED'),
                    icon: const Icon(Icons.close, size: 18),
                    label: const Text('رفض'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFFEF4444),
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ]),
      ),
    );
  }

  void _showReceiptImage(BuildContext context) {
    showDialog(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        child: GestureDetector(
          onTap: () => Navigator.pop(ctx),
          child: InteractiveViewer(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: Image.network(transfer.receiptImage, fit: BoxFit.contain),
            ),
          ),
        ),
      ),
    );
  }
}

// -------- Invoices Tab --------
class _InvoicesTab extends ConsumerWidget {
  final Future<void> Function() onRefresh;
  const _InvoicesTab({required this.onRefresh});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(_invoicesProvider);
    return async.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerLoading(child: Column(children: [
          ShimmerProductCard(), SizedBox(height: 8), ShimmerProductCard(), SizedBox(height: 8), ShimmerProductCard(),
        ])),
      ),
      error: (err, stack) => ErrorState(
        message: 'فشل تحميل الفواتير',
        onRetry: () => ref.invalidate(_invoicesProvider),
      ),
      data: (invoices) {
        if (invoices.isEmpty) {
          return RefreshIndicator(
            onRefresh: onRefresh,
            child: ListView(
              children: const [SizedBox(height: 200, child: EmptyState(icon: Icons.description, title: 'لا توجد فواتير', subtitle: 'لم يتم العثور على أي فاتورة'))],
            ),
          );
        }
        return RefreshIndicator(
          onRefresh: onRefresh,
          child: ListView.builder(
            padding: const EdgeInsets.all(12),
            itemCount: invoices.length,
            itemBuilder: (_, i) => _InvoiceCard(invoice: invoices[i]),
          ),
        );
      },
    );
  }
}

// -------- Invoice Card --------
class _InvoiceCard extends StatelessWidget {
  final _Transaction invoice;
  const _InvoiceCard({required this.invoice});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      elevation: 1,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: () => _showInvoiceDetail(context),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: const Color(0xFF1F2937),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(invoice.orderNumber, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.white)),
                ),
                const Spacer(),
                Text(_formatDate(invoice.createdAt), style: const TextStyle(fontSize: 11, color: Colors.grey)),
              ],
            ),
            const Divider(height: 16),
            Row(
              children: [
                const Icon(Icons.person_outline, size: 16, color: Colors.grey),
                const SizedBox(width: 6),
                Expanded(child: Text(invoice.userName, style: const TextStyle(fontSize: 13))),
                const Spacer(),
                Text(_methodLabel(invoice.method), style: const TextStyle(fontSize: 12, color: Colors.grey)),
              ],
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Text('الإجمالي:', style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                const Spacer(),
                Text('${invoice.amount.toStringAsFixed(2)} ج.م', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
              ],
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: _statusBgColor(_statusColor(invoice.status)),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(_statusLabel(invoice.status), style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: _statusColor(invoice.status))),
                ),
                const Spacer(),
                Icon(Icons.description_outlined, size: 16, color: Colors.grey.shade400),
                const SizedBox(width: 4),
                Text('فاتورة', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
              ],
            ),
          ]),
        ),
      ),
    );
  }

  Color _statusBgColor(Color c) => c.withValues(alpha: 0.12);

  void _showInvoiceDetail(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => DraggableScrollableSheet(
        initialChildSize: 0.5,
        maxChildSize: 0.75,
        minChildSize: 0.35,
        expand: false,
        builder: (_, scrollController) => Padding(
          padding: const EdgeInsets.all(16),
          child: ListView(
            controller: scrollController,
            children: [
              Center(child: Text('فاتورة ${invoice.orderNumber}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold))),
              const SizedBox(height: 4),
              Center(child: Text(_formatDate(invoice.createdAt), style: const TextStyle(fontSize: 13, color: Colors.grey))),
              const SizedBox(height: 20),
              _detailRow(Icons.person, 'العميل', invoice.userName),
              _detailRow(Icons.payment, 'طريقة الدفع', _methodLabel(invoice.method)),
              _detailRow(Icons.monetization_on, 'المبلغ', '${invoice.amount.toStringAsFixed(2)} ج.م'),
              _detailRow(Icons.receipt, 'رقم الفاتورة', '#${invoice.id}'),
              const SizedBox(height: 12),
              const Divider(),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('الإجمالي', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                  Text('${invoice.amount.toStringAsFixed(2)} ج.م', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF059669))),
                ],
              ),
              const SizedBox(height: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: _statusBgColor(_statusColor(invoice.status)),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(_statusLabel(invoice.status), style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: _statusColor(invoice.status))),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _detailRow(IconData icon, String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        children: [
          Icon(icon, size: 18, color: Colors.grey),
          const SizedBox(width: 8),
          Text('$label: ', style: const TextStyle(fontSize: 13, color: Colors.grey)),
          Expanded(child: Text(value, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500))),
        ],
      ),
    );
  }
}
