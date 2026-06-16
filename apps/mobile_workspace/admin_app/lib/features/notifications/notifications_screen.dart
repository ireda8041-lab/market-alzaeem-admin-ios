import 'dart:async';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';
import '../../services/admin_notification_service.dart';
import '../../providers.dart';

class AdminNotificationsScreen extends ConsumerStatefulWidget {
  const AdminNotificationsScreen({super.key});

  @override
  ConsumerState<AdminNotificationsScreen> createState() => _AdminNotificationsScreenState();
}

class _AdminNotificationsScreenState extends ConsumerState<AdminNotificationsScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabCtrl;
  int _receivedPage = 1;
  int _sentPage = 1;
  bool _loadingReceived = true;
  bool _loadingSent = false;
  bool _loadingScheduled = false;
  bool _hasMoreReceived = true;
  bool _hasMoreSent = true;
  bool _hasMoreScheduled = true;

  List<AppNotification> _received = [];
  List<Map<String, dynamic>> _sent = [];
  List<Map<String, dynamic>> _scheduled = [];
  Map<String, dynamic> _stats = {};
  int _unreadCount = 0;

  final _receivedScroll = ScrollController();
  final _sentScroll = ScrollController();
  final _scheduledScroll = ScrollController();

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 4, vsync: this);
    _loadAll();
    _receivedScroll.addListener(() => _onScroll(_receivedScroll, _loadMoreReceived, _hasMoreReceived));
    _sentScroll.addListener(() => _onScroll(_sentScroll, _loadMoreSent, _hasMoreSent));
    _scheduledScroll.addListener(() => _onScroll(_scheduledScroll, _loadMoreScheduled, _hasMoreScheduled));
  }

  void _onScroll(ScrollController ctrl, Future<void> Function() loadMore, bool hasMore) {
    if (ctrl.position.pixels >= ctrl.position.maxScrollExtent - 200 && hasMore) {
      loadMore();
    }
  }

  Future<void> _loadAll() async {
    await Future.wait([_loadReceived(), _loadStats()]);
  }

  Future<void> _loadReceived() async {
    setState(() => _loadingReceived = true);
    try {
      final service = ref.read(notificationServiceProvider);
      final result = await service.getNotifications(page: _receivedPage);
      if (!mounted) return;
      setState(() {
        if (_receivedPage == 1) _received = result.notifications;
        else _received.addAll(result.notifications);
        _unreadCount = result.unreadCount;
        _hasMoreReceived = _receivedPage < result.totalPages;
        _loadingReceived = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loadingReceived = false);
    }
  }

  Future<void> _loadMoreReceived() async {
    if (!_hasMoreReceived) return;
    _receivedPage++;
    await _loadReceived();
  }

  Future<void> _loadSent() async {
    setState(() => _loadingSent = true);
    try {
      final service = ref.read(adminNotificationServiceProvider);
      final list = await service.getSentNotifications(page: _sentPage);
      if (!mounted) return;
      setState(() {
        if (_sentPage == 1) _sent = list;
        else _sent.addAll(list);
        _hasMoreSent = list.length >= 20;
        _loadingSent = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loadingSent = false);
    }
  }

  Future<void> _loadMoreSent() async {
    if (!_hasMoreSent) return;
    _sentPage++;
    await _loadSent();
  }

  Future<void> _loadScheduled() async {
    setState(() => _loadingScheduled = true);
    try {
      final service = ref.read(adminNotificationServiceProvider);
      final list = await service.getScheduledNotifications();
      if (!mounted) return;
      setState(() {
        _scheduled = list;
        _loadingScheduled = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loadingScheduled = false);
    }
  }

  Future<void> _loadMoreScheduled() async {}

  Future<void> _loadStats() async {
    try {
      final service = ref.read(adminNotificationServiceProvider);
      _stats = await service.getNotificationStats();
      if (mounted) setState(() {});
    } catch (_) {}
  }

  Future<void> _deleteReceived(int id) async {
    try {
      await ref.read(notificationServiceProvider).deleteNotification(id);
      await _loadReceived();
    } catch (_) {}
  }

  Future<void> _cancelScheduled(String batchId) async {
    try {
      final service = ref.read(adminNotificationServiceProvider);
      await service.cancelScheduled(batchId);
      await _loadScheduled();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('تم إلغاء الإشعار المجدول'), backgroundColor: Colors.green),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('فشل الإلغاء: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  void _showSendDialog() {
    final titleCtrl = TextEditingController();
    final bodyCtrl = TextEditingController();
    String? selectedTemplate;
    DateTime? scheduledAt;
    bool sendToAll = true;
    List<int> selectedUsers = [];

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('إرسال إشعار جديد'),
          content: SizedBox(
            width: 400,
            child: SingleChildScrollView(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                DropdownButtonFormField<String>(
                  value: selectedTemplate,
                  hint: const Text('اختر قالب (اختياري)'),
                  decoration: const InputDecoration(labelText: 'قالب', border: OutlineInputBorder()),
                  items: AdminNotificationTemplate.values.map((t) {
                    return DropdownMenuItem(value: t.type, child: Text(t.defaultTitle));
                  }).toList(),
                  onChanged: (v) => setDialogState(() => selectedTemplate = v),
                ),
                const SizedBox(height: 12),
                TextField(controller: titleCtrl, textDirection: ui.TextDirection.rtl,
                  decoration: const InputDecoration(labelText: 'العنوان *', border: OutlineInputBorder())),
                const SizedBox(height: 12),
                TextField(controller: bodyCtrl, textDirection: ui.TextDirection.rtl, maxLines: 3,
                  decoration: const InputDecoration(labelText: 'المحتوى *', border: OutlineInputBorder(), alignLabelWithHint: true)),
                const SizedBox(height: 12),
                Row(children: [
                  const Text('إرسال للجميع'),
                  const Spacer(),
                  Switch(value: sendToAll, onChanged: (v) => setDialogState(() => sendToAll = v)),
                ]),
                const SizedBox(height: 12),
                Row(children: [
                  const Text('جدولة'),
                  const Spacer(),
                  TextButton.icon(
                    onPressed: () async {
                      final picked = await showDateTimePicker(context);
                      if (picked != null) {
                        setDialogState(() => scheduledAt = picked);
                      }
                    },
                    icon: const Icon(Icons.schedule),
                    label: Text(scheduledAt != null
                        ? DateFormat('yyyy/MM/dd HH:mm').format(scheduledAt!)
                        : 'اختر وقت'),
                  ),
                ]),
              ]),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
            ElevatedButton(
              onPressed: () async {
                if (titleCtrl.text.trim().isEmpty || bodyCtrl.text.trim().isEmpty) return;
                Navigator.pop(ctx);
                await _sendNotification(
                  title: titleCtrl.text.trim(),
                  body: bodyCtrl.text.trim(),
                  templateType: selectedTemplate,
                  sendToAll: sendToAll,
                  scheduledAt: scheduledAt,
                  targetUsers: sendToAll ? null : selectedUsers,
                );
              },
              child: const Text('إرسال'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _sendNotification({
    required String title,
    required String body,
    String? templateType,
    bool sendToAll = true,
    DateTime? scheduledAt,
    List<int>? targetUsers,
  }) async {
    try {
      final service = ref.read(adminNotificationServiceProvider);
      AdminNotificationResult result;
      if (sendToAll) {
        result = await service.broadcastNotification(
          title: title,
          body: body,
          templateType: templateType,
          scheduledAt: scheduledAt,
        );
      } else if (targetUsers != null && targetUsers.isNotEmpty) {
        result = await service.sendToUsers(
          userIds: targetUsers,
          title: title,
          body: body,
          templateType: templateType,
          scheduledAt: scheduledAt,
        );
      } else {
        return;
      }
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(result.isSuccess
              ? 'تم الإرسال بنجاح (${result.sentCount} مستلم)'
              : 'فشل جزئي: ${result.errors.join(', ')}'),
          backgroundColor: result.isSuccess ? Colors.green : Colors.orange,
        ),
      );
      await _loadSent();
      await _loadScheduled();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('فشل الإرسال: $e'), backgroundColor: Colors.red),
      );
    }
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    _receivedScroll.dispose();
    _sentScroll.dispose();
    _scheduledScroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('إدارة الإشعارات'),
        bottom: TabBar(
          controller: _tabCtrl,
          isScrollable: true,
          tabs: [
            Tab(icon: const Icon(Icons.inbox), text: 'الواردة (${_unreadCount > 0 ? _unreadCount : ''})'),
            const Tab(icon: Icon(Icons.send), text: 'المرسلة'),
            const Tab(icon: Icon(Icons.schedule), text: 'المجدولة'),
            const Tab(icon: Icon(Icons.analytics), text: 'إحصائيات'),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.add),
            onPressed: _showSendDialog,
            tooltip: 'إرسال إشعار جديد',
          ),
        ],
      ),
      body: TabBarView(
        controller: _tabCtrl,
        children: [
          _buildReceivedTab(),
          _buildSentTab(),
          _buildScheduledTab(),
          _buildStatsTab(),
        ],
      ),
    );
  }

  Widget _buildReceivedTab() {
    if (_loadingReceived && _received.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    return RefreshIndicator(
      onRefresh: () async {
        _receivedPage = 1;
        await _loadReceived();
      },
      child: _received.isEmpty
          ? ListView(
              children: [
                SizedBox(height: MediaQuery.of(context).size.height * 0.3),
                const Center(
                  child: Column(
                    children: [
                      Icon(Icons.notifications_none, size: 64),
                      SizedBox(height: 12),
                      Text('لا توجد إشعارات واردة'),
                    ],
                  ),
                ),
              ],
            )
          : ListView.separated(
              controller: _receivedScroll,
              padding: const EdgeInsets.all(12),
              itemCount: _received.length + (_hasMoreReceived ? 1 : 0),
              separatorBuilder: (_, __) => const SizedBox(height: 4),
              itemBuilder: (context, index) {
                if (index >= _received.length) {
                  return const Padding(
                    padding: EdgeInsets.symmetric(vertical: 16),
                    child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
                  );
                }
                final n = _received[index];
                return Dismissible(
                  key: Key('recv-${n.id}'),
                  direction: DismissDirection.endToStart,
                  background: Container(
                    alignment: Alignment.centerLeft,
                    padding: const EdgeInsets.only(left: 24),
                    color: AppTheme.errorColor,
                    child: const Icon(Icons.delete, color: Colors.white),
                  ),
                  confirmDismiss: (_) async {
                    _deleteReceived(n.id);
                    return false;
                  },
                  child: Card(
                    color: n.isRead ? null : const Color(0xFFF0FDF4),
                    child: ListTile(
                      leading: CircleAvatar(
                        backgroundColor: _getColor(n.type).withValues(alpha: 0.1),
                        child: Icon(_getIcon(n.type), color: _getColor(n.type), size: 20),
                      ),
                      title: Row(children: [
                        Expanded(child: Text(n.title, style: TextStyle(fontSize: 14, fontWeight: n.isRead ? FontWeight.normal : FontWeight.bold))),
                        Text(_formatTime(n.createdAt), style: TextStyle(fontSize: 10, color: Colors.grey.shade400)),
                      ]),
                      subtitle: Text(n.body, style: TextStyle(fontSize: 12, color: Colors.grey.shade600), maxLines: 2, overflow: TextOverflow.ellipsis),
                      trailing: !n.isRead
                          ? IconButton(
                              icon: const Icon(Icons.mark_email_read, size: 18),
                              onPressed: () => ref.read(notificationServiceProvider).markRead(notificationId: n.id),
                              tooltip: 'تحديد كمقروء',
                            )
                          : null,
                      onTap: () {
                        if (!n.isRead) ref.read(notificationServiceProvider).markRead(notificationId: n.id);
                        if (n.type == 'ORDER_CREATED' || n.type == 'ORDER_STATUS_CHANGED') {
                          Navigator.of(context).pushNamed('/new-orders');
                        }
                      },
                    ),
                  ),
                );
              },
            ),
    );
  }

  Widget _buildSentTab() {
    if (_loadingSent && _sent.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    return RefreshIndicator(
      onRefresh: () async {
        _sentPage = 1;
        await _loadSent();
      },
      child: _sent.isEmpty
          ? ListView(
              children: [
                SizedBox(height: MediaQuery.of(context).size.height * 0.3),
                const Center(
                  child: Column(
                    children: [
                      Icon(Icons.send, size: 64),
                      SizedBox(height: 12),
                      Text('لا توجد إشعارات مرسلة'),
                    ],
                  ),
                ),
              ],
            )
          : ListView.separated(
              controller: _sentScroll,
              padding: const EdgeInsets.all(12),
              itemCount: _sent.length + (_hasMoreSent ? 1 : 0),
              separatorBuilder: (_, __) => const SizedBox(height: 4),
              itemBuilder: (context, index) {
                if (index >= _sent.length) {
                  return const Padding(
                    padding: EdgeInsets.symmetric(vertical: 16),
                    child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
                  );
                }
                final n = _sent[index];
                final sentAt = n['sentAt'] != null ? DateTime.tryParse(n['sentAt']) : null;
                final success = n['success'] as bool? ?? true;
                final sentCount = n['sentCount'] as int? ?? 0;
                final failedCount = n['failedCount'] as int? ?? 0;
                final templateType = n['templateType'] as String? ?? 'CUSTOM';

                return Card(
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: success ? Colors.green.shade50 : Colors.orange.shade50,
                      child: Icon(Icons.send, color: success ? Colors.green : Colors.orange, size: 20),
                    ),
                    title: Row(children: [
                      Expanded(child: Text(n['title'] as String? ?? 'بدون عنوان', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600))),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: success ? Colors.green.shade100 : Colors.orange.shade100,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          success ? 'مكتمل' : 'جزئي',
                          style: TextStyle(fontSize: 10, color: success ? Colors.green.shade700 : Colors.orange.shade700),
                        ),
                      ),
                    ]),
                    subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(n['body'] as String? ?? '', style: TextStyle(fontSize: 12, color: Colors.grey.shade600), maxLines: 1, overflow: TextOverflow.ellipsis),
                      const SizedBox(height: 4),
                      Row(children: [
                        Text('مستلمون: $sentCount', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                        if (failedCount > 0) ...[
                          const SizedBox(width: 8),
                          Text('فشل: $failedCount', style: const TextStyle(fontSize: 11, color: Colors.red)),
                        ],
                        const SizedBox(width: 8),
                        Text(_formatTime(sentAt ?? DateTime.now()), style: TextStyle(fontSize: 10, color: Colors.grey.shade400)),
                      ]),
                    ]),
                    isThreeLine: true,
                    trailing: templateType != 'CUSTOM'
                        ? Chip(label: Text(templateType, style: const TextStyle(fontSize: 9)), materialTapTargetSize: MaterialTapTargetSize.shrinkWrap)
                        : null,
                  ),
                );
              },
            ),
    );
  }

  Widget _buildScheduledTab() {
    if (_loadingScheduled && _scheduled.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    return RefreshIndicator(
      onRefresh: _loadScheduled,
      child: _scheduled.isEmpty
          ? ListView(
              children: [
                SizedBox(height: MediaQuery.of(context).size.height * 0.3),
                const Center(
                  child: Column(
                    children: [
                      Icon(Icons.schedule, size: 64),
                      SizedBox(height: 12),
                      Text('لا توجد إشعارات مجدولة'),
                    ],
                  ),
                ),
              ],
            )
          : ListView.separated(
              padding: const EdgeInsets.all(12),
              itemCount: _scheduled.length,
              separatorBuilder: (_, __) => const SizedBox(height: 4),
              itemBuilder: (context, index) {
                final n = _scheduled[index];
                final scheduledAt = n['scheduledAt'] != null ? DateTime.tryParse(n['scheduledAt']) : null;
                final batchId = n['batchId'] as String? ?? '';
                final title = n['title'] as String? ?? 'بدون عنوان';
                final body = n['body'] as String? ?? '';
                final templateType = n['templateType'] as String? ?? 'CUSTOM';
                final targetAll = n['sendToAll'] as bool? ?? true;

                return Card(
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: Colors.blue.shade50,
                      child: Icon(Icons.schedule, color: Colors.blue, size: 20),
                    ),
                    title: Text(title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                    subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(body, style: TextStyle(fontSize: 12, color: Colors.grey.shade600), maxLines: 1, overflow: TextOverflow.ellipsis),
                      const SizedBox(height: 4),
                      Row(children: [
                        Icon(Icons.schedule, size: 12, color: Colors.grey.shade500),
                        const SizedBox(width: 4),
                        Text('مجدول: ${scheduledAt != null ? DateFormat('yyyy/MM/dd HH:mm').format(scheduledAt) : 'غير معروف'}', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                        const SizedBox(width: 8),
                        Chip(
                          label: Text(targetAll ? 'الجميع' : 'محدد', style: const TextStyle(fontSize: 9)),
                          materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        ),
                      ]),
                    ]),
                    isThreeLine: true,
                    trailing: Row(mainAxisSize: MainAxisSize.min, children: [
                      if (templateType != 'CUSTOM')
                        Chip(label: Text(templateType, style: const TextStyle(fontSize: 9)), materialTapTargetSize: MaterialTapTargetSize.shrinkWrap),
                      const SizedBox(width: 4),
                      IconButton(
                        icon: const Icon(Icons.cancel, color: Colors.red, size: 20),
                        onPressed: () => _cancelScheduled(batchId),
                        tooltip: 'إلغاء',
                      ),
                    ]),
                  ),
                );
              },
            ),
    );
  }

  Widget _buildStatsTab() {
    if (_stats.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    return RefreshIndicator(
      onRefresh: _loadStats,
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('إحصائيات الإشعارات', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          const SizedBox(height: 16),
          Row(children: [
            Expanded(child: _StatCard(label: 'إجمالي المرسلة', value: '${_stats['totalSent'] ?? 0}', icon: Icons.send, color: AppTheme.primaryColor)),
            const SizedBox(width: 12),
            Expanded(child: _StatCard(label: 'إجمالي المستلمة', value: '${_stats['totalReceived'] ?? 0}', icon: Icons.inbox, color: AppTheme.infoColor)),
          ]),
          const SizedBox(height: 12),
          Row(children: [
            Expanded(child: _StatCard(label: 'معدل التسليم', value: '${(_stats['deliveryRate'] as num? ?? 0).toStringAsFixed(1)}%', icon: Icons.check_circle, color: AppTheme.successColor)),
            const SizedBox(width: 12),
            Expanded(child: _StatCard(label: 'مجدولة', value: '${_stats['scheduled'] ?? 0}', icon: Icons.schedule, color: Colors.blue)),
          ]),
          const SizedBox(height: 24),
          const Text('حسب النوع', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const SizedBox(height: 12),
          ...(_stats['byType'] as Map<String, dynamic>? ?? {}).entries.map((e) {
            return Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                leading: CircleAvatar(
                  backgroundColor: _getColor(e.key).withValues(alpha: 0.1),
                  child: Icon(_getIcon(e.key), color: _getColor(e.key), size: 20),
                ),
                title: Text(e.key, style: const TextStyle(fontWeight: FontWeight.w600)),
                trailing: Text('${e.value}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              ),
            );
          }),
        ]),
      ),
    );
  }

  IconData _getIcon(String? type) {
    switch (type) {
      case 'ORDER_CREATED':
      case 'NEW_ORDER':
        return Icons.receipt_long;
      case 'ORDER_STATUS_CHANGED':
        return Icons.local_shipping;
      case 'LOW_STOCK':
        return Icons.warning_amber;
      case 'NEW_USER':
        return Icons.person_add;
      case 'PAYMENT_RECEIVED':
        return Icons.payments;
      case 'DELIVERY_ASSIGNED':
        return Icons.delivery_dining;
      case 'PROMOTIONAL':
        return Icons.local_offer;
      case 'SYSTEM_ALERT':
        return Icons.error;
      case 'B2B_APPLICATION':
        return Icons.business;
      case 'INVOICE_OVERDUE':
        return Icons.receipt;
      default:
        return Icons.notifications;
    }
  }

  Color _getColor(String? type) {
    switch (type) {
      case 'ORDER_CREATED':
      case 'NEW_ORDER':
        return AppTheme.infoColor;
      case 'ORDER_STATUS_CHANGED':
        return AppTheme.primaryColor;
      case 'LOW_STOCK':
        return AppTheme.warningColor;
      case 'NEW_USER':
        return Colors.purple;
      case 'PAYMENT_RECEIVED':
        return AppTheme.successColor;
      case 'DELIVERY_ASSIGNED':
        return Colors.teal;
      case 'PROMOTIONAL':
        return Colors.deepOrange;
      case 'SYSTEM_ALERT':
        return Colors.red;
      case 'B2B_APPLICATION':
        return const Color(0xFF059669);
      case 'INVOICE_OVERDUE':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  String _formatTime(DateTime dt) {
    final diff = DateTime.now().difference(dt);
    if (diff.inMinutes < 1) return 'الآن';
    if (diff.inMinutes < 60) return 'قبل ${diff.inMinutes} د';
    if (diff.inHours < 24) return 'قبل ${diff.inHours} س';
    if (diff.inDays < 7) return 'قبل ${diff.inDays} يوم';
    return '${dt.day}/${dt.month}/${dt.year}';
  }
}

class _StatCard extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color color;

  const _StatCard({required this.label, required this.value, required this.icon, required this.color});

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

Future<DateTime?> showDateTimePicker(BuildContext context) async {
  final date = await showDatePicker(
    context: context,
    initialDate: DateTime.now().add(const Duration(hours: 1)),
    firstDate: DateTime.now(),
    lastDate: DateTime.now().add(const Duration(days: 365)),
  );
  if (date == null) return null;
  final time = await showTimePicker(
    context: context,
    initialTime: TimeOfDay.now(),
  );
  if (time == null) return null;
  return DateTime(date.year, date.month, date.day, time.hour, time.minute);
}