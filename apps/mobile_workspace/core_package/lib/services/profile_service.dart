import '../models/user.dart';
import '../network/api_client.dart';

class ProfileService {
  final ApiClient _client;

  ProfileService(this._client);

  Future<User> getProfile() async {
    final response = await _client.get('/api/profile');
    if (response.data['success'] != true) {
      throw Exception('Failed to load profile');
    }
    final profileData = response.data['data']['profile'];
    if (profileData == null) throw Exception('Profile not found');
    return User.fromJson(profileData as Map<String, dynamic>);
  }

  Future<User> updateProfile({
    String? name,
    String? email,
  }) async {
    final data = <String, dynamic>{};
    if (name != null) data['name'] = name;
    if (email != null) data['email'] = email;

    final response = await _client.patch('/api/profile', data: data);
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to update profile');
    }
    final profileData = response.data['data']['profile'];
    if (profileData == null) throw Exception('Failed to update profile');
    return User.fromJson(profileData as Map<String, dynamic>);
  }

  Future<void> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    final response = await _client.post('/api/auth/change-password', data: {
      'currentPassword': currentPassword,
      'newPassword': newPassword,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to change password');
    }
  }
}
