import 'package:core_package/core_package.dart';

class AdminStaff {
  final int id;
  final String name;
  final String email;
  final String phone;
  final String role;
  final bool isActive;
  final DateTime? lastLogin;
  final DateTime createdAt;

  AdminStaff({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.role,
    required this.isActive,
    this.lastLogin,
    required this.createdAt,
  });

  factory AdminStaff.fromJson(Map<String, dynamic> json) {
    return AdminStaff(
      id: json['id'] as int,
      name: json['name'] as String? ?? '',
      email: json['email'] as String? ?? '',
      phone: json['phone'] as String? ?? '',
      role: json['role'] as String? ?? 'viewer',
      isActive: json['isActive'] as bool? ?? true,
      lastLogin: json['lastLogin'] != null
          ? DateTime.tryParse(json['lastLogin'] as String)
          : null,
      createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ??
          DateTime.now(),
    );
  }

  String get roleLabel {
    switch (role) {
      case 'admin':
        return 'مدير';
      case 'manager':
        return 'مشرف';
      case 'editor':
        return 'محرر';
      case 'viewer':
        return 'مشاهد';
      default:
        return role;
    }
  }
}

class AdminStaffService {
  final ApiClient _client;

  AdminStaffService(this._client);

  Future<List<AdminStaff>> getStaff() async {
    final response = await _client.get('/api/admin/staff');
    if (response.data['success'] != true) {
      throw Exception('فشل تحميل فريق العمل');
    }
    final list = response.data['data'] as List? ?? [];
    return list
        .map((e) => AdminStaff.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> createStaff({
    required String name,
    required String email,
    required String phone,
    required String role,
  }) async {
    final response = await _client.post('/api/admin/staff', data: {
      'name': name,
      'email': email,
      'phone': phone,
      'role': role,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل إضافة عضو');
    }
  }

  Future<void> updateStaff(
    int id, {
    String? name,
    String? role,
    bool? isActive,
  }) async {
    final data = <String, dynamic>{};
    if (name != null) data['name'] = name;
    if (role != null) data['role'] = role;
    if (isActive != null) data['isActive'] = isActive;
    final response = await _client.patch('/api/admin/staff/$id', data: data);
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل تحديث بيانات العضو');
    }
  }

  Future<void> deleteStaff(int id) async {
    final response = await _client.delete('/api/admin/staff/$id');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل حذف العضو');
    }
  }

  Future<void> resetPassword(int id) async {
    final response =
        await _client.post('/api/admin/staff/$id/reset-password');
    if (response.data['success'] != true) {
      throw Exception(
          response.data['message'] ?? 'فشل إعادة تعيين كلمة المرور');
    }
  }
}
