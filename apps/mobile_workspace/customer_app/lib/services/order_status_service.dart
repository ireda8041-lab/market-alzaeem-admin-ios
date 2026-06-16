import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import '../features/orders/order_detail_screen.dart';

final orderStatusServiceProvider = Provider<OrderStatusService>((ref) {
  final service = OrderStatusService(ref.read(orderServiceProvider));
  ref.onDispose(() => service.dispose());
  return service;
});

class OrderStatusService {
  final OrderService _orderService;
  Timer? _timer;
  final Map<int, String> _previousStatuses = {};
  bool _active = false;

  void Function(int orderId, String oldStatus, String newStatus)? onStatusChanged;

  OrderStatusService(this._orderService);

  void startPolling() {
    if (_active) return;
    _active = true;
    _poll();
    _timer = Timer.periodic(const Duration(seconds: 30), (_) => _poll());
  }

  void stopPolling() {
    _active = false;
    _timer?.cancel();
    _timer = null;
  }

  Future<void> _poll() async {
    try {
      final result = await _orderService.getMyOrders(page: 1, limit: 50);
      for (final order in result.orders) {
        final previous = _previousStatuses[order.id];
        if (previous != null && previous != order.status) {
          onStatusChanged?.call(order.id, previous, order.status);
        }
        _previousStatuses[order.id] = order.status;
      }
    } catch (_) {}
  }

  void dispose() {
    stopPolling();
  }
}

final orderPollingProvider = StateNotifierProvider<OrderPollingNotifier, int>((ref) {
  final service = ref.read(orderStatusServiceProvider);
  return OrderPollingNotifier(service);
});

class OrderPollingNotifier extends StateNotifier<int> {
  final OrderStatusService _service;
  OrderPollingNotifier(this._service) : super(0) {
    _service.onStatusChanged = (orderId, oldStatus, newStatus) {
      state++;
    };
    _service.startPolling();
  }

  @override
  void dispose() {
    _service.stopPolling();
    super.dispose();
  }
}

extension OrderStatusNotifierExt on WidgetRef {
  void showOrderStatusChange(BuildContext context, int orderId, String oldStatus, String newStatus) {
    final newLabel = _statusLabel(newStatus);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('طلب #$orderId: $newLabel'),
        behavior: SnackBarBehavior.floating,
        backgroundColor: AppTheme.primaryColor,
        action: SnackBarAction(
          label: 'عرض',
          textColor: Colors.white,
          onPressed: () {
            Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => OrderDetailScreen(orderId: orderId)),
            );
          },
        ),
      ),
    );
  }
}

String _statusLabel(String status) {
  const labels = {
    'PENDING': 'قيد الانتظار',
    'PROCESSING': 'قيد المعالجة',
    'ACCEPTED': 'مقبول',
    'PREPARING': 'قيد التحضير',
    'READY': 'جاهز',
    'OUT_FOR_DELIVERY': 'خرج للتوصيل',
    'DELIVERED': 'تم التوصيل',
    'CANCELLED': 'ملغي',
    'REJECTED': 'مرفوض',
    'RETURNED': 'مرتجع',
  };
  return labels[status] ?? status;
}
