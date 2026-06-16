import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';
import '../../providers.dart';
import '../../services/admin_order_service.dart';
import '../orders/new_orders_screen.dart';
import '../orders/orders_screen.dart';
import '../products/products_screen.dart';
import '../categories/categories_screen.dart';
import '../inventory/inventory_screen.dart';
import '../coupons/coupons_screen.dart';
import '../analytics/analytics_screen.dart';
import '../analytics/sales_reports_screen.dart';
import '../users/users_screen.dart';
import '../branches/branches_screen.dart';
import '../banners/banners_screen.dart';
import '../notifications/notifications_screen.dart';
import '../settings/settings_screen.dart';
import '../b2b/b2b_screen.dart';
import '../reviews/reviews_screen.dart';
import '../staff/staff_screen.dart';
import '../settings/system_settings_screen.dart';
import '../delivery/delivery_zones_screen.dart';
import '../tickets/tickets_screen.dart';
import '../returns/returns_screen.dart';
import '../purchase_orders/purchase_orders_screen.dart';
import '../goods_received/goods_received_screen.dart';
import '../suppliers/suppliers_screen.dart';
import '../payments/payments_screen.dart';

class AdminHomeScreen extends ConsumerStatefulWidget {
  const AdminHomeScreen({super.key});

  @override
  ConsumerState<AdminHomeScreen> createState() => _AdminHomeScreenState();
}

class _AdminHomeScreenState extends ConsumerState<AdminHomeScreen> {
  StreamSubscription? _rtSubscription;

  @override
  void initState() {
    super.initState();
    _refreshNewOrdersCount();
    _listenRealtime();
  }

  @override
  void dispose() {
    _rtSubscription?.cancel();
    super.dispose();
  }

  void _listenRealtime() {
    final rt = ref.read(adminRealtimeClientProvider);
    _rtSubscription = rt.messages.listen((msg) {
      switch (msg.event) {
        case 'order.new':
        case 'order.status_changed':
          _refreshNewOrdersCount();
          ref.invalidate(adminDashboardStatsProvider);
          break;
        case 'inventory.low_stock':
          ref.invalidate(adminDashboardStatsProvider);
          break;
      }
    });
  }

  Future<void> _refreshNewOrdersCount() async {
    try {
      final result = await ref.read(adminOrderServiceProvider).getOrders(
        status: 'PENDING',
        limit: 1,
      );
      if (mounted) {
        ref.read(newOrdersCountProvider.notifier).state = result.total;
      }
    } catch (_) {}
  }

  Future<void> _logout() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('تسجيل الخروج'),
        content: const Text('هل أنت متأكد من تسجيل الخروج؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('تسجيل الخروج', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirm != true) return;
    await ref.read(authServiceProvider).logout();
    if (!mounted) return;
    Navigator.of(context).pushNamedAndRemoveUntil('/login', (route) => false);
  }

  @override
  Widget build(BuildContext context) {
    final newOrdersCount = ref.watch(newOrdersCountProvider);
    final statsAsync = ref.watch(adminDashboardStatsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('لوحة الإدارة'),
        centerTitle: true,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              ref.invalidate(adminDashboardStatsProvider);
              _refreshNewOrdersCount();
            },
          ),
          Stack(
            children: [
              IconButton(
                icon: const Icon(Icons.notifications_outlined),
                onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminNotificationsScreen())),
              ),
              if (newOrdersCount > 0)
                Positioned(
                  right: 6,
                  top: 6,
                  child: Container(
                    padding: const EdgeInsets.all(4),
                    decoration: const BoxDecoration(color: Colors.red, shape: BoxShape.circle),
                    child: Text(
                      '$newOrdersCount',
                      style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
      drawer: _buildDrawer(newOrdersCount),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(adminDashboardStatsProvider);
          await _refreshNewOrdersCount();
        },
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              statsAsync.when(
                loading: () => Column(children: List.generate(3, (_) => const Padding(
                  padding: EdgeInsets.only(bottom: 12),
                  child: Card(child: ShimmerListTile()),
                ))),
                error: (_, __) => ErrorState(message: 'فشل تحميل الإحصائيات', onRetry: () => ref.invalidate(adminDashboardStatsProvider)),
                data: (stats) {
                  if (stats == null) return const ErrorState(message: 'لا توجد بيانات');
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _buildStatRow(stats),
                      const SizedBox(height: 24),
                      const Text('القائمة الرئيسية', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 12),
                      _buildMenuGrid(newOrdersCount),
                    ],
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildDrawer(int newOrdersCount) {
    return Drawer(
      child: ListView(
        padding: EdgeInsets.zero,
        children: [
          DrawerHeader(
            decoration: BoxDecoration(color: AppTheme.primaryColor),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                const Icon(Icons.store, size: 48, color: Colors.white),
                const SizedBox(height: 12),
                Text('ماركت الزعيم', style: TextStyle(color: Colors.white.withValues(alpha: 0.9), fontSize: 18, fontWeight: FontWeight.bold)),
                Text('لوحة الإدارة', style: TextStyle(color: Colors.white.withValues(alpha: 0.7), fontSize: 13)),
              ],
            ),
          ),
          ListTile(
            leading: const Icon(Icons.dashboard),
            title: const Text('لوحة التحكم'),
            selected: true,
            onTap: () => Navigator.pop(context),
          ),
          ListTile(
            leading: const Icon(Icons.receipt_long),
            title: const Text('الطلبات الجديدة'),
            trailing: newOrdersCount > 0
                ? Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(color: Colors.red, borderRadius: BorderRadius.circular(10)),
                    child: Text('$newOrdersCount', style: const TextStyle(color: Colors.white, fontSize: 11)),
                  )
                : null,
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const NewOrdersScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.list_alt),
            title: const Text('كل الطلبات'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const OrdersScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.assignment_return),
            title: const Text('طلبات الإرجاع'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const ReturnsScreen()));
            },
          ),
          const Divider(),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 16, vertical: 4),
            child: Text('المشتريات', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.grey)),
          ),
          ListTile(
            leading: const Icon(Icons.shopping_cart),
            title: const Text('أوامر الشراء'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const PurchaseOrdersScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.inventory),
            title: const Text('إذن استلام'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const GoodsReceivedScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.business),
            title: const Text('الموردين'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const SuppliersScreen()));
            },
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.inventory_2),
            title: const Text('المنتجات'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminProductsScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.category),
            title: const Text('التصنيفات'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const CategoriesScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.warehouse),
            title: const Text('المخزون'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const InventoryScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.people),
            title: const Text('المستخدمين'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const UsersScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.store_mall_directory),
            title: const Text('الفروع'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const BranchesScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.view_carousel),
            title: const Text('البنرات'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const BannersScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.local_offer),
            title: const Text('الكوبونات'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const CouponsScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.analytics),
            title: const Text('التقارير'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const AnalyticsScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.business),
            title: const Text('إدارة B2B'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminB2BScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.map),
            title: const Text('مناطق التوصيل'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const DeliveryZonesScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.support_agent),
            title: const Text('الدعم الفني'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const TicketsScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.rate_review),
            title: const Text('المراجعات'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const ReviewsScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.notifications),
            title: const Text('الإشعارات'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminNotificationsScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.payment),
            title: const Text('المدفوعات'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const PaymentsScreen()));
            },
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.settings),
            title: const Text('الإعدادات'),
            onTap: () {
              Navigator.pop(context);
              Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminSettingsScreen()));
            },
          ),
          ListTile(
            leading: const Icon(Icons.logout, color: Colors.red),
            title: const Text('تسجيل الخروج', style: TextStyle(color: Colors.red)),
            onTap: () {
              Navigator.pop(context);
              _logout();
            },
          ),
        ],
      ),
    );
  }

  Widget _buildStatRow(DashboardStats stats) {
    final formatter = NumberFormat('#,##0', 'en_US');
    return Column(
      children: [
        Row(
          children: [
            Expanded(child: _StatCard(
              icon: Icons.pending_actions,
              label: 'قيد الانتظار',
              value: '${stats.pendingOrders}',
              color: AppTheme.warningColor,
            )),
            const SizedBox(width: 12),
            Expanded(child: _StatCard(
              icon: Icons.receipt_long,
              label: 'نشط',
              value: '${stats.activeOrders}',
              color: AppTheme.infoColor,
            )),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _StatCard(
              icon: Icons.check_circle,
              label: 'تم التوصيل اليوم',
              value: '${stats.deliveredToday}',
              color: AppTheme.successColor,
            )),
            const SizedBox(width: 12),
            Expanded(child: _StatCard(
              icon: Icons.attach_money,
              label: 'إيرادات اليوم',
              value: '${formatter.format(stats.todayRevenue)} ج.م',
              color: AppTheme.primaryColor,
            )),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _StatCard(
              icon: Icons.inventory_2,
              label: 'إجمالي المنتجات',
              value: '${formatter.format(stats.totalProducts)}',
              color: const Color(0xFF6366F1),
            )),
            const SizedBox(width: 12),
            Expanded(child: _StatCard(
              icon: Icons.warning_amber,
              label: 'مخزون منخفض',
              value: '${stats.lowStockProducts}',
              color: stats.lowStockProducts > 0 ? AppTheme.errorColor : AppTheme.successColor,
            )),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _StatCard(
              icon: Icons.people,
              label: 'إجمالي المستخدمين',
              value: '${formatter.format(stats.totalUsers)}',
              color: const Color(0xFFEC4899),
            )),
            const SizedBox(width: 12),
            Expanded(child: _StatCard(
              icon: Icons.person_add,
              label: 'جدد اليوم',
              value: '${stats.newUsersToday}',
              color: const Color(0xFF14B8A6),
            )),
          ],
        ),
      ],
    );
  }

  Widget _buildMenuGrid(int newOrdersCount) {
    return Column(
      children: [
        Row(
          children: [
            Expanded(child: _MenuCard(
              icon: Icons.receipt_long,
              label: 'طلبات جديدة',
              badge: newOrdersCount > 0 ? '$newOrdersCount' : null,
              color: AppTheme.warningColor,
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NewOrdersScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.list_alt,
              label: 'كل الطلبات',
              color: AppTheme.infoColor,
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const OrdersScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.analytics,
              label: 'التقارير',
              color: const Color(0xFF8B5CF6),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AnalyticsScreen())),
            )),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _MenuCard(
              icon: Icons.inventory_2,
              label: 'المنتجات',
              color: AppTheme.primaryColor,
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminProductsScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.warehouse,
              label: 'المخزون',
              color: const Color(0xFFF59E0B),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const InventoryScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.category,
              label: 'التصنيفات',
              color: const Color(0xFFEC4899),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CategoriesScreen())),
            )),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _MenuCard(
              icon: Icons.people,
              label: 'المستخدمين',
              color: const Color(0xFF14B8A6),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const UsersScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.local_offer,
              label: 'الكوبونات',
              color: const Color(0xFFF97316),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CouponsScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.store_mall_directory,
              label: 'الفروع',
              color: const Color(0xFF6366F1),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const BranchesScreen())),
            )),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _MenuCard(
              icon: Icons.map,
              label: 'مناطق التوصيل',
              color: const Color(0xFF059669),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const DeliveryZonesScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.support_agent,
              label: 'الدعم الفني',
              color: const Color(0xFF0EA5E9),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const TicketsScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.business,
              label: 'إدارة B2B',
              color: const Color(0xFF8B5CF6),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminB2BScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.rate_review,
              label: 'المراجعات',
              color: const Color(0xFFF59E0B),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ReviewsScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.notifications,
              label: 'الإشعارات',
              color: const Color(0xFF8B5CF6),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminNotificationsScreen())),
            )),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _MenuCard(
              icon: Icons.group,
              label: 'فريق العمل',
              color: const Color(0xFF0891B2),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const StaffScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.tune,
              label: 'إعدادات النظام',
              color: const Color(0xFF7C3AED),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const SystemSettingsScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.settings,
              label: 'الإعدادات',
              color: const Color(0xFF6B7280),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminSettingsScreen())),
            )),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _MenuCard(
              icon: Icons.people,
              label: 'العملاء',
              color: const Color(0xFF14B8A6),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const UsersScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.bar_chart,
              label: 'تقارير المبيعات',
              color: const Color(0xFF8B5CF6),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const SalesReportsScreen())),
            )),
            const SizedBox(width: 12),
            Expanded(child: _MenuCard(
              icon: Icons.logout,
              label: 'خروج',
              color: AppTheme.errorColor,
              onTap: () => _logout(),
            )),
          ],
        ),
      ],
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
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(10)),
              child: Icon(icon, color: color, size: 24),
            ),
            const SizedBox(height: 12),
            Text(value, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Text(label, style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
          ],
        ),
      ),
    );
  }
}

class _MenuCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final String? badge;
  final Color color;
  final VoidCallback onTap;

  const _MenuCard({
    required this.icon,
    required this.label,
    this.badge,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              Stack(
                children: [
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(12)),
                    child: Icon(icon, color: color, size: 28),
                  ),
                  if (badge != null)
                    Positioned(
                      top: 0,
                      right: 0,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(color: Colors.red, borderRadius: BorderRadius.circular(8)),
                        child: Text(badge!, style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.bold)),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 8),
              Text(label, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 11), textAlign: TextAlign.center),
            ],
          ),
        ),
      ),
    );
  }
}