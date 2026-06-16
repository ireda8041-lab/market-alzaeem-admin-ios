import 'dart:async';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:core_package/core_package.dart';
import 'package:url_launcher/url_launcher.dart';
import 'order_tracking_widget.dart';

class OrderTrackingScreen extends ConsumerStatefulWidget {
  final int orderId;
  final String orderNumber;

  const OrderTrackingScreen({
    super.key,
    required this.orderId,
    required this.orderNumber,
  });

  @override
  ConsumerState<OrderTrackingScreen> createState() => _OrderTrackingScreenState();
}

class _OrderTrackingScreenState extends ConsumerState<OrderTrackingScreen> {
  Map<String, dynamic>? _trackingData;
  bool _loading = true;
  String? _error;
  StreamSubscription? _rtSub;
  Timer? _pollTimer;
  double? _agentLat;
  double? _agentLng;
  double? _destLat;
  double? _destLng;
  String _timeSinceLastUpdate = '';

  @override
  void initState() {
    super.initState();
    _loadTracking();
    _pollTimer = Timer.periodic(const Duration(seconds: 30), (_) => _loadTracking());
    _connectRealtime();
  }

  void _connectRealtime() {
    try {
      final rt = ref.read(realtimeClientProvider);
      rt.subscribe('delivery.${widget.orderId}');
      _rtSub = rt.messages.listen((msg) {
        if (msg.event == 'delivery.location_updated' || msg.event == 'delivery.${widget.orderId}.location') {
          final lat = msg.data['latitude'] as num?;
          final lng = msg.data['longitude'] as num?;
          if (lat != null && lng != null) {
            setState(() {
              _agentLat = lat.toDouble();
              _agentLng = lng.toDouble();
              _timeSinceLastUpdate = 'منذ لحظات';
            });
          }
        } else if (msg.event == 'delivery.status_changed' || msg.event == 'order.status_changed') {
          _loadTracking();
        }
      });
    } catch (e) {
      debugPrint('WebSocket connection error for order ${widget.orderId}: $e');
    }
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    _rtSub?.cancel();
    super.dispose();
  }

  Future<void> _loadTracking() async {
    try {
      final client = ref.read(apiClientProvider);
      final res = await client.get('/api/orders/track', queryParameters: {'orderId': widget.orderId});
      if (!mounted) return;
      if (res.data['success'] == true) {
        setState(() {
          _trackingData = res.data['data'] as Map<String, dynamic>?;
          _loading = false;
          _error = null;
          if (_trackingData?['deliveryLatitude'] != null) _destLat = (_trackingData!['deliveryLatitude'] as num).toDouble();
          if (_trackingData?['deliveryLongitude'] != null) _destLng = (_trackingData!['deliveryLongitude'] as num).toDouble();
          if (_trackingData?['agentLatitude'] != null) _agentLat = (_trackingData!['agentLatitude'] as num).toDouble();
          if (_trackingData?['agentLongitude'] != null) _agentLng = (_trackingData!['agentLongitude'] as num).toDouble();
          _timeSinceLastUpdate = _calculateTimeSince(_trackingData?['agentLocationUpdatedAt'] as String?);
        });
      } else {
        if (_loading) setState(() { _error = 'فشل تحميل معلومات التتبع'; _loading = false; });
      }
    } catch (e) {
      if (!mounted) return;
      if (_loading) {
        setState(() { _error = 'فشل تحميل التتبع'; _loading = false; });
      }
    }
  }

  String _calculateTimeSince(String? updatedAt) {
    if (updatedAt == null) return '';
    final dt = DateTime.tryParse(updatedAt);
    if (dt == null) return '';
    final diff = DateTime.now().difference(dt);
    if (diff.inSeconds < 60) return 'منذ ${diff.inSeconds} ثانية';
    if (diff.inMinutes < 60) return 'منذ ${diff.inMinutes} دقيقة';
    return 'منذ ${diff.inHours} ساعة';
  }

  Future<void> _callDeliveryAgent(String phone) async {
    final uri = Uri.parse('tel:$phone');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    } else {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('لا يمكن إجراء المكالمة'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }

  Future<void> _openInGoogleMaps() async {
    if (_destLat == null || _destLng == null) return;
    final googleUri = Uri.parse('https://www.google.com/maps/dir/?api=1&destination=$_destLat,$_destLng');
    if (await canLaunchUrl(googleUri)) {
      await launchUrl(googleUri);
    }
  }

  String _calculateDistance() {
    if (_agentLat == null || _agentLng == null || _destLat == null || _destLng == null) return '';
    const R = 6371.0;
    final dLat = _radians(_destLat! - _agentLat!);
    final dLon = _radians(_destLng! - _agentLng!);
    final a = sin(dLat / 2) * sin(dLat / 2) +
        cos(_radians(_agentLat!)) * cos(_radians(_destLat!)) * sin(dLon / 2) * sin(dLon / 2);
    final c = 2 * atan2(sqrt(a), sqrt(1 - a));
    final distance = R * c;
    if (distance < 1) return '${(distance * 1000).toStringAsFixed(0)} م';
    return '${distance.toStringAsFixed(1)} كم';
  }

  double _radians(double deg) => deg * pi / 180;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('تتبع الطلب ${widget.orderNumber}'), centerTitle: true),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? ErrorState(message: _error!, onRetry: () { setState(() { _loading = true; _error = null; }); _loadTracking(); })
              : RefreshIndicator(
                  onRefresh: _loadTracking,
                  child: SingleChildScrollView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(16),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      OrderTrackingTimeline(currentStatus: (_trackingData?['status'] as String?) ?? 'PENDING'),
                      const SizedBox(height: 16),
                      if (_trackingData?['eta'] != null) _buildETACard(),
                      const SizedBox(height: 12),
                      if (_trackingData?['deliveryAgent'] != null) _buildAgentCard(),
                      const SizedBox(height: 12),
                      if (_agentLat != null || _destLat != null) _buildMapSection(),
                      const SizedBox(height: 16),
                      if (_trackingData?['orderSummary'] != null) _buildOrderSummary(),
                    ]),
                  ),
                ),
    );
  }

  Widget _buildETACard() {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(children: [
          Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.orange.shade50, borderRadius: BorderRadius.circular(8)),
            child: const Icon(Icons.access_time, color: Colors.orange, size: 24)),
          const SizedBox(width: 12),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('الوقت المتوقع للتوصيل', style: TextStyle(fontSize: 12, color: Colors.grey)),
            const SizedBox(height: 4),
            Text(_trackingData!['eta'] as String, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ])),
        ]),
      ),
    );
  }

  Widget _buildAgentCard() {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.blue.shade50, borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.person, color: Colors.blue, size: 20)),
            const SizedBox(width: 12),
            const Text('مندوب التوصيل', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            if (_timeSinceLastUpdate.isNotEmpty) ...[
              const Spacer(),
              Text(_timeSinceLastUpdate, style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
            ],
          ]),
          const SizedBox(height: 16),
          Row(children: [
            CircleAvatar(
              radius: 24,
              backgroundColor: Colors.green.shade100,
              child: Icon(Icons.delivery_dining, color: Colors.green.shade700, size: 28),
            ),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(_trackingData!['deliveryAgent']['name'] as String? ?? 'مندوب التوصيل', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
              const SizedBox(height: 4),
              Row(children: [
                const Icon(Icons.phone, size: 14, color: Colors.grey),
                const SizedBox(width: 4),
                Text(_trackingData!['deliveryAgent']['phone'] as String? ?? '', style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
              ]),
              if (_agentLat != null && _destLat != null) ...[
                const SizedBox(height: 2),
                Row(children: [
                  const Icon(Icons.near_me, size: 14, color: Colors.grey),
                  const SizedBox(width: 4),
                  Text('المسافة: ${_calculateDistance()}', style: TextStyle(fontSize: 12, color: Colors.grey.shade500)),
                ]),
              ],
            ])),
            Column(children: [
              SizedBox(
                height: 44,
                child: ElevatedButton.icon(
                  onPressed: () => _callDeliveryAgent(_trackingData!['deliveryAgent']['phone'] as String? ?? ''),
                  icon: const Icon(Icons.phone, size: 18),
                  label: const Text('اتصال'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green.shade600, foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
              ),
            ]),
          ]),
        ]),
      ),
    );
  }

  Widget _buildMapSection() {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.map, color: Colors.red, size: 20)),
            const SizedBox(width: 12),
            const Text('التتبع المباشر', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const Spacer(),
            if (_agentLat != null)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: Colors.green.shade50,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.green.shade200),
                ),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  Container(width: 8, height: 8, decoration: const BoxDecoration(color: Colors.green, shape: BoxShape.circle)),
                  const SizedBox(width: 4),
                  Text(_timeSinceLastUpdate.isEmpty ? 'متصل' : _timeSinceLastUpdate, style: TextStyle(fontSize: 10, color: Colors.green.shade700)),
                ]),
              ),
          ]),
          const SizedBox(height: 12),
          Container(
            height: 220,
            width: double.infinity,
            decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), color: Colors.grey.shade100),
            clipBehavior: Clip.antiAlias,
            child: _buildMapImage(),
          ),
          const SizedBox(height: 8),
          Row(children: [
            Icon(Icons.location_on, size: 16, color: Colors.red),
            const SizedBox(width: 6),
            Expanded(child: Text(_trackingData?['address'] as String? ?? 'عنوان التوصيل', style: TextStyle(fontSize: 13, color: Colors.grey.shade700))),
          ]),
          if (_agentLat != null && _destLat != null) ...[
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: _openInGoogleMaps,
                icon: const Icon(Icons.navigation),
                label: const Text('فتح في خرائط Google'),
              ),
            ),
          ],
        ]),
      ),
    );
  }

  Widget _buildMapImage() {
    double centerLat = _destLat ?? 30.0;
    double centerLng = _destLng ?? 31.0;

    if (_agentLat != null && _destLat != null) {
      centerLat = (_agentLat! + _destLat!) / 2;
      centerLng = (_agentLng! + _destLng!) / 2;
    }

    final markers = <Marker>[];
    if (_destLat != null && _destLng != null) {
      markers.add(Marker(
        point: LatLng(_destLat!, _destLng!),
        width: 36,
        height: 48,
        child: const Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(Icons.location_on, color: Colors.red, size: 36),
          Text('التوصيل', style: TextStyle(color: Colors.red, fontSize: 9, fontWeight: FontWeight.bold)),
        ]),
      ));
    }
    if (_agentLat != null && _agentLng != null) {
      markers.add(Marker(
        point: LatLng(_agentLat!, _agentLng!),
        width: 36,
        height: 48,
        child: const Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(Icons.delivery_dining, color: Colors.green, size: 36),
          Text('المندوب', style: TextStyle(color: Colors.green, fontSize: 9, fontWeight: FontWeight.bold)),
        ]),
      ));
    }

    return Stack(
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(8),
          child: FlutterMap(
            options: MapOptions(
              initialCenter: LatLng(centerLat, centerLng),
              initialZoom: 14,
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                userAgentPackageName: 'com.market_alzaeem.customer',
              ),
              MarkerLayer(markers: markers),
            ],
          ),
        ),
        if (_agentLat != null && _destLat != null)
          Positioned(bottom: 8, left: 8, child: _buildMapLegend()),
        Positioned(top: 8, right: 8,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(6)),
            child: Text('${_calculateDistance()}', style: const TextStyle(color: Colors.white, fontSize: 11)),
          ),
        ),
      ],
    );
  }

  Widget _buildMapLegend() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(8)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Row(mainAxisSize: MainAxisSize.min, children: [
          Container(width: 10, height: 10, decoration: const BoxDecoration(color: Colors.green, shape: BoxShape.circle)),
          const SizedBox(width: 4),
          const Text('المندوب', style: TextStyle(color: Colors.white, fontSize: 10)),
        ]),
        const SizedBox(width: 12),
        Row(mainAxisSize: MainAxisSize.min, children: [
          Container(width: 10, height: 10, decoration: const BoxDecoration(color: Colors.red, shape: BoxShape.circle)),
          const SizedBox(width: 4),
          const Text('التوصيل', style: TextStyle(color: Colors.white, fontSize: 10)),
        ]),
      ]),
    );
  }

  Widget _buildOrderSummary() {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.teal.shade50, borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.receipt, color: Colors.teal, size: 20)),
            const SizedBox(width: 12),
            const Text('ملخص الطلب', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ]),
          const Divider(height: 20),
          _orderRow('رقم الطلب', widget.orderNumber),
          _orderRow('العنوان', _trackingData!['orderSummary']['address'] as String? ?? ''),
          _orderRow('طريقة الدفع', Order.paymentArabic(_trackingData!['orderSummary']['paymentMethod'] as String? ?? 'CASH_ON_DELIVERY')),
          _orderRow('الإجمالي', '${(_trackingData!['orderSummary']['totalAmount'] as num?)?.toStringAsFixed(2) ?? '0.00'} ج.م'),
        ]),
      ),
    );
  }

  Widget _orderRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Text(label, style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
          const Spacer(),
          Flexible(child: Text(value, style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 13), textAlign: TextAlign.left)),
        ],
      ),
    );
  }
}
