import 'package:flutter/material.dart';
import 'package:core_package/core_package.dart';

class OrderTrackingTimeline extends StatelessWidget {
  final String currentStatus;

  const OrderTrackingTimeline({super.key, required this.currentStatus});

  static const _allSteps = [
    _TrackingStep('PENDING', 'قيد الانتظار', Icons.receipt_long),
    _TrackingStep('ACCEPTED', 'مقبول', Icons.check_circle_outline),
    _TrackingStep('PREPARING', 'قيد التحضير', Icons.inventory_2),
    _TrackingStep('READY', 'جاهز', Icons.checklist),
    _TrackingStep('OUT_FOR_DELIVERY', 'خرج للتوصيل', Icons.local_shipping),
    _TrackingStep('DELIVERED', 'تم التوصيل', Icons.home),
  ];

  static const _cancelledSteps = [
    _TrackingStep('PENDING', 'قيد الانتظار', Icons.receipt_long),
    _TrackingStep('CANCELLED', 'ملغي', Icons.cancel),
  ];

  static const _returnedSteps = [
    _TrackingStep('PENDING', 'قيد الانتظار', Icons.receipt_long),
    _TrackingStep('DELIVERED', 'تم التوصيل', Icons.home),
    _TrackingStep('RETURNED', 'مرتجع', Icons.assignment_return),
  ];

  int get _activeIndex {
    if (currentStatus == 'CANCELLED' || currentStatus == 'REJECTED') {
      return _cancelledSteps.indexWhere((s) => s.status == currentStatus);
    }
    if (currentStatus == 'RETURNED') {
      return _returnedSteps.indexWhere((s) => s.status == currentStatus);
    }
    final statusOrder = _allSteps.map((s) => s.status).toList();
    final idx = statusOrder.indexOf(currentStatus);
    if (idx == -1 && currentStatus == 'PROCESSING') return 1;
    if (idx == -1) return 0;
    return idx;
  }

  List<_TrackingStep> get _steps {
    if (currentStatus == 'CANCELLED' || currentStatus == 'REJECTED') return _cancelledSteps;
    if (currentStatus == 'RETURNED') return _returnedSteps;
    return _allSteps;
  }

  @override
  Widget build(BuildContext context) {
    final steps = _steps;
    final activeIndex = _activeIndex;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: AppTheme.getStatusColor(currentStatus).withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Icon(Icons.route, size: 20, color: AppTheme.getStatusColor(currentStatus)),
                ),
                const SizedBox(width: 12),
                const Text('حالة الطلب', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                const Spacer(),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppTheme.getStatusColor(currentStatus).withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    _getStatusLabel(currentStatus),
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.getStatusColor(currentStatus),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            ...List.generate(steps.length, (i) {
              final isActive = i == activeIndex;
              final isCompleted = i < activeIndex;
              final isCancelled = currentStatus == 'CANCELLED' || currentStatus == 'REJECTED';

              return IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    SizedBox(
                      width: 32,
                      child: Column(
                        children: [
                          Container(
                            width: 24,
                            height: 24,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: isActive || isCompleted
                                  ? (isCancelled && i == activeIndex ? AppTheme.errorColor : AppTheme.primaryColor)
                                  : Colors.grey.shade200,
                            ),
                            child: Icon(
                              isCompleted ? Icons.check : steps[i].icon,
                              size: 14,
                              color: isActive || isCompleted ? Colors.white : Colors.grey.shade400,
                            ),
                          ),
                          if (i < steps.length - 1)
                            Expanded(
                              child: Container(
                                width: 2,
                                color: i < activeIndex
                                    ? AppTheme.primaryColor
                                    : Colors.grey.shade200,
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(bottom: i < steps.length - 1 ? 24 : 0),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              steps[i].label,
                              style: TextStyle(
                                fontSize: 14,
                                fontWeight: isActive ? FontWeight.bold : FontWeight.w500,
                                color: isActive
                                    ? (isCancelled ? AppTheme.errorColor : AppTheme.primaryColor)
                                    : isCompleted
                                        ? Colors.grey.shade700
                                        : Colors.grey.shade400,
                              ),
                            ),
                            if (isActive && !isCancelled) ...[
                              const SizedBox(height: 4),
                              Text(
                                'طلبك في هذه المرحلة حالياً',
                                style: TextStyle(fontSize: 11, color: AppTheme.primaryColor.withValues(alpha: 0.7)),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              );
            }),
          ],
        ),
      ),
    );
  }

  String _getStatusLabel(String status) {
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
}

class _TrackingStep {
  final String status;
  final String label;
  final IconData icon;
  const _TrackingStep(this.status, this.label, this.icon);
}
