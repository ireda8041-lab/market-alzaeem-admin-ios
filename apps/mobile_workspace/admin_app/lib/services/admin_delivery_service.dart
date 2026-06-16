import 'package:core_package/core_package.dart';

class DeliveryAgent {
  final int id;
  final String name;
  final String phone;
  final String? email;
  final String? password;
  final int branchId;
  final String? branchName;
  final String? address;
  final String? zone;
  final String status;
  final double balance;
  final int todayDeliveries;
  final int totalDeliveries;
  final double? latitude;
  final double? longitude;
  final DateTime? lastLocationUpdate;
  final DateTime createdAt;

  DeliveryAgent({
    required this.id,
    required this.name,
    required this.phone,
    this.email,
    this.password,
    required this.branchId,
    this.branchName,
    this.address,
    this.zone,
    this.status = 'active',
    this.balance = 0.0,
    this.todayDeliveries = 0,
    this.totalDeliveries = 0,
    this.latitude,
    this.longitude,
    this.lastLocationUpdate,
    required this.createdAt,
  });

  factory DeliveryAgent.fromJson(Map<String, dynamic> json) {
    return DeliveryAgent(
      id: json['id'] as int,
      name: json['name'] as String,
      phone: json['phone'] as String,
      email: json['email'] as String?,
      password: json['password'] as String?,
      branchId: json['branchId'] as int,
      branchName: json['branch'] is Map ? json['branch']['name'] as String? : null,
      address: json['address'] as String?,
      zone: json['zone'] as String?,
      status: json['status'] as String? ?? 'active',
      balance: (json['balance'] as num?)?.toDouble() ?? 0.0,
      todayDeliveries: json['todayDeliveries'] as int? ?? 0,
      totalDeliveries: json['totalDeliveries'] as int? ?? 0,
      latitude: (json['latitude'] as num?)?.toDouble(),
      longitude: (json['longitude'] as num?)?.toDouble(),
      lastLocationUpdate: json['lastLocationUpdate'] != null ? DateTime.tryParse(json['lastLocationUpdate'] as String) : null,
      createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() => {
    'name': name,
    'phone': phone,
    if (email != null) 'email': email,
    if (password != null) 'password': password,
    'branchId': branchId,
    if (address != null) 'address': address,
    if (zone != null) 'zone': zone,
    'status': status,
  };

  bool get isActive => status == 'active';
  bool get isOnDelivery => status == 'on_delivery';
}

class DeliveryAgentStats {
  final int totalAgents;
  final int activeAgents;
  final int onDeliveryNow;
  final int deliveredToday;

  DeliveryAgentStats({
    required this.totalAgents,
    required this.activeAgents,
    required this.onDeliveryNow,
    required this.deliveredToday,
  });

  factory DeliveryAgentStats.fromJson(Map<String, dynamic> json) {
    return DeliveryAgentStats(
      totalAgents: (json['totalAgents'] as num?)?.toInt() ?? 0,
      activeAgents: (json['activeAgents'] as num?)?.toInt() ?? 0,
      onDeliveryNow: (json['onDeliveryNow'] as num?)?.toInt() ?? 0,
      deliveredToday: (json['deliveredToday'] as num?)?.toInt() ?? 0,
    );
  }
}

class DeliveryAssignment {
  final int id;
  final int orderId;
  final String orderNumber;
  final int agentId;
  final String agentName;
  final String status;
  final DateTime assignedAt;
  final DateTime? acceptedAt;
  final DateTime? pickedAt;
  final DateTime? deliveredAt;

  DeliveryAssignment({
    required this.id,
    required this.orderId,
    required this.orderNumber,
    required this.agentId,
    required this.agentName,
    required this.status,
    required this.assignedAt,
    this.acceptedAt,
    this.pickedAt,
    this.deliveredAt,
  });

  factory DeliveryAssignment.fromJson(Map<String, dynamic> json) {
    return DeliveryAssignment(
      id: json['id'] as int,
      orderId: json['orderId'] as int,
      orderNumber: json['order'] is Map ? json['order']['orderNumber'] as String? ?? '' : '',
      agentId: json['agentId'] as int,
      agentName: json['agent'] is Map ? json['agent']['name'] as String? ?? '' : '',
      status: json['status'] as String,
      assignedAt: DateTime.tryParse(json['assignedAt'] as String? ?? '') ?? DateTime.now(),
      acceptedAt: json['acceptedAt'] != null ? DateTime.tryParse(json['acceptedAt'] as String) : null,
      pickedAt: json['pickedAt'] != null ? DateTime.tryParse(json['pickedAt'] as String) : null,
      deliveredAt: json['deliveredAt'] != null ? DateTime.tryParse(json['deliveredAt'] as String) : null,
    );
  }
}

class AdminDeliveryService {
  final ApiClient _client;

  AdminDeliveryService(this._client);

  Future<DeliveryAgentStats> getStats() async {
    final response = await _client.get('/api/admin/delivery-agents/stats');
    if (response.data['success'] != true) {
      throw Exception('Failed to load delivery stats');
    }
    return DeliveryAgentStats.fromJson(response.data['data']);
  }

  Future<({List<DeliveryAgent> agents, int total, int totalPages})> getAgents({
    int page = 1,
    int limit = 20,
    String? status,
    int? branchId,
    String? search,
  }) async {
    final params = <String, dynamic>{
      'page': page,
      'limit': limit,
      if (status != null) 'status': status,
      if (branchId != null) 'branchId': branchId,
      if (search != null) 'search': search,
    };

    final response = await _client.get('/api/admin/delivery-agents', queryParameters: params);
    if (response.data['success'] != true) {
      throw Exception('Failed to load delivery agents');
    }

    final data = response.data['data'];
    final agents = (data['agents'] as List?)?.map((e) => DeliveryAgent.fromJson(e as Map<String, dynamic>)).toList() ?? [];
    final pagination = data['pagination'];

    return (
      agents: agents,
      total: (pagination['total'] as int? ?? 0),
      totalPages: (pagination['totalPages'] as int? ?? 0),
    );
  }

  Future<DeliveryAgent> getAgent(int id) async {
    final response = await _client.get('/api/admin/delivery-agents/$id');
    if (response.data['success'] != true) {
      throw Exception('Agent not found');
    }
    return DeliveryAgent.fromJson(response.data['data']['agent']);
  }

  Future<DeliveryAgent> createAgent(Map<String, dynamic> data) async {
    final response = await _client.post('/api/admin/delivery-agents', data: data);
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to create agent');
    }
    return DeliveryAgent.fromJson(response.data['data']['agent']);
  }

  Future<DeliveryAgent> updateAgent(int id, Map<String, dynamic> data) async {
    final response = await _client.patch('/api/admin/delivery-agents/$id', data: data);
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to update agent');
    }
    return DeliveryAgent.fromJson(response.data['data']['agent']);
  }

  Future<void> toggleAgentStatus(int id) async {
    final response = await _client.patch('/api/admin/delivery-agents/$id/toggle');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to toggle status');
    }
  }

  Future<void> settleBalance(int id, {required double amount, String? notes}) async {
    final response = await _client.post('/api/admin/delivery-agents/$id/settle', data: {
      'amount': amount,
      if (notes != null) 'notes': notes,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to settle balance');
    }
  }

  Future<void> deleteAgent(int id) async {
    final response = await _client.delete('/api/admin/delivery-agents/$id');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to delete agent');
    }
  }

  Future<({List<DeliveryAssignment> assignments, int total})> getAssignments({
    int page = 1,
    int limit = 20,
    String? status,
    int? agentId,
  }) async {
    final params = <String, dynamic>{
      'page': page,
      'limit': limit,
      if (status != null) 'status': status,
      if (agentId != null) 'agentId': agentId,
    };

    final response = await _client.get('/api/admin/delivery-agents/assignments', queryParameters: params);
    if (response.data['success'] != true) {
      throw Exception('Failed to load assignments');
    }

    final data = response.data['data'];
    final assignments = (data['assignments'] as List?)?.map((e) => DeliveryAssignment.fromJson(e as Map<String, dynamic>)).toList() ?? [];
    final pagination = data['pagination'];

    return (
      assignments: assignments,
      total: (pagination['total'] as int? ?? 0),
    );
  }

  Future<void> assignOrder(int orderId, int agentId) async {
    final response = await _client.post('/api/admin/orders/$orderId/assign-delivery', data: {
      'deliveryAgentId': agentId,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to assign order');
    }
  }

  Future<void> autoAssignOrder(int orderId) async {
    final response = await _client.post('/api/admin/orders/auto-assign', data: {
      'orderId': orderId,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to auto-assign');
    }
  }
}