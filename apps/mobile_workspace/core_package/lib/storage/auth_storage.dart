import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class AuthStorage {
  static final _storage = FlutterSecureStorage();
  static const _accessTokenKey = 'access_token';
  static const _refreshTokenKey = 'refresh_token';
  static const _userKey = 'user_data';
  static const _lastLoginKey = 'last_login_time';
  static const int sessionTimeoutHours = 24;

  static Future<void> setAccessToken(String token) async {
    try {
      await _storage.write(key: _accessTokenKey, value: token);
    } catch (_) {}
  }

  static Future<String?> getAccessToken() async {
    try {
      return await _storage.read(key: _accessTokenKey);
    } catch (_) {
      return null;
    }
  }

  static Future<void> setRefreshToken(String token) async {
    try {
      await _storage.write(key: _refreshTokenKey, value: token);
    } catch (_) {}
  }

  static Future<String?> getRefreshToken() async {
    try {
      return await _storage.read(key: _refreshTokenKey);
    } catch (_) {
      return null;
    }
  }

  static Future<void> saveTokens({
    required String accessToken,
    required String refreshToken,
  }) async {
    try {
      await Future.wait([
        _storage.write(key: _accessTokenKey, value: accessToken),
        _storage.write(key: _refreshTokenKey, value: refreshToken),
      ]);
    } catch (_) {}
  }

  static Future<void> clearTokens() async {
    try {
      await Future.wait([
        _storage.delete(key: _accessTokenKey),
        _storage.delete(key: _refreshTokenKey),
        _storage.delete(key: _userKey),
        _storage.delete(key: _lastLoginKey),
      ]);
    } catch (_) {}
  }

  static Future<void> saveLastLoginTime() async {
    try {
      final now = DateTime.now().toIso8601String();
      await _storage.write(key: _lastLoginKey, value: now);
    } catch (_) {}
  }

  static Future<DateTime?> getLastLoginTime() async {
    try {
      final value = await _storage.read(key: _lastLoginKey);
      if (value != null) {
        return DateTime.parse(value);
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  static Future<bool> isSessionExpired() async {
    final lastLogin = await getLastLoginTime();
    if (lastLogin == null) return true;
    final now = DateTime.now();
    final difference = now.difference(lastLogin);
    return difference.inHours >= sessionTimeoutHours;
  }

  static Future<void> saveUser(String userJson) async {
    try {
      await _storage.write(key: _userKey, value: userJson);
    } catch (_) {}
  }

  static Future<String?> getUser() async {
    try {
      return await _storage.read(key: _userKey);
    } catch (_) {
      return null;
    }
  }

  static Future<bool> isLoggedIn() async {
    final token = await getAccessToken();
    if (token == null || token.isEmpty) return false;
    final isExpired = await isSessionExpired();
    if (isExpired) {
      await clearTokens();
      return false;
    }
    return true;
  }

  static Future<String?> getToken() async {
    return await getAccessToken();
  }

  static Future<void> setSetting(String key, String value) async {
    try {
      await _storage.write(key: 'setting_$key', value: value);
    } catch (_) {}
  }

  static Future<String?> getSetting(String key) async {
    try {
      return await _storage.read(key: 'setting_$key');
    } catch (_) {
      return null;
    }
  }
}
