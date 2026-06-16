import 'dart:convert';
import '../models/user.dart';
import '../network/api_client.dart';
import '../storage/auth_storage.dart';

class AuthService {
  final ApiClient _client;

  AuthService(this._client);

  Future<({User user, String accessToken})> login(String phone, String password) async {
    final response = await _client.post('/api/auth/login', data: {
      'phone': phone,
      'password': password,
    });

    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Login failed');
    }

    final data = response.data['data'];
    final userData = data['user'];
    if (userData == null) throw Exception('User data missing');
    final user = User.fromJson(userData as Map<String, dynamic>);
    final accessToken = (data['accessToken'] as String?) ?? '';
    final refreshToken = (data['refreshToken'] as String?) ?? '';

    if (accessToken.isNotEmpty) {
      await AuthStorage.saveTokens(accessToken: accessToken, refreshToken: refreshToken);
      await AuthStorage.saveUser(jsonEncode(userData));
    }

    return (user: user, accessToken: accessToken);
  }

  Future<({User user, String accessToken})> register({
    required String name,
    required String phone,
    required String password,
    String? email,
    String customerType = 'B2C',
  }) async {
    final response = await _client.post('/api/auth/register', data: {
      'name': name,
      'phone': phone,
      'password': password,
      'email': email,
      'customerType': customerType,
    });

    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Registration failed');
    }

    final data = response.data['data'];
    final userData = data['user'];
    if (userData == null) throw Exception('User data missing');
    final user = User.fromJson(userData as Map<String, dynamic>);
    final accessToken = (data['accessToken'] as String?) ?? '';
    final refreshToken = (data['refreshToken'] as String?) ?? '';

    if (accessToken.isNotEmpty) {
      await AuthStorage.saveTokens(accessToken: accessToken, refreshToken: refreshToken);
      await AuthStorage.saveUser(jsonEncode(userData));
    }

    return (user: user, accessToken: accessToken);
  }

  Future<User?> getStoredUser() async {
    final raw = await AuthStorage.getUser();
    if (raw == null) return null;
    return User.fromJson(jsonDecode(raw) as Map<String, dynamic>);
  }

  Future<User> getProfile() async {
    final response = await _client.get('/api/auth/me');
    if (response.data['success'] != true) {
      throw Exception('Failed to get profile');
    }
    final userData = response.data['data']['user'];
    if (userData == null) throw Exception('User data missing');
    return User.fromJson(userData as Map<String, dynamic>);
  }

  Future<void> logout() async {
    try {
      await _client.post('/api/auth/logout');
    } catch (_) {}
    await AuthStorage.clearTokens();
  }

  Future<void> saveFcmToken(String token, {String? deviceId, String? platform, String? appType}) async {
    await _client.post('/api/auth/fcm-token', data: {
      'token': token,
      'deviceId': deviceId,
      'platform': platform,
      'appType': appType,
    });
  }

  Future<void> forgotPassword(String phone) async {
    final response = await _client.post('/api/auth/forgot-password', data: {
      'phone': phone,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل إرسال رمز التحقق');
    }
  }

  Future<void> sendOtp(String phone) async {
    await forgotPassword(phone);
  }

  Future<void> verifyOtp(String phone, String code) async {
    final response = await _client.post('/api/auth/verify-otp', data: {
      'phone': phone,
      'code': code,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'رمز التحقق غير صحيح');
    }
  }

  Future<void> resetPassword({
    required String phone,
    required String code,
    required String newPassword,
  }) async {
    final response = await _client.post('/api/auth/reset-password', data: {
      'phone': phone,
      'code': code,
      'newPassword': newPassword,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل إعادة تعيين كلمة المرور');
    }
  }
}
