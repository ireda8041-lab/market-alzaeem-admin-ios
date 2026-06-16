import 'package:core_package/core_package.dart';

enum AdminNotificationTemplate {
  newOrder('NEW_ORDER', 'طلب جديد', 'تم استلام طلب جديد #{{orderNumber}} بقيمة {{amount}} ج.م'),
  orderStatusChanged('ORDER_STATUS_CHANGED', 'تحديث حالة الطلب', 'تم تحديث حالة الطلب #{{orderNumber}} إلى {{status}}'),
  lowStock('LOW_STOCK', 'مخزون منخفض', 'المنتج {{productName}} وصل للحد الأدنى ({{currentStock}} unidades)'),
  newUser('NEW_USER', 'مستخدم جديد', 'انضم مستخدم جديد: {{userName}} ({{userPhone}})'),
  paymentReceived('PAYMENT_RECEIVED', 'استلام دفعة', 'تم استلام دفعة بقيمة {{amount}} ج.م للطلب #{{orderNumber}}'),
  deliveryAssigned('DELIVERY_ASSIGNED', 'تعيين مندوب', 'تم تعيين المندوب {{agentName}} للطلب #{{orderNumber}}'),
  promotional('PROMOTIONAL', 'عرض ترويجي', '{{title}}'),
  systemAlert('SYSTEM_ALERT', 'تنبيه نظام', '{{message}}'),
  b2bApplication('B2B_APPLICATION', 'طلب حساب تجاري', 'طلب حساب تجاري جديد من {{companyName}}'),
  invoiceOverdue('INVOICE_OVERDUE', 'فاتورة متأخرة', 'الفاتورة #{{invoiceNumber}} مستحقة منذ {{daysOverdue}} أيام');

  final String type;
  final String defaultTitle;
  final String defaultBody;

  const AdminNotificationTemplate(this.type, this.defaultTitle, this.defaultBody);
}

class AdminNotificationPayload {
  final String templateType;
  final Map<String, String> variables;
  final List<int>? targetUserIds;
  final bool sendToAll;
  final DateTime? scheduledAt;
  final String? titleOverride;
  final String? bodyOverride;
  final Map<String, dynamic>? data;

  AdminNotificationPayload({
    required this.templateType,
    required this.variables,
    this.targetUserIds,
    this.sendToAll = false,
    this.scheduledAt,
    this.titleOverride,
    this.bodyOverride,
    this.data,
  });

  Map<String, dynamic> toJson() {
    return {
      'templateType': templateType,
      'variables': variables,
      'targetUserIds': targetUserIds,
      'sendToAll': sendToAll,
      'scheduledAt': scheduledAt?.toIso8601String(),
      'titleOverride': titleOverride,
      'bodyOverride': bodyOverride,
      'data': data,
    };
  }
}

class AdminNotificationResult {
  final int sentCount;
  final int failedCount;
  final List<String> errors;
  final String? batchId;

  AdminNotificationResult({
    required this.sentCount,
    required this.failedCount,
    required this.errors,
    this.batchId,
  });

  factory AdminNotificationResult.fromJson(Map<String, dynamic> json) {
    return AdminNotificationResult(
      sentCount: json['sentCount'] as int? ?? 0,
      failedCount: json['failedCount'] as int? ?? 0,
      errors: (json['errors'] as List?)?.cast<String>() ?? [],
      batchId: json['batchId'] as String?,
    );
  }

  bool get isSuccess => failedCount == 0 && sentCount > 0;
}

class AdminNotificationService {
  final ApiClient _client;

  AdminNotificationService(this._client);

  Future<AdminNotificationResult> sendNotification(AdminNotificationPayload payload) async {
    final response = await _client.post('/api/admin/notifications/send', data: payload.toJson());
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل إرسال الإشعار');
    }
    return AdminNotificationResult.fromJson(response.data['data']);
  }

  Future<AdminNotificationResult> broadcastNotification({
    required String title,
    required String body,
    String? templateType,
    Map<String, dynamic>? data,
    DateTime? scheduledAt,
  }) async {
    final payload = AdminNotificationPayload(
      templateType: templateType ?? 'CUSTOM',
      variables: {},
      sendToAll: true,
      titleOverride: title,
      bodyOverride: body,
      data: data,
      scheduledAt: scheduledAt,
    );
    return sendNotification(payload);
  }

  Future<AdminNotificationResult> sendToUsers({
    required List<int> userIds,
    required String title,
    required String body,
    String? templateType,
    Map<String, dynamic>? data,
    DateTime? scheduledAt,
  }) async {
    final payload = AdminNotificationPayload(
      templateType: templateType ?? 'CUSTOM',
      variables: {},
      targetUserIds: userIds,
      titleOverride: title,
      bodyOverride: body,
      data: data,
      scheduledAt: scheduledAt,
    );
    return sendNotification(payload);
  }

  Future<AdminNotificationResult> sendFromTemplate({
    required AdminNotificationTemplate template,
    required Map<String, String> variables,
    List<int>? targetUserIds,
    bool sendToAll = false,
    DateTime? scheduledAt,
    Map<String, dynamic>? data,
  }) async {
    String title = template.defaultTitle;
    String body = template.defaultBody;

    for (final entry in variables.entries) {
      title = title.replaceAll('{{${entry.key}}}', entry.value);
      body = body.replaceAll('{{${entry.key}}}', entry.value);
    }

    final payload = AdminNotificationPayload(
      templateType: template.type,
      variables: variables,
      targetUserIds: targetUserIds,
      sendToAll: sendToAll,
      scheduledAt: scheduledAt,
      titleOverride: title,
      bodyOverride: body,
      data: data,
    );
    return sendNotification(payload);
  }

  Future<List<Map<String, dynamic>>> getSentNotifications({
    int page = 1,
    int limit = 20,
    String? templateType,
    DateTime? fromDate,
    DateTime? toDate,
  }) async {
    final params = <String, dynamic>{'page': page, 'limit': limit};
    if (templateType != null) params['templateType'] = templateType;
    if (fromDate != null) params['fromDate'] = fromDate.toIso8601String();
    if (toDate != null) params['toDate'] = toDate.toIso8601String();

    final response = await _client.get('/api/admin/notifications/sent', queryParameters: params);
    if (response.data['success'] != true) {
      return [];
    }
    final data = response.data['data'];
    final notifications = data['notifications'] as List? ?? [];
    return notifications.cast<Map<String, dynamic>>();
  }

  Future<AdminNotificationResult> cancelScheduled(String batchId) async {
    final response = await _client.delete('/api/admin/notifications/scheduled/$batchId');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل إلغاء الإشعار المجدول');
    }
    return AdminNotificationResult.fromJson(response.data['data']);
  }

  Future<Map<String, dynamic>> getNotificationStats() async {
    final response = await _client.get('/api/admin/notifications/stats');
    if (response.data['success'] != true) {
      return {};
    }
    return response.data['data'] as Map<String, dynamic>? ?? {};
  }

  Future<List<Map<String, dynamic>>> getScheduledNotifications() async {
    final response = await _client.get('/api/admin/notifications/scheduled');
    if (response.data['success'] != true) {
      return [];
    }
    final data = response.data['data'];
    final notifications = data['notifications'] as List? ?? [];
    return notifications.cast<Map<String, dynamic>>();
  }
}