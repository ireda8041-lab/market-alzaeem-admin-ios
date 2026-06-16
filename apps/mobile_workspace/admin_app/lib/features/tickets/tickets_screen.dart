import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';
import '../../providers.dart';
import '../../services/admin_tickets_service.dart';

class TicketsScreen extends ConsumerStatefulWidget {
  const TicketsScreen({super.key});

  @override
  ConsumerState<TicketsScreen> createState() => _TicketsScreenState();
}

class _TicketsScreenState extends ConsumerState<TicketsScreen> {
  final _searchCtrl = TextEditingController();
  final _scrollController = ScrollController();
  List<SupportTicket> _tickets = [];
  ({int open, int inProgress, int resolved, int closed})? _stats;
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;
  int _page = 1;
  int _totalPages = 1;
  int _currentTab = 0;

  @override
  void initState() {
    super.initState();
    _load();
    _loadStats();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  bool get _hasMore => _page < _totalPages;

  String? get _statusFilter {
    switch (_currentTab) {
      case 0: return null;
      case 1: return 'open';
      case 2: return 'in_progress';
      case 3: return 'resolved';
      default: return null;
    }
  }

  void _onScroll() {
    if (_scrollController.hasClients &&
        _scrollController.position.pixels >= _scrollController.position.maxScrollExtent - 200 &&
        _hasMore && !_loadingMore) {
      _loadMore();
    }
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; _page = 1; _tickets = []; });
    try {
      final result = await ref.read(adminTicketsServiceProvider).getTickets(
        page: 1,
        limit: 20,
        status: _statusFilter,
        search: _searchCtrl.text.isEmpty ? null : _searchCtrl.text,
      );
      if (!mounted) return;
      setState(() {
        _tickets = result.tickets;
        _totalPages = result.totalPages;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      String msg = 'تعذر تحميل التذاكر';
      if (e is SocketException) msg = 'تحقق من الاتصال بالإنترنت';
      else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) msg = 'انتهاء وقت الطلب';
      setState(() { _error = msg; _loading = false; });
    }
  }

  Future<void> _loadMore() async {
    if (_loadingMore || !_hasMore) return;
    setState(() => _loadingMore = true);
    try {
      final nextPage = _page + 1;
      final result = await ref.read(adminTicketsServiceProvider).getTickets(
        page: nextPage,
        limit: 20,
        status: _statusFilter,
        search: _searchCtrl.text.isEmpty ? null : _searchCtrl.text,
      );
      if (!mounted) return;
      setState(() {
        _tickets.addAll(result.tickets);
        _page = nextPage;
        _totalPages = result.totalPages;
        _loadingMore = false;
      });
    } catch (_) {
      if (mounted) setState(() => _loadingMore = false);
    }
  }

  Future<void> _loadStats() async {
    try {
      final stats = await ref.read(adminTicketsServiceProvider).getTicketStats();
      if (!mounted) return;
      setState(() => _stats = stats);
    } catch (_) {}
  }

  void _onSearch() {
    _load();
    _loadStats();
  }

  void _switchTab(int index) {
    if (_currentTab == index) return;
    setState(() => _currentTab = index);
    _load();
    _loadStats();
  }

  Future<void> _showTicketDetail(SupportTicket ticket) async {
    final replyCtrl = TextEditingController();
    final scrollCtrl = ScrollController();
    SupportTicket current = ticket;

    if (current.messages.isEmpty) {
      try {
        current = await ref.read(adminTicketsServiceProvider).getTicketById(ticket.id);
        if (!mounted) return;
      } catch (_) {}
    }

    if (!mounted) return;
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) => Container(
            height: MediaQuery.of(context).size.height * 0.85,
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                Center(
                  child: Container(width: 40, height: 4, decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2))),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(current.subject, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              Text(current.userName, style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                              if (current.userPhone != null) ...[
                                const SizedBox(width: 8),
                                Text(current.userPhone!, style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                              ],
                            ],
                          ),
                        ],
                      ),
                    ),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        _statusBadge(current.status),
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: current.priorityColor.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(current.priorityLabel, style: TextStyle(fontSize: 11, color: current.priorityColor, fontWeight: FontWeight.w600)),
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    _StatusActionBtn(
                      label: 'قيد المعالجة',
                      color: AppTheme.warningColor,
                      icon: Icons.hourglass_top,
                      onTap: current.status == 'in_progress' ? null : () async {
                        try {
                          await ref.read(adminTicketsServiceProvider).updateStatus(current.id, 'in_progress');
                          setSheetState(() => current = SupportTicket(
                            id: current.id, userId: current.userId, userName: current.userName,
                            userPhone: current.userPhone, subject: current.subject, status: 'in_progress',
                            priority: current.priority, messages: current.messages,
                            createdAt: current.createdAt, updatedAt: DateTime.now(), unreadCount: 0,
                          ));
                        } catch (_) {}
                      },
                    ),
                    const SizedBox(width: 6),
                    _StatusActionBtn(
                      label: 'محلولة',
                      color: AppTheme.successColor,
                      icon: Icons.check_circle,
                      onTap: current.status == 'resolved' ? null : () async {
                        try {
                          await ref.read(adminTicketsServiceProvider).updateStatus(current.id, 'resolved');
                          setSheetState(() => current = SupportTicket(
                            id: current.id, userId: current.userId, userName: current.userName,
                            userPhone: current.userPhone, subject: current.subject, status: 'resolved',
                            priority: current.priority, messages: current.messages,
                            createdAt: current.createdAt, updatedAt: DateTime.now(), unreadCount: 0,
                          ));
                        } catch (_) {}
                      },
                    ),
                    const SizedBox(width: 6),
                    _StatusActionBtn(
                      label: 'مغلقة',
                      color: Colors.grey,
                      icon: Icons.block,
                      onTap: current.status == 'closed' ? null : () async {
                        try {
                          await ref.read(adminTicketsServiceProvider).updateStatus(current.id, 'closed');
                          setSheetState(() => current = SupportTicket(
                            id: current.id, userId: current.userId, userName: current.userName,
                            userPhone: current.userPhone, subject: current.subject, status: 'closed',
                            priority: current.priority, messages: current.messages,
                            createdAt: current.createdAt, updatedAt: DateTime.now(), unreadCount: 0,
                          ));
                        } catch (_) {}
                      },
                    ),
                  ],
                ),
                const Divider(height: 24),
                Expanded(
                  child: current.messages.isEmpty
                      ? Center(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(Icons.chat_bubble_outline, size: 48, color: Colors.grey.shade300),
                              const SizedBox(height: 8),
                              Text('لا توجد رسائل بعد', style: TextStyle(color: Colors.grey.shade500)),
                            ],
                          ),
                        )
                      : ListView.builder(
                          controller: scrollCtrl,
                          itemCount: current.messages.length,
                          padding: EdgeInsets.zero,
                          itemBuilder: (_, i) {
                            final msg = current.messages[i];
                            final isAdmin = msg.isFromAdmin;
                            final timeStr = DateFormat('yyyy/MM/dd HH:mm', 'ar').format(msg.createdAt);
                            return Padding(
                              padding: const EdgeInsets.only(bottom: 10),
                              child: Row(
                                mainAxisAlignment: isAdmin ? MainAxisAlignment.start : MainAxisAlignment.end,
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (isAdmin) ...[
                                    CircleAvatar(
                                      radius: 14,
                                      backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.15),
                                      child: Text('أ', style: TextStyle(fontSize: 12, color: AppTheme.primaryColor, fontWeight: FontWeight.bold)),
                                    ),
                                    const SizedBox(width: 8),
                                  ],
                                  Flexible(
                                    child: Container(
                                      padding: const EdgeInsets.all(12),
                                      decoration: BoxDecoration(
                                        color: isAdmin ? AppTheme.primaryColor.withValues(alpha: 0.08) : Colors.grey.shade100,
                                        borderRadius: BorderRadius.circular(12).copyWith(
                                          bottomLeft: isAdmin ? Radius.zero : const Radius.circular(12),
                                          bottomRight: isAdmin ? const Radius.circular(12) : Radius.zero,
                                        ),
                                      ),
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(msg.message, style: const TextStyle(fontSize: 13, height: 1.4)),
                                          const SizedBox(height: 4),
                                          Row(
                                            mainAxisSize: MainAxisSize.min,
                                            children: [
                                              if (msg.attachments.isNotEmpty) ...[
                                                const Icon(Icons.attach_file, size: 12, color: Colors.grey),
                                                const SizedBox(width: 4),
                                              ],
                                              Text(timeStr, style: TextStyle(fontSize: 10, color: Colors.grey.shade500)),
                                            ],
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                  if (!isAdmin) ...[
                                    const SizedBox(width: 8),
                                    CircleAvatar(
                                      radius: 14,
                                      backgroundColor: Colors.grey.shade200,
                                      child: Text(current.userName.isNotEmpty ? current.userName[0] : '?', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                                    ),
                                  ],
                                ],
                              ),
                            );
                          },
                        ),
                ),
                Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    border: Border(top: BorderSide(color: Colors.grey.shade200)),
                  ),
                  padding: const EdgeInsets.only(top: 8),
                  child: Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: replyCtrl,
                          decoration: InputDecoration(
                            hintText: 'اكتب رداً...',
                            filled: true,
                            fillColor: Colors.grey.shade100,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: BorderSide.none),
                          ),
                          maxLines: 3,
                          minLines: 1,
                          textInputAction: TextInputAction.send,
                          onSubmitted: (v) {
                            if (v.trim().isNotEmpty) _sendReply(current.id, v.trim(), setSheetState);
                          },
                        ),
                      ),
                      const SizedBox(width: 8),
                      Material(
                        color: AppTheme.primaryColor,
                        borderRadius: BorderRadius.circular(24),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(24),
                          onTap: () {
                            final text = replyCtrl.text.trim();
                            if (text.isNotEmpty) _sendReply(current.id, text, setSheetState);
                          },
                          child: Container(
                            padding: const EdgeInsets.all(12),
                            child: const Icon(Icons.send, color: Colors.white, size: 22),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
      ),
    ).whenComplete(() {
      replyCtrl.dispose();
      scrollCtrl.dispose();
      _load();
      _loadStats();
    });
  }

  Future<void> _sendReply(int ticketId, String message, void Function(VoidCallback) setSheetState) async {
    try {
      await ref.read(adminTicketsServiceProvider).sendMessage(ticketId, message);
      if (!mounted) return;
      setSheetState(() {});
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(e.toString().replaceFirst('Exception: ', '')),
        backgroundColor: AppTheme.errorColor,
      ));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('الدعم الفني'),
        centerTitle: true,
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: () { _load(); _loadStats(); }),
        ],
      ),
      body: Column(
        children: [
          _buildStatsBar(),
          _buildSearchBar(),
          _buildTabs(),
          Expanded(child: _buildBody()),
        ],
      ),
    );
  }

  Widget _buildStatsBar() {
    final s = _stats;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Colors.grey.shade200)),
      ),
      child: Row(
        children: [
          _StatBadge(label: 'فتح', value: '${s?.open ?? 0}', color: AppTheme.warningColor, icon: Icons.email),
          const SizedBox(width: 8),
          _StatBadge(label: 'قيد المعالجة', value: '${s?.inProgress ?? 0}', color: AppTheme.infoColor, icon: Icons.hourglass_top),
          const SizedBox(width: 8),
          _StatBadge(label: 'محلول', value: '${s?.resolved ?? 0}', color: AppTheme.successColor, icon: Icons.check_circle),
          const SizedBox(width: 8),
          _StatBadge(label: 'مغلق', value: '${s?.closed ?? 0}', color: Colors.grey, icon: Icons.cancel),
        ],
      ),
    );
  }

  Widget _buildSearchBar() {
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
      color: Colors.white,
      child: TextField(
        controller: _searchCtrl,
        decoration: InputDecoration(
          hintText: 'بحث بالموضوع أو اسم المستخدم...',
          prefixIcon: const Icon(Icons.search, size: 20),
          suffixIcon: _searchCtrl.text.isNotEmpty
              ? IconButton(
                  icon: const Icon(Icons.clear, size: 18),
                  onPressed: () { _searchCtrl.clear(); _onSearch(); },
                )
              : null,
          filled: true,
          fillColor: Colors.grey.shade100,
          contentPadding: const EdgeInsets.symmetric(vertical: 0, horizontal: 12),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
        ),
        textInputAction: TextInputAction.search,
        onSubmitted: (_) => _onSearch(),
        onChanged: (v) {
          if (v.isEmpty) _onSearch();
        },
      ),
    );
  }

  Widget _buildTabs() {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Colors.grey.shade200)),
      ),
      child: Row(
        children: [
          _TabItem(label: 'الكل', count: _tickets.length, selected: _currentTab == 0, onTap: () => _switchTab(0)),
          _TabItem(label: 'مفتوحة', count: _stats?.open ?? 0, selected: _currentTab == 1, onTap: () => _switchTab(1)),
          _TabItem(label: 'قيد المعالجة', count: _stats?.inProgress ?? 0, selected: _currentTab == 2, onTap: () => _switchTab(2)),
          _TabItem(label: 'محلولة', count: _stats?.resolved ?? 0, selected: _currentTab == 3, onTap: () => _switchTab(3)),
        ],
      ),
    );
  }

  Widget _buildBody() {
    if (_loading) {
      return ListView.builder(
        itemCount: 6,
        padding: const EdgeInsets.all(12),
        itemBuilder: (_, __) => const Padding(
          padding: EdgeInsets.only(bottom: 12),
          child: Card(child: ShimmerListTile()),
        ),
      );
    }

    if (_error != null) {
      return ErrorState(message: _error!, onRetry: () { _load(); _loadStats(); });
    }

    if (_tickets.isEmpty) {
      final msgs = {
        0: 'لا توجد تذاكر',
        1: 'لا توجد تذاكر مفتوحة',
        2: 'لا توجد تذاكر قيد المعالجة',
        3: 'لا توجد تذاكر محلولة',
      };
      return EmptyState(
        icon: Icons.support_agent_outlined,
        title: msgs[_currentTab]!,
        subtitle: _searchCtrl.text.isNotEmpty ? 'جرب تغيير مصطلح البحث' : null,
      );
    }

    return RefreshIndicator(
      onRefresh: () async { await _load(); await _loadStats(); },
      child: ListView.builder(
        controller: _scrollController,
        padding: const EdgeInsets.all(12),
        itemCount: _tickets.length + (_hasMore ? 1 : 0),
        itemBuilder: (_, index) {
          if (index == _tickets.length) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
            );
          }
          return _TicketCard(ticket: _tickets[index], onTap: () => _showTicketDetail(_tickets[index]));
        },
      ),
    );
  }
}

class _StatBadge extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  final IconData icon;

  const _StatBadge({required this.label, required this.value, required this.color, required this.icon});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 6),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Column(
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 12, color: color),
                const SizedBox(width: 3),
                Text(value, style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: color)),
              ],
            ),
            const SizedBox(height: 2),
            Text(label, style: TextStyle(fontSize: 9, color: Colors.grey.shade600)),
          ],
        ),
      ),
    );
  }
}

class _TabItem extends StatelessWidget {
  final String label;
  final int count;
  final bool selected;
  final VoidCallback onTap;

  const _TabItem({required this.label, required this.count, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12),
          decoration: BoxDecoration(
            border: Border(
              bottom: BorderSide(color: selected ? AppTheme.primaryColor : Colors.transparent, width: 2.5),
            ),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(label, style: TextStyle(
                fontSize: 13, fontWeight: selected ? FontWeight.bold : FontWeight.normal,
                color: selected ? AppTheme.primaryColor : Colors.grey.shade600,
              )),
              const SizedBox(height: 2),
              Text('$count', style: TextStyle(
                fontSize: 11, fontWeight: selected ? FontWeight.w600 : FontWeight.normal,
                color: selected ? AppTheme.primaryColor : Colors.grey.shade400,
              )),
            ],
          ),
        ),
      ),
    );
  }
}

Widget _statusBadge(String status) {
  Color color;
  String label;
  switch (status) {
    case 'open':
      color = AppTheme.warningColor;
      label = 'مفتوحة';
      break;
    case 'in_progress':
      color = AppTheme.infoColor;
      label = 'قيد المعالجة';
      break;
    case 'resolved':
      color = AppTheme.successColor;
      label = 'محلولة';
      break;
    case 'closed':
      color = Colors.grey;
      label = 'مغلقة';
      break;
    default:
      color = Colors.grey;
      label = status;
  }
  return Container(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
    decoration: BoxDecoration(
      color: color.withValues(alpha: 0.1),
      borderRadius: BorderRadius.circular(6),
    ),
    child: Text(label, style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w600)),
  );
}

class _TicketCard extends StatelessWidget {
  final SupportTicket ticket;
  final VoidCallback onTap;

  const _TicketCard({required this.ticket, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final dateStr = DateFormat('yyyy/MM/dd', 'ar').format(ticket.createdAt);

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 4,
                    height: 40,
                    decoration: BoxDecoration(
                      color: ticket.priorityColor,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(ticket.subject, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                        const SizedBox(height: 2),
                        Row(
                          children: [
                            Icon(Icons.person, size: 13, color: Colors.grey.shade500),
                            const SizedBox(width: 4),
                            Text(ticket.userName, style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                          ],
                        ),
                      ],
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: ticket.priorityColor.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(ticket.priorityLabel, style: TextStyle(fontSize: 10, color: ticket.priorityColor, fontWeight: FontWeight.w600)),
                          ),
                          if (ticket.unreadCount > 0) ...[
                            const SizedBox(width: 4),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: AppTheme.errorColor,
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Text('${ticket.unreadCount}', style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                            ),
                          ],
                        ],
                      ),
                      const SizedBox(height: 4),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          _statusBadge(ticket.status),
                          const SizedBox(width: 6),
                          Text(dateStr, style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatusActionBtn extends StatelessWidget {
  final String label;
  final Color color;
  final IconData icon;
  final VoidCallback? onTap;

  const _StatusActionBtn({required this.label, required this.color, required this.icon, this.onTap});

  @override
  Widget build(BuildContext context) {
    final effectiveColor = onTap == null ? Colors.grey : color;
    return Expanded(
      child: Material(
        color: effectiveColor.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(8),
        child: InkWell(
          borderRadius: BorderRadius.circular(8),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 4),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 18, color: effectiveColor),
                const SizedBox(height: 2),
                Text(label, style: TextStyle(fontSize: 10, color: effectiveColor, fontWeight: FontWeight.w600)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
