import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../services/admin_delivery_service.dart';
import '../../providers.dart';

class DeliveryMapScreen extends ConsumerStatefulWidget {
  const DeliveryMapScreen({super.key});

  @override
  ConsumerState<DeliveryMapScreen> createState() => _DeliveryMapScreenState();
}

class _DeliveryMapScreenState extends ConsumerState<DeliveryMapScreen> {
  StreamSubscription? _rtSub;
  List<DeliveryAgent> _agents = [];
  List<DeliveryAgent> _onDeliveryAgents = [];
  bool _loading = true;
  @override
  void initState() {
    super.initState();
    _loadAgents();
    _listenRealtime();
  }

  @override
  void dispose() {
    _rtSub?.cancel();
    super.dispose();
  }

  void _listenRealtime() {
    try {
      final rt = ref.read(adminRealtimeClientProvider);
      _rtSub = rt.messages.listen((msg) {
        if (msg.event == 'delivery.agent_update' || msg.event == 'delivery.location_updated') {
          _loadAgents();
        }
      });
    } catch (_) {}
  }

  Future<void> _loadAgents() async {
    try {
      final svc = ref.read(adminDeliveryServiceProvider);
      final result = await svc.getAgents(limit: 100);
      if (!mounted) return;
      setState(() {
        _agents = result.agents;
        _onDeliveryAgents = result.agents.where((a) => a.isOnDelivery && a.latitude != null).toList();
        _loading = false;
      });
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _callAgent(String phone) async {
    final uri = Uri.parse('tel:$phone');
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  @override
  Widget build(BuildContext context) {
    final activeCount = _agents.where((a) => a.isActive).length;
    final onDeliveryCount = _agents.where((a) => a.isOnDelivery).length;

    return Scaffold(
      appBar: AppBar(
        title: const Text('خريطة المندوبين'),
        centerTitle: true,
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: _loadAgents),
        ],
      ),
      body: Column(children: [
        // Stats bar
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          color: Colors.grey.shade50,
          child: Row(children: [
            _StatChip(label: 'إجمالي', value: '${_agents.length}', color: Colors.blue),
            const SizedBox(width: 8),
            _StatChip(label: 'نشط', value: '$activeCount', color: Colors.green),
            const SizedBox(width: 8),
            _StatChip(label: 'على التوصيل', value: '$onDeliveryCount', color: Colors.orange),
            const SizedBox(width: 8),
            _StatChip(label: 'بموقع', value: '${_onDeliveryAgents.length}', color: Colors.purple),
          ]),
        ),
        // Map/List toggle
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _buildAgentListView(),
        ),
      ]),
    );
  }

  Widget _buildAgentListView() {
    final displayList = _onDeliveryAgents.isNotEmpty ? _onDeliveryAgents : _agents;

    if (displayList.isEmpty) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.delivery_dining, size: 64, color: Colors.grey),
            SizedBox(height: 12),
            Text('لا يوجد مندوبين', style: TextStyle(fontSize: 16, color: Colors.grey)),
            SizedBox(height: 4),
            Text('لا يوجد مندوبين متاحين حالياً', style: TextStyle(fontSize: 13, color: Colors.grey)),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _loadAgents,
      child: ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: displayList.length,
        itemBuilder: (_, i) {
          final agent = displayList[i];
          final recentTime = agent.lastLocationUpdate != null
              ? 'آخر تحديث: ${_timeAgo(agent.lastLocationUpdate!)}'
              : 'بدون موقع';

          return Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: InkWell(
              borderRadius: BorderRadius.circular(12),
              onTap: () => _showAgentDetail(agent),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(children: [
                  Stack(
                    children: [
                      CircleAvatar(
                        radius: 28,
                        backgroundColor: _statusColor(agent.status).withValues(alpha: 0.15),
                        child: Icon(Icons.delivery_dining, color: _statusColor(agent.status), size: 28),
                      ),
                      if (agent.latitude != null)
                        Positioned(
                          bottom: 0, right: 0,
                          child: Container(
                            width: 14, height: 14,
                            decoration: BoxDecoration(
                              color: Colors.green,
                              shape: BoxShape.circle,
                              border: Border.all(color: Colors.white, width: 2),
                            ),
                            child: const Icon(Icons.my_location, size: 8, color: Colors.white),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(width: 12),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Text(agent.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: _statusColor(agent.status).withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(_statusLabel(agent.status), style: TextStyle(fontSize: 10, color: _statusColor(agent.status))),
                      ),
                    ]),
                    if (agent.zone != null) Text('منطقة: ${agent.zone}', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                    if (agent.branchName != null) Text('فرع: ${agent.branchName}', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                    Row(children: [
                      if (agent.latitude != null && _destLatExists(agent.id)) ...[
                        Icon(Icons.near_me, size: 12, color: Colors.grey.shade500),
                        const SizedBox(width: 4),
                        Text('في طريقه للتوصيل', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                        const SizedBox(width: 8),
                      ],
                      Text(recentTime, style: TextStyle(fontSize: 10, color: Colors.grey.shade400)),
                    ]),
                  ])),
                  Column(children: [
                    IconButton(
                      icon: const Icon(Icons.phone, color: Colors.green),
                      onPressed: () => _callAgent(agent.phone),
                    ),
                    Text('${agent.todayDeliveries} اليوم', style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
                  ]),
                ]),
              ),
            ),
          );
        },
      ),
    );
  }

  void _showAgentDetail(DeliveryAgent agent) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Center(
            child: Container(width: 40, height: 4, decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2))),
          ),
          const SizedBox(height: 20),
          Row(children: [
            CircleAvatar(radius: 32, child: Icon(Icons.delivery_dining, size: 32)),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(agent.name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              Text('${agent.phone}', style: TextStyle(color: Colors.grey.shade600)),
            ])),
          ]),
          const Divider(height: 24),
          _detailRow('الحالة', _statusLabel(agent.status)),
          _detailRow('الفرع', agent.branchName ?? '-'),
          _detailRow('المنطقة', agent.zone ?? '-'),
          _detailRow('توصيل اليوم', '${agent.todayDeliveries}'),
          _detailRow('إجمالي التوصيل', '${agent.totalDeliveries}'),
          _detailRow('الرصيد', '${agent.balance.toStringAsFixed(2)} ج.م'),
          if (agent.latitude != null) ...[
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () {
                  Navigator.pop(ctx);
                  _openAgentLocation(agent.latitude!, agent.longitude!);
                },
                icon: const Icon(Icons.map),
                label: const Text('عرض موقع المندوب'),
              ),
            ),
          ],
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: () {
                Navigator.pop(ctx);
                _callAgent(agent.phone);
              },
              icon: const Icon(Icons.phone),
              label: const Text('اتصال بالمندوب'),
            ),
          ),
          const SizedBox(height: 12),
        ]),
      ),
    );
  }

  Future<void> _openAgentLocation(double lat, double lng) async {
    final uri = Uri.parse('https://www.google.com/maps/search/?api=1&query=$lat,$lng');
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  bool _destLatExists(int agentId) {
    return false;
  }

  Widget _detailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Text(label, style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
          const Spacer(),
          Text(value, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
        ],
      ),
    );
  }

  String _timeAgo(DateTime dt) {
    final diff = DateTime.now().difference(dt);
    if (diff.inSeconds < 60) return 'منذ ثوان';
    if (diff.inMinutes < 60) return 'منذ ${diff.inMinutes} د';
    return 'منذ ${diff.inHours} س';
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'active': return Colors.green;
      case 'on_delivery': return Colors.orange;
      case 'inactive': return Colors.grey;
      default: return Colors.grey;
    }
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'active': return 'نشط';
      case 'on_delivery': return 'توصيل';
      case 'inactive': return 'غير نشط';
      default: return status;
    }
  }
}

class _StatChip extends StatelessWidget {
  final String label;
  final String value;
  final Color color;

  const _StatChip({required this.label, required this.value, required this.color});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 6),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Column(children: [
          Text(value, style: TextStyle(color: color, fontSize: 18, fontWeight: FontWeight.bold)),
          Text(label, style: TextStyle(color: color, fontSize: 9)),
        ]),
      ),
    );
  }
}