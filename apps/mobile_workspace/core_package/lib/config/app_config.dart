/// Override at build time:
/// flutter run --dart-define=API_BASE_URL=https://your-production-url.com
/// Or for local dev: --dart-define=API_BASE_URL=http://YOUR_LOCAL_IP:3000
class AppConfig {
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:3000',
  );
}
