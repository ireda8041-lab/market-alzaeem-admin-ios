import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});

  @override
  ConsumerState<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  List<AppNotification> _items = [];
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;
  int _unread = 0;
  int _page = 1;
  int _totalPages = 1;
  bool _hasMore = true;
  final _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _load();
    _scrollController.addListener(_onScroll);
  }

  void _onScroll() {
    if (_scrollController.position.pixels >= _scrollController.position.maxScrollExtent - 200 &&
        !_loadingMore && _hasMore && !_loading) {
      _loadMore();
    }
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; _page = 1; });
    try {
      final service = ref.read(notificationServiceProvider);
      final result = await service.getNotifications(page: _page);
      if (!mounted) return;
      setState(() {
        _items = result.notifications;
        _unread = result.unreadCount;
        _totalPages = result.totalPages;
        _hasMore = _page < _totalPages;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'تعذر تحميل الإشعارات';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      setState(() { _error = errorMessage; _loading = false; });
    }
  }

  Future<void> _loadMore() async {
    if (_loadingMore || !_hasMore) return;
    setState(() => _loadingMore = true);
    try {
      final nextPage = _page + 1;
      final result = await ref.read(notificationServiceProvider).getNotifications(page: nextPage);
      if (!mounted) return;
      setState(() {
        _items.addAll(result.notifications);
        _unread = result.unreadCount;
        _totalPages = result.totalPages;
        _page = nextPage;
        _hasMore = _page < _totalPages;
        _loadingMore = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loadingMore = false);
    }
  }

  Future<void> _markRead(int? id) async {
    try {
      await ref.read(notificationServiceProvider).markRead(notificationId: id);
      _load();
    } catch (_) {}
  }

  Future<void> _markAllRead() async {
    try {
      await ref.read(notificationServiceProvider).markRead();
      _load();
    } catch (_) {}
  }

  Future<void> _deleteNotification(int id) async {
    final index = _items.indexWhere((n) => n.id == id);
    if (index == -1) return;
    final removed = _items.removeAt(index);
    setState(() {});
    try {
      await ref.read(notificationServiceProvider).deleteNotification(id);
    } catch (_) {
      if (mounted) setState(() => _items.insert(index, removed));
    }
  }

  IconData _getIcon(String? type) {
    switch (type) {
      case 'ORDER_CREATED': return Icons.receipt_long;
      case 'ORDER_STATUS_CHANGED': return Icons.local_shipping;
      case 'PROMOTION': return Icons.discount;
      case 'LOW_STOCK': return Icons.warning_amber;
      default: return Icons.notifications;
    }
  }

  Color _getColor(String? type) {
    switch (type) {
      case 'ORDER_CREATED': return AppTheme.infoColor;
      case 'ORDER_STATUS_CHANGED': return AppTheme.primaryColor;
      case 'PROMOTION': return AppTheme.warningColor;
      case 'LOW_STOCK': return AppTheme.errorColor;
      default: return Colors.grey;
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('الإشعارات'),
        actions: [
          if (_unread > 0)
            TextButton(onPressed: _markAllRead, child: const Text('تحديد الكل كمقروء', style: TextStyle(fontSize: 12))),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? ErrorState(message: _error!, onRetry: _load)
              : _items.isEmpty
                  ? RefreshIndicator(
                      onRefresh: _load,
                      child: ListView(children: [
                        SizedBox(height: MediaQuery.of(context).size.height * 0.3),
                        Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                          Icon(Icons.notifications_none, size: 64, color: Colors.grey.shade300),
                          const SizedBox(height: 12),
                          Text('لا توجد إشعارات', style: TextStyle(color: Colors.grey.shade500)),
                        ])),
                      ]),
                    )
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.separated(
                        controller: _scrollController,
                        padding: const EdgeInsets.all(12),
                        itemCount: _items.length + (_hasMore ? 1 : 0),
                        separatorBuilder: (_, __) => const SizedBox(height: 4),
                        itemBuilder: (context, index) {
                          if (index >= _items.length) {
                            return const Padding(
                              padding: EdgeInsets.symmetric(vertical: 16),
                              child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
                            );
                          }
                          final n = _items[index];
                          return Dismissible(
                            key: Key('notification-${n.id}'),
                            direction: DismissDirection.endToStart,
                            background: Container(
                              alignment: Alignment.centerLeft,
                              padding: const EdgeInsets.only(left: 24),
                              color: AppTheme.errorColor,
                              child: const Icon(Icons.delete, color: Colors.white),
                            ),
                            confirmDismiss: (_) async {
                              _deleteNotification(n.id);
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
                                onTap: () {
                                  if (!n.isRead) _markRead(n.id);
                                  if (n.type == 'ORDER_CREATED' || n.type == 'ORDER_STATUS_CHANGED') {
                                    Navigator.of(context).pushNamed('/orders');
                                  }
                                },
                              ),
                            ),
                          );
                        },
                      ),
                    ),
    );
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }
}
