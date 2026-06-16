import 'package:core_package/core_package.dart';

class CustomerBranch {
  final int id;
  final String name;
  final String address;
  final double? latitude;
  final double? longitude;
  final String? phone;
  final String? workingHours;
  final bool isOpen;
  final double? distance;
  final String? imageUrl;

  CustomerBranch({
    required this.id,
    required this.name,
    required this.address,
    this.latitude,
    this.longitude,
    this.phone,
    this.workingHours,
    this.isOpen = false,
    this.distance,
    this.imageUrl,
  });

  factory CustomerBranch.fromJson(Map<String, dynamic> json) {
    return CustomerBranch(
      id: json['id'] as int,
      name: json['name'] as String? ?? '',
      address: json['address'] as String? ?? '',
      latitude: (json['latitude'] as num?)?.toDouble(),
      longitude: (json['longitude'] as num?)?.toDouble(),
      phone: json['phone'] as String?,
      workingHours: json['workingHours'] as String?,
      isOpen: json['isOpen'] as bool? ?? false,
      distance: (json['distance'] as num?)?.toDouble(),
      imageUrl: json['imageUrl'] as String?,
    );
  }

  String get statusText => isOpen ? 'مفتوح الآن' : 'مغلق';
}

class BranchService {
  final ApiClient _client;

  BranchService(this._client);

  Future<List<CustomerBranch>> getBranches() async {
    final response = await _client.get('/api/branches');
    if (response.data['success'] != true) {
      throw Exception('فشل تحميل الفروع');
    }
    final data = response.data['data'];
    if (data is List) {
      return data.map((e) => CustomerBranch.fromJson(e as Map<String, dynamic>)).toList();
    } else if (data is Map<String, dynamic> && data['branches'] is List) {
      return (data['branches'] as List)
          .map((e) => CustomerBranch.fromJson(e as Map<String, dynamic>))
          .toList();
    }
    throw Exception('تنسيق بيانات غير متوقع');
  }

  Future<CustomerBranch?> getNearestBranch({double? lat, double? lng}) async {
    try {
      final params = <String, dynamic>{};
      if (lat != null) params['lat'] = lat;
      if (lng != null) params['lng'] = lng;
      final response = await _client.get(
        '/api/branches/nearest',
        queryParameters: params,
      );
      if (response.data['success'] != true) return null;
      final data = response.data['data'];
      if (data is Map<String, dynamic>) {
        final branchData = data['branch'] as Map<String, dynamic>? ?? data;
        return CustomerBranch.fromJson(branchData);
      }
      return null;
    } catch (_) {
      return null;
    }
  }
}
