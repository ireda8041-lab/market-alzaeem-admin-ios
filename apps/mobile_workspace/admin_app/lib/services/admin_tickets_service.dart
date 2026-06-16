import 'package:flutter/material.dart';
import 'package:core_package/core_package.dart';

class TicketMessage {
  final int id;
  final int? adminId;
  final String? adminName;
  final String message;
  final List<String> attachments;
  final DateTime createdAt;
  final bool isFromAdmin;

  TicketMessage({
    required this.id,
    this.adminId,
    this.adminName,
    required this.message,
    this.attachments = const [],
    required this.createdAt,
    this.isFromAdmin = false,
  });

  factory TicketMessage.fromJson(Map<String, dynamic> json) {
    return TicketMessage(
      id: json['id'] as int,
      adminId: json['adminId'] as int?,
      adminName: json['adminName'] as String?,
      message: json['message'] as String? ?? '',
      attachments: (json['attachments'] as List?)?.map((e) => e as String).toList() ?? [],
      createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ?? DateTime.now(),
      isFromAdmin: json['isFromAdmin'] as bool? ?? (json['adminId'] != null),
    );
  }
}

class SupportTicket {
  final int id;
  final int userId;
  final String userName;
  final String? userPhone;
  final String subject;
  final String status;
  final String priority;
  final List<TicketMessage> messages;
  final DateTime createdAt;
  final DateTime updatedAt;
  final int unreadCount;

  SupportTicket({
    required this.id,
    required this.userId,
    required this.userName,
    this.userPhone,
    required this.subject,
    this.status = 'open',
    this.priority = 'medium',
    this.messages = const [],
    required this.createdAt,
    required this.updatedAt,
    this.unreadCount = 0,
  });

  factory SupportTicket.fromJson(Map<String, dynamic> json) {
    return SupportTicket(
      id: json['id'] as int,
      userId: json['userId'] as int,
      userName: (json['userName'] as String?) ??
          (json['user'] is Map ? json['user']['name'] as String? : null) ??
          'مستخدم',
      userPhone: json['userPhone'] as String?,
      subject: json['subject'] as String? ?? '',
      status: json['status'] as String? ?? 'open',
      priority: json['priority'] as String? ?? 'medium',
      messages: (json['messages'] as List?)?.map((e) => TicketMessage.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ?? DateTime.now(),
      updatedAt: DateTime.tryParse(json['updatedAt'] as String? ?? '') ?? DateTime.now(),
      unreadCount: json['unreadCount'] as int? ?? 0,
    );
  }

  Color get priorityColor {
    switch (priority) {
      case 'urgent': return Colors.red;
      case 'high': return Colors.orange;
      case 'medium': return Colors.blue;
      case 'low': return Colors.green;
      default: return Colors.grey;
    }
  }

  String get statusLabel {
    switch (status) {
      case 'open': return 'مفتوحة';
      case 'in_progress': return 'قيد المعالجة';
      case 'resolved': return 'محلولة';
      case 'closed': return 'مغلقة';
      default: return status;
    }
  }

  String get priorityLabel {
    switch (priority) {
      case 'urgent': return 'عاجل';
      case 'high': return 'عالية';
      case 'medium': return 'متوسطة';
      case 'low': return 'منخفضة';
      default: return priority;
    }
  }
}

class AdminTicketsService {
  final ApiClient _client;

  AdminTicketsService(this._client);

  Future<({List<SupportTicket> tickets, int total, int totalPages})> getTickets({
    String? status,
    String? priority,
    String? search,
    int page = 1,
    int limit = 20,
  }) async {
    final params = <String, dynamic>{
      'page': page,
      'limit': limit,
      if (status != null) 'status': status,
      if (priority != null) 'priority': priority,
      if (search != null && search.isNotEmpty) 'search': search,
    };

    final response = await _client.get('/api/admin/tickets', queryParameters: params);
    if (response.data['success'] != true) {
      throw Exception('فشل تحميل التذاكر');
    }

    final data = response.data['data'];
    final tickets = (data['tickets'] as List?)?.map((e) => SupportTicket.fromJson(e as Map<String, dynamic>)).toList() ?? [];
    final pagination = data['pagination'];

    return (
      tickets: tickets,
      total: (pagination['total'] as int? ?? 0),
      totalPages: (pagination['totalPages'] as int? ?? 0),
    );
  }

  Future<SupportTicket> getTicketById(int id) async {
    final response = await _client.get('/api/admin/tickets/$id');
    if (response.data['success'] != true) {
      throw Exception('التذكرة غير موجودة');
    }
    return SupportTicket.fromJson(response.data['data']['ticket']);
  }

  Future<void> sendMessage(int ticketId, String message, {List<String>? attachments}) async {
    final response = await _client.post('/api/admin/tickets/$ticketId/messages', data: {
      'message': message,
      if (attachments != null && attachments.isNotEmpty) 'attachments': attachments,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل إرسال الرسالة');
    }
  }

  Future<void> updateStatus(int ticketId, String status) async {
    final response = await _client.patch('/api/admin/tickets/$ticketId/status', data: {'status': status});
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل تحديث الحالة');
    }
  }

  Future<void> updatePriority(int ticketId, String priority) async {
    final response = await _client.patch('/api/admin/tickets/$ticketId/priority', data: {'priority': priority});
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل تحديث الأولوية');
    }
  }

  Future<({int open, int inProgress, int resolved, int closed})> getTicketStats() async {
    final response = await _client.get('/api/admin/tickets/stats');
    if (response.data['success'] != true) {
      throw Exception('فشل تحميل إحصائيات التذاكر');
    }
    final data = response.data['data'];
    return (
      open: (data['open'] as num?)?.toInt() ?? 0,
      inProgress: (data['in_progress'] as num?)?.toInt() ?? 0,
      resolved: (data['resolved'] as num?)?.toInt() ?? 0,
      closed: (data['closed'] as num?)?.toInt() ?? 0,
    );
  }
}
