import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

class CustomerDetailScreen extends ConsumerStatefulWidget {
  final int customerId;
  const CustomerDetailScreen({super.key, required this.customerId});

  @override
  ConsumerState<CustomerDetailScreen> createState() => _CustomerDetailScreenState();
}

class _CustomerDetailScreenState extends ConsumerState<CustomerDetailScreen>
    with SingleTickerProviderStateMixin {
  Map<String, dynamic>? _customer;
  List<Map<String, dynamic>> _orders = [];
  List<Map<String, dynamic>> _addresses = [];
  Map<String, dynamic>? _wallet;
  List<Map<String, dynamic>> _transactions = [];
  List<Map<String, dynamic>> _reviews = [];

  bool _loadingCustomer = true;
  bool _loadingOrders = true;
  bool _loadingAddresses = true;
  bool _loadingWallet = true;
  bool _loadingReviews = true;

  String? _customerError;
  String? _ordersError;
  String? _addressesError;
  String? _walletError;
  String? _reviewsError;

  int _ordersPage = 1;
  int _ordersTotalPages = 1;
  bool _loadingMoreOrders = false;
  final _ordersScrollController = ScrollController();

  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
    _ordersScrollController.addListener(_onOrdersScroll);
    _loadCustomer();
    _loadOrders();
    _loadAddresses();
    _loadWallet();
    _loadReviews();
  }

  @override
  void dispose() {
    _tabController.dispose();
    _ordersScrollController.removeListener(_onOrdersScroll);
    _ordersScrollController.dispose();
    super.dispose();
  }

  bool get _hasMoreOrders => _ordersPage < _ordersTotalPages;

  void _onOrdersScroll() {
    if (_ordersScrollController.hasClients &&
        _ordersScrollController.position.pixels >=
            _ordersScrollController.position.maxScrollExtent - 200 &&
        _hasMoreOrders && !_loadingMoreOrders) {
      _loadMoreOrders();
    }
  }

  Future<void> _loadCustomer() async {
    setState(() { _loadingCustomer = true; _customerError = null; });
    try {
      final client = ref.read(apiClientProvider);
      final response = await client.get('/api/admin/users/${widget.customerId}');
      if (response.data['success'] == true) {
        if (!mounted) return;
        setState(() {
          _customer = Map<String, dynamic>.from(response.data['data']['user']);
          _loadingCustomer = false;
        });
      } else {
        throw Exception('فشل تحميل بيانات العميل');
      }
    } catch (e) {
      if (!mounted) return;
      String msg = 'تعذر تحميل بيانات العميل';
      if (e is SocketException) msg = 'تحقق من الاتصال بالإنترنت';
      setState(() { _loadingCustomer = false; _customerError = msg; });
    }
  }

  Future<void> _loadOrders() async {
    setState(() { _loadingOrders = true; _ordersError = null; _ordersPage = 1; });
    try {
      final client = ref.read(apiClientProvider);
      final response = await client.get(
        '/api/admin/users/${widget.customerId}/orders',
        queryParameters: {'page': 1, 'limit': 20},
      );
      if (response.data['success'] == true) {
        if (!mounted) return;
        final data = response.data['data'];
        final list = (data['orders'] as List?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
        final pagination = data['pagination'] as Map<String, dynamic>? ?? {};
        setState(() {
          _orders = list;
          _ordersTotalPages = (pagination['totalPages'] as int? ?? 1);
          _loadingOrders = false;
        });
      } else {
        throw Exception('فشل تحميل الطلبات');
      }
    } catch (e) {
      if (!mounted) return;
      setState(() { _loadingOrders = false; _ordersError = 'تعذر تحميل الطلبات'; });
    }
  }

  Future<void> _loadMoreOrders() async {
    if (_loadingMoreOrders || !_hasMoreOrders) return;
    setState(() => _loadingMoreOrders = true);
    try {
      final nextPage = _ordersPage + 1;
      final client = ref.read(apiClientProvider);
      final response = await client.get(
        '/api/admin/users/${widget.customerId}/orders',
        queryParameters: {'page': nextPage, 'limit': 20},
      );
      if (response.data['success'] == true) {
        if (!mounted) return;
        final data = response.data['data'];
        final list = (data['orders'] as List?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
        final pagination = data['pagination'] as Map<String, dynamic>? ?? {};
        setState(() {
          _orders.addAll(list);
          _ordersPage = nextPage;
          _ordersTotalPages = (pagination['totalPages'] as int? ?? 1);
          _loadingMoreOrders = false;
        });
      }
    } catch (_) {
      if (!mounted) return;
      setState(() => _loadingMoreOrders = false);
    }
  }

  Future<void> _loadAddresses() async {
    setState(() { _loadingAddresses = true; _addressesError = null; });
    try {
      final client = ref.read(apiClientProvider);
      final response = await client.get('/api/admin/users/${widget.customerId}/addresses');
      if (response.data['success'] == true) {
        if (!mounted) return;
        final list = (response.data['data']['addresses'] as List?)
            ?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
        setState(() { _addresses = list; _loadingAddresses = false; });
      } else {
        throw Exception('فشل تحميل العناوين');
      }
    } catch (e) {
      if (!mounted) return;
      setState(() { _loadingAddresses = false; _addressesError = 'تعذر تحميل العناوين'; });
    }
  }

  Future<void> _loadWallet() async {
    setState(() { _loadingWallet = true; _walletError = null; });
    try {
      final client = ref.read(apiClientProvider);
      final response = await client.get('/api/admin/users/${widget.customerId}/wallet');
      if (response.data['success'] == true) {
        if (!mounted) return;
        final data = response.data['data'];
        setState(() {
          _wallet = data['wallet'] as Map<String, dynamic>?;
          _transactions = (data['transactions'] as List?)
              ?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
          _loadingWallet = false;
        });
      } else {
        throw Exception('فشل تحميل المحفظة');
      }
    } catch (e) {
      if (!mounted) return;
      setState(() { _loadingWallet = false; _walletError = 'تعذر تحميل المحفظة'; });
    }
  }

  Future<void> _loadReviews() async {
    setState(() { _loadingReviews = true; _reviewsError = null; });
    try {
      final client = ref.read(apiClientProvider);
      final response = await client.get('/api/admin/users/${widget.customerId}/reviews');
      if (response.data['success'] == true) {
        if (!mounted) return;
        final list = (response.data['data']['reviews'] as List?)
            ?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
        setState(() { _reviews = list; _loadingReviews = false; });
      } else {
        throw Exception('فشل تحميل المراجعات');
      }
    } catch (e) {
      if (!mounted) return;
      setState(() { _loadingReviews = false; _reviewsError = 'تعذر تحميل المراجعات'; });
    }
  }

  Future<void> _toggleBlock() async {
    if (_customer == null) return;
    final isActive = _customer!['isActive'] == true;
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(isActive ? 'حظر العميل' : 'إلغاء حظر العميل'),
        content: Text(isActive ? 'هل أنت متأكد من حظر هذا العميل؟' : 'هل أنت متأكد من إلغاء حظر هذا العميل؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(isActive ? 'حظر' : 'إلغاء الحظر', style: TextStyle(color: isActive ? AppTheme.errorColor : AppTheme.successColor)),
          ),
        ],
      ),
    );
    if (confirm != true) return;
    try {
      final client = ref.read(apiClientProvider);
      await client.patch('/api/admin/users/${widget.customerId}', data: {
        'isActive': !isActive,
      });
      if (!mounted) return;
      setState(() { _customer!['isActive'] = !isActive; });
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(isActive ? 'تم حظر العميل' : 'تم إلغاء حظر العميل'),
        backgroundColor: AppTheme.successColor,
      ));
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('حدث خطأ، حاول مرة أخرى'),
        backgroundColor: AppTheme.errorColor,
      ));
    }
  }

  Future<void> _callCustomer(String phone) async {
    final uri = Uri.parse('tel:$phone');
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  Future<void> _sendNotification() async {
    final ctrl = TextEditingController();
    final titleCtrl = TextEditingController();
    final result = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('إرسال إشعار'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: titleCtrl,
              decoration: const InputDecoration(labelText: 'عنوان الإشعار'),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: ctrl,
              decoration: const InputDecoration(labelText: 'نص الإشعار'),
              maxLines: 3,
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('إلغاء')),
          ElevatedButton(
            onPressed: () async {
              if (titleCtrl.text.isEmpty || ctrl.text.isEmpty) return;
              try {
                final client = ref.read(apiClientProvider);
                await client.post('/api/admin/notifications/send', data: {
                  'userId': widget.customerId,
                  'title': titleCtrl.text,
                  'body': ctrl.text,
                });
                if (ctx.mounted) Navigator.pop(ctx, true);
              } catch (_) {
                if (ctx.mounted) {
                  ScaffoldMessenger.of(ctx).showSnackBar(const SnackBar(
                    content: Text('فشل إرسال الإشعار'),
                    backgroundColor: AppTheme.errorColor,
                  ));
                }
              }
            },
            child: const Text('إرسال'),
          ),
        ],
      ),
    );
    if (result == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('تم إرسال الإشعار بنجاح'),
        backgroundColor: AppTheme.successColor,
      ));
    }
  }

  void _showActionsMenu() {
    if (_customer == null) return;
    final isActive = _customer!['isActive'] == true;
    final phone = _customer!['phone'] as String? ?? '';
    showModalBottomSheet(
      context: context,
      builder: (ctx) => Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Padding(
            padding: EdgeInsets.all(16),
            child: Text('قائمة الإجراءات', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          ),
          if (phone.isNotEmpty)
            ListTile(
              leading: const Icon(Icons.phone, color: AppTheme.primaryColor),
              title: const Text('اتصال بالعميل'),
              onTap: () { Navigator.pop(ctx); _callCustomer(phone); },
            ),
          ListTile(
            leading: const Icon(Icons.notifications, color: AppTheme.infoColor),
            title: const Text('إرسال إشعار'),
            onTap: () { Navigator.pop(ctx); _sendNotification(); },
          ),
          ListTile(
            leading: Icon(isActive ? Icons.block : Icons.check_circle, color: isActive ? AppTheme.errorColor : AppTheme.successColor),
            title: Text(isActive ? 'حظر العميل' : 'إلغاء حظر العميل'),
            onTap: () { Navigator.pop(ctx); _toggleBlock(); },
          ),
          const SizedBox(height: 8),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final formatter = NumberFormat('#,##0', 'en_US');

    return Scaffold(
      appBar: AppBar(
        title: Text(_customer != null ? '${_customer!['name'] ?? 'عميل'}' : 'تفاصيل العميل'),
        actions: [
          if (_customer != null)
            IconButton(
              icon: const Icon(Icons.more_vert),
              onPressed: _showActionsMenu,
            ),
        ],
      ),
      body: _loadingCustomer
          ? _buildShimmer()
          : _customerError != null
              ? ErrorState(message: _customerError!, onRetry: _loadCustomer)
              : _customer == null
                  ? const EmptyState(icon: Icons.person_off, title: 'العميل غير موجود')
                  : NestedScrollView(
                      headerSliverBuilder: (_, __) => [
                        SliverToBoxAdapter(
                          child: _buildHeader(_customer!),
                        ),
                        SliverToBoxAdapter(
                          child: _buildStatsRow(_customer!, formatter),
                        ),
                        SliverPersistentHeader(
                          pinned: true,
                          delegate: _TabHeaderDelegate(
                            tabController: _tabController,
                            titles: ['الطلبات', 'العناوين', 'المحفظة', 'المراجعات'],
                          ),
                        ),
                      ],
                      body: TabBarView(
                        controller: _tabController,
                        children: [
                          _buildOrdersTab(),
                          _buildAddressesTab(),
                          _buildWalletTab(formatter),
                          _buildReviewsTab(),
                        ],
                      ),
                    ),
    );
  }

  Widget _buildShimmer() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: List.generate(8, (_) => const Padding(
        padding: EdgeInsets.only(bottom: 12),
        child: Card(child: ShimmerListTile()),
      )),
    );
  }

  Widget _buildHeader(Map<String, dynamic> customer) {
    final name = customer['name'] as String? ?? '';
    final phone = customer['phone'] as String? ?? '';
    final email = customer['email'] as String? ?? '';
    final isActive = customer['isActive'] == true;
    final createdAt = customer['createdAt'] as String? ?? '';
    final dateStr = createdAt.isNotEmpty
        ? DateFormat('d/M/y').format(DateTime.tryParse(createdAt) ?? DateTime.now())
        : '---';

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              CircleAvatar(
                radius: 36,
                backgroundColor: isActive
                    ? AppTheme.primaryColor.withValues(alpha: 0.1)
                    : Colors.grey.shade200,
                child: Text(
                  name.isNotEmpty ? name[0].toUpperCase() : '?',
                  style: TextStyle(
                    fontSize: 28,
                    fontWeight: FontWeight.bold,
                    color: isActive ? AppTheme.primaryColor : Colors.grey,
                  ),
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 4),
                    Row(children: [
                      Icon(Icons.phone, size: 14, color: Colors.grey.shade500),
                      const SizedBox(width: 4),
                      Text(phone, style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                    ]),
                    if (email.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Row(children: [
                        Icon(Icons.email, size: 14, color: Colors.grey.shade500),
                        const SizedBox(width: 4),
                        Text(email, style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                      ]),
                    ],
                    const SizedBox(height: 4),
                    Row(children: [
                      Icon(Icons.calendar_today, size: 14, color: Colors.grey.shade500),
                      const SizedBox(width: 4),
                      Text('تاريخ التسجيل: $dateStr', style: TextStyle(fontSize: 12, color: Colors.grey.shade500)),
                    ]),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: isActive
                      ? AppTheme.successColor.withValues(alpha: 0.1)
                      : AppTheme.errorColor.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  isActive ? 'نشط' : 'محظور',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: isActive ? AppTheme.successColor : AppTheme.errorColor,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStatsRow(Map<String, dynamic> customer, NumberFormat formatter) {
    final totalOrders = customer['totalOrders'] as int? ?? 0;
    final totalSpent = (customer['totalSpent'] as num?)?.toDouble() ?? 0.0;
    final activeOrders = customer['activeOrders'] as int? ?? 0;
    final lastOrder = customer['lastOrderDate'] as String?;
    final lastOrderStr = lastOrder != null
        ? DateFormat('d/M/y').format(DateTime.tryParse(lastOrder) ?? DateTime.now())
        : '---';

    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(child: _StatCard(
                icon: Icons.receipt_long,
                label: 'إجمالي الطلبات',
                value: formatter.format(totalOrders),
                color: AppTheme.infoColor,
              )),
              const SizedBox(width: 8),
              Expanded(child: _StatCard(
                icon: Icons.attach_money,
                label: 'إجمالي الإنفاق',
                value: '${formatter.format(totalSpent.toInt())} ج.م',
                color: AppTheme.primaryColor,
              )),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(child: _StatCard(
                icon: Icons.shopping_bag,
                label: 'الطلبات النشطة',
                value: '${formatter.format(activeOrders)}',
                color: AppTheme.warningColor,
              )),
              const SizedBox(width: 8),
              Expanded(child: _StatCard(
                icon: Icons.date_range,
                label: 'آخر طلب',
                value: lastOrderStr,
                color: const Color(0xFF8B5CF6),
              )),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildOrdersTab() {
    if (_loadingOrders) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: List.generate(4, (_) => const Padding(
          padding: EdgeInsets.only(bottom: 8),
          child: Card(child: ShimmerListTile()),
        )),
      );
    }
    if (_ordersError != null) {
      return ErrorState(message: _ordersError!, onRetry: _loadOrders);
    }
    if (_orders.isEmpty) {
      return const EmptyState(
        icon: Icons.receipt_long_outlined,
        title: 'لا توجد طلبات',
        subtitle: 'لم يقم هذا العميل بأي طلبات بعد',
      );
    }
    return RefreshIndicator(
      onRefresh: _loadOrders,
      child: ListView.builder(
        controller: _ordersScrollController,
        padding: const EdgeInsets.all(16),
        itemCount: _orders.length + (_loadingMoreOrders ? 1 : 0),
        itemBuilder: (_, index) {
          if (_loadingMoreOrders && index == _orders.length) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
            );
          }
          return _buildOrderCard(_orders[index]);
        },
      ),
    );
  }

  Widget _buildOrderCard(Map<String, dynamic> order) {
    final status = order['status'] as String? ?? '';
    final statusLabel = order['statusLabel'] as String? ?? status;
    final color = AppTheme.getStatusColor(status);
    final total = (order['totalAmount'] as num?)?.toDouble() ?? 0.0;
    final orderNumber = order['orderNumber'] as String? ?? '#${order['id']}';
    final createdAt = order['createdAt'] as String?;
    final dateLabel = createdAt != null
        ? DateFormat('d/M/y').format(DateTime.tryParse(createdAt) ?? DateTime.now())
        : '';

    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: InkWell(
        onTap: () {
          Navigator.pushNamed(context, '/order-detail', arguments: {
            'orderId': order['id'] as int? ?? 0,
          });
        },
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(Icons.receipt, color: color, size: 20),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(orderNumber, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                    Text(dateLabel, style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                  ]),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    statusLabel,
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: color),
                  ),
                ),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Text('${NumberFormat('#,##0.00', 'en_US').format(total)} ج.م',
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                const Spacer(),
                Text('${order['itemsCount'] ?? order['items']?.length ?? 0} منتجات',
                  style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
              ]),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildAddressesTab() {
    if (_loadingAddresses) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: List.generate(3, (_) => const Padding(
          padding: EdgeInsets.only(bottom: 8),
          child: Card(child: ShimmerListTile()),
        )),
      );
    }
    if (_addressesError != null) {
      return ErrorState(message: _addressesError!, onRetry: _loadAddresses);
    }
    if (_addresses.isEmpty) {
      return const EmptyState(
        icon: Icons.location_off,
        title: 'لا توجد عناوين محفوظة',
        subtitle: 'لم يقم العميل بحفظ أي عناوين بعد',
      );
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: _addresses.map((addr) => _buildAddressCard(addr)).toList(),
    );
  }

  Widget _buildAddressCard(Map<String, dynamic> addr) {
    final title = addr['title'] as String?;
    String label = 'آخر';
    IconData icon = Icons.location_on;
    Color color = Colors.grey;
    if (title != null) {
      final t = title.toLowerCase();
      if (t.contains('منزل') || t.contains('home')) {
        label = 'منزل';
        icon = Icons.home;
        color = AppTheme.primaryColor;
      } else if (t.contains('عمل') || t.contains('work')) {
        label = 'عمل';
        icon = Icons.work;
        color = AppTheme.infoColor;
      } else {
        label = title;
        icon = Icons.location_on;
        color = AppTheme.warningColor;
      }
    }
    final isDefault = addr['isDefault'] == true;
    final fullAddress = addr['fullAddress'] as String? ?? addr['address'] as String? ?? '';
    final phone = addr['phone'] as String? ?? '';
    final city = addr['city'] as String? ?? '';
    final area = addr['area'] as String? ?? '';

    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: color, size: 24),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(children: [
                    Text(label, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                    if (isDefault) ...[
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppTheme.primaryColor.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: const Text('افتراضي', style: TextStyle(fontSize: 10, color: AppTheme.primaryColor, fontWeight: FontWeight.w600)),
                      ),
                    ],
                  ]),
                  const SizedBox(height: 4),
                  Text(fullAddress, style: TextStyle(fontSize: 13, color: Colors.grey.shade700)),
                  if (city.isNotEmpty || area.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Text(
                        [city, area].where((s) => s.isNotEmpty).join(' - '),
                        style: TextStyle(fontSize: 12, color: Colors.grey.shade500),
                      ),
                    ),
                  if (phone.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Row(children: [
                        Icon(Icons.phone, size: 12, color: Colors.grey.shade500),
                        const SizedBox(width: 4),
                        Text(phone, style: TextStyle(fontSize: 12, color: Colors.grey.shade500)),
                      ]),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildWalletTab(NumberFormat formatter) {
    if (_loadingWallet) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: List.generate(4, (_) => const Padding(
          padding: EdgeInsets.only(bottom: 8),
          child: Card(child: ShimmerListTile()),
        )),
      );
    }
    if (_walletError != null) {
      return ErrorState(message: _walletError!, onRetry: _loadWallet);
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (_wallet != null) ...[
          Row(
            children: [
              Expanded(child: _StatCard(
                icon: Icons.account_balance_wallet,
                label: 'رصيد المحفظة',
                value: '${formatter.format((_wallet!['balance'] as num?)?.toDouble() ?? 0)} ج.م',
                color: AppTheme.primaryColor,
              )),
              const SizedBox(width: 8),
              Expanded(child: _StatCard(
                icon: Icons.card_giftcard,
                label: 'نقاط الولاء',
                value: '${formatter.format((_wallet!['points'] as int?) ?? 0)}',
                color: AppTheme.warningColor,
              )),
            ],
          ),
          if (_wallet!['referralCode'] != null) ...[
            const SizedBox(height: 8),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Row(children: [
                  Icon(Icons.share, color: AppTheme.infoColor, size: 20),
                  const SizedBox(width: 8),
                  const Text('كود الإحالة:', style: TextStyle(fontWeight: FontWeight.w600)),
                  const SizedBox(width: 8),
                  Text(
                    _wallet!['referralCode'] as String? ?? '',
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 16,
                      color: AppTheme.infoColor,
                      letterSpacing: 1,
                    ),
                  ),
                ]),
              ),
            ),
          ],
        ],
        const SizedBox(height: 16),
        const Text('آخر المعاملات', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        const SizedBox(height: 8),
        if (_transactions.isEmpty)
          const EmptyState(
            icon: Icons.account_balance_wallet_outlined,
            title: 'لا توجد معاملات',
            subtitle: 'لا توجد معاملات مالية لهذا العميل',
          )
        else
          ..._transactions.map((t) => _buildTransactionCard(t, formatter)),
      ],
    );
  }

  Widget _buildTransactionCard(Map<String, dynamic> t, NumberFormat formatter) {
    final type = t['type'] as String? ?? '';
    final amount = (t['amount'] as num?)?.toDouble() ?? 0.0;
    final strAmount = amount >= 0 ? '+${formatter.format(amount)}' : formatter.format(amount);
    final isCredit = amount >= 0;
    final desc = t['description'] as String? ?? '';
    final createdAt = t['createdAt'] as String? ?? '';
    final dateStr = createdAt.isNotEmpty
        ? DateFormat('d/M/y').format(DateTime.tryParse(createdAt) ?? DateTime.now())
        : '';

    String typeLabel;
    IconData typeIcon;
    switch (type) {
      case 'ORDER_CASHBACK':
        typeLabel = 'كاش باك من طلب';
        typeIcon = Icons.repeat;
        break;
      case 'REFERRAL_REWARD':
        typeLabel = 'مكافأة دعوة';
        typeIcon = Icons.share;
        break;
      case 'POINTS_REDEEM':
        typeLabel = 'استبدال نقاط';
        typeIcon = Icons.card_giftcard;
        break;
      case 'POINTS_EARNED':
        typeLabel = 'نقاط مكتسبة';
        typeIcon = Icons.star;
        break;
      case 'MANUAL_ADJUSTMENT':
        typeLabel = 'تعديل يدوي';
        typeIcon = Icons.edit;
        break;
      case 'REFUND':
        typeLabel = 'استرداد';
        typeIcon = Icons.replay;
        break;
      case 'PAYMENT':
        typeLabel = 'دفع';
        typeIcon = Icons.payment;
        break;
      case 'TOP_UP':
        typeLabel = 'شحن';
        typeIcon = Icons.add_circle;
        break;
      default:
        typeLabel = type;
        typeIcon = Icons.receipt;
    }

    return Card(
      margin: const EdgeInsets.only(bottom: 6),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: isCredit
                  ? AppTheme.successColor.withValues(alpha: 0.1)
                  : AppTheme.errorColor.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(typeIcon, size: 18, color: isCredit ? AppTheme.successColor : AppTheme.errorColor),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(typeLabel, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
              if (desc.isNotEmpty)
                Text(desc, style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
              Text(dateStr, style: TextStyle(fontSize: 10, color: Colors.grey.shade400)),
            ]),
          ),
          Text(strAmount, style: TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 15,
            color: isCredit ? AppTheme.successColor : AppTheme.errorColor,
          )),
        ]),
      ),
    );
  }

  Widget _buildReviewsTab() {
    if (_loadingReviews) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: List.generate(3, (_) => const Padding(
          padding: EdgeInsets.only(bottom: 8),
          child: Card(child: ShimmerListTile()),
        )),
      );
    }
    if (_reviewsError != null) {
      return ErrorState(message: _reviewsError!, onRetry: _loadReviews);
    }
    if (_reviews.isEmpty) {
      return const EmptyState(
        icon: Icons.rate_review_outlined,
        title: 'لا توجد مراجعات',
        subtitle: 'لم يقم العميل بإضافة أي مراجعات بعد',
      );
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: _reviews.map((r) => _buildReviewCard(r)).toList(),
    );
  }

  Widget _buildReviewCard(Map<String, dynamic> review) {
    final rating = (review['rating'] as num?)?.toDouble() ?? 0;
    final comment = review['comment'] as String? ?? review['review'] as String? ?? '';
    final productName = review['productName'] as String? ?? review['product']?['name'] as String? ?? 'منتج';
    final createdAt = review['createdAt'] as String? ?? '';
    final dateStr = createdAt.isNotEmpty
        ? DateFormat('d/M/y').format(DateTime.tryParse(createdAt) ?? DateTime.now())
        : '';
    final images = (review['images'] as List?)?.cast<String>() ?? [];

    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: AppTheme.warningColor.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Icon(Icons.rate_review, size: 18, color: AppTheme.warningColor),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(productName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                  Row(children: [
                    _buildStars(rating),
                    const SizedBox(width: 8),
                    Text('$rating', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                    if (dateStr.isNotEmpty) ...[
                      const SizedBox(width: 8),
                      Text(dateStr, style: TextStyle(fontSize: 11, color: Colors.grey.shade400)),
                    ],
                  ]),
                ]),
              ),
            ]),
            if (comment.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(comment, style: TextStyle(fontSize: 13, color: Colors.grey.shade700)),
            ],
            if (images.isNotEmpty) ...[
              const SizedBox(height: 8),
              SizedBox(
                height: 60,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: images.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 8),
                  itemBuilder: (_, i) => ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: Image.network(images[i], width: 60, height: 60, fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Container(
                        width: 60, height: 60,
                        decoration: BoxDecoration(color: Colors.grey.shade200, borderRadius: BorderRadius.circular(8)),
                        child: const Icon(Icons.broken_image, color: Colors.grey),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildStars(double rating) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(5, (i) {
        final filled = i < rating.floor();
        final half = !filled && i < rating.ceil();
        return Icon(
          filled ? Icons.star : (half ? Icons.star_half : Icons.star_border),
          size: 16,
          color: AppTheme.warningColor,
        );
      }),
    );
  }
}

class _StatCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final Color color;

  const _StatCard({required this.icon, required this.label, required this.value, required this.color});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
              child: Icon(icon, color: color, size: 18),
            ),
            const SizedBox(height: 8),
            Text(value, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
            const SizedBox(height: 2),
            Text(label, style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
          ],
        ),
      ),
    );
  }
}

class _TabHeaderDelegate extends SliverPersistentHeaderDelegate {
  final TabController tabController;
  final List<String> titles;

  _TabHeaderDelegate({required this.tabController, required this.titles});

  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) {
    return Container(
      color: Theme.of(context).scaffoldBackgroundColor,
      child: TabBar(
        controller: tabController,
        labelColor: AppTheme.primaryColor,
        unselectedLabelColor: Colors.grey,
        indicatorColor: AppTheme.primaryColor,
        labelStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
        tabs: titles.map((t) => Tab(text: t)).toList(),
      ),
    );
  }

  @override
  double get maxExtent => 48;

  @override
  double get minExtent => 48;

  @override
  bool shouldRebuild(_TabHeaderDelegate oldDelegate) => false;
}
