import 'package:core_package/core_package.dart';

class DeliveryZone {
  final int id;
  final String name;
  final String? description;
  final double deliveryFee;
  final double? freeDeliveryThreshold;
  final int estimatedMinutes;
  final bool isActive;
  final List<String> areas;
  final DateTime? createdAt;

  DeliveryZone({
    required this.id,
    required this.name,
    this.description,
    required this.deliveryFee,
    this.freeDeliveryThreshold,
    this.estimatedMinutes = 30,
    this.isActive = true,
    this.areas = const [],
    this.createdAt,
  });

  factory DeliveryZone.fromJson(Map<String, dynamic> json) {
    return DeliveryZone(
      id: json['id'] as int,
      name: json['name'] as String,
      description: json['description'] as String?,
      deliveryFee: (json['deliveryFee'] as num?)?.toDouble() ?? 0.0,
      freeDeliveryThreshold: (json['freeDeliveryThreshold'] as num?)?.toDouble(),
      estimatedMinutes: json['estimatedMinutes'] as int? ?? 30,
      isActive: json['isActive'] as bool? ?? true,
      areas: (json['areas'] as List?)?.map((e) => e as String).toList() ?? [],
      createdAt: json['createdAt'] != null ? DateTime.tryParse(json['createdAt'] as String) : null,
    );
  }

  Map<String, dynamic> toJson() => {
    'name': name,
    if (description != null) 'description': description,
    'deliveryFee': deliveryFee,
    if (freeDeliveryThreshold != null) 'freeDeliveryThreshold': freeDeliveryThreshold,
    'estimatedMinutes': estimatedMinutes,
    'isActive': isActive,
    'areas': areas,
  };
}

class AdminDeliveryZonesService {
  final ApiClient _client;

  AdminDeliveryZonesService(this._client);

  Future<List<DeliveryZone>> getZones() async {
    final response = await _client.get('/api/admin/delivery-zones');
    if (response.data['success'] != true) {
      throw Exception('فشل تحميل مناطق التوصيل');
    }
    final data = response.data['data'];
    final zones = (data['zones'] as List?)?.map((e) => DeliveryZone.fromJson(e as Map<String, dynamic>)).toList() ?? [];
    return zones;
  }

  Future<void> createZone(DeliveryZone zone) async {
    final response = await _client.post('/api/admin/delivery-zones', data: zone.toJson());
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل إضافة منطقة التوصيل');
    }
  }

  Future<void> updateZone(int id, DeliveryZone zone) async {
    final response = await _client.patch('/api/admin/delivery-zones/$id', data: zone.toJson());
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل تحديث منطقة التوصيل');
    }
  }

  Future<void> deleteZone(int id) async {
    final response = await _client.delete('/api/admin/delivery-zones/$id');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل حذف منطقة التوصيل');
    }
  }

  Future<void> toggleZone(int id, bool isActive) async {
    final response = await _client.patch('/api/admin/delivery-zones/$id/toggle', data: {'isActive': isActive});
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل تغيير حالة منطقة التوصيل');
    }
  }
}
