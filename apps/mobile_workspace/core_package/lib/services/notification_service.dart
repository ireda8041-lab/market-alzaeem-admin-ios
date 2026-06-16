import '../network/api_client.dart';

class AppNotification {
  final int id;
  final String title;
  final String body;
  final bool isRead;
  final DateTime createdAt;
  final String? type;

  AppNotification({
    required this.id,
    required this.title,
    required this.body,
    this.isRead = false,
    required this.createdAt,
    this.type,
  });

  factory AppNotification.fromJson(Map<String, dynamic> json) {
    return AppNotification(
      id: json['id'] as int,
      title: json['title'] as String,
      body: json['body'] as String,
      isRead: json['isRead'] as bool? ?? false,
      createdAt: DateTime.tryParse(json['createdAt'] as String) ?? DateTime.now(),
      type: json['type'] as String?,
    );
  }
}

class NotificationService {
  final ApiClient _client;

  NotificationService(this._client);

  Future<({List<AppNotification> notifications, int totalPages, int unreadCount})>
      getNotifications({int page = 1, bool unreadOnly = false}) async {
    final params = <String, dynamic>{'page': page, 'limit': 20};
    if (unreadOnly) params['unread'] = 'true';

    final response = await _client.get('/api/notifications/my', queryParameters: params);
    if (response.data['success'] != true) {
      throw Exception('Failed to load notifications');
    }

    final data = response.data['data'] as Map<String, dynamic>?;
    final list = (data?['notifications'] as List?)
        ?.map((e) => AppNotification.fromJson(e as Map<String, dynamic>))
        .toList() ?? [];

    final pagination = data?['pagination'];
    return (
      notifications: list,
      totalPages: (pagination is Map) ? (pagination['totalPages'] as int? ?? 0) : 0,
      unreadCount: data?['unreadCount'] as int? ?? 0,
    );
  }

  Future<void> markRead({int? notificationId}) async {
    if (notificationId != null) {
      await _client.patch('/api/notifications/my', data: {'notificationId': notificationId});
    } else {
      await _client.patch('/api/notifications/my', data: {'markAllRead': true});
    }
  }

  Future<void> deleteNotification(int id) async {
    await _client.patch('/api/notifications/my', data: {'notificationId': id, 'delete': true});
  }
}
