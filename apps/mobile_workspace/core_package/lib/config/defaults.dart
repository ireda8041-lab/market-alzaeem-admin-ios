/// Override at build time:
/// flutter run --dart-define=DELIVERY_FEE=20 --dart-define=WHATSAPP_NUMBER=201234567890
class AppDefaults {
  AppDefaults._();

  static double get deliveryFee {
    const val = String.fromEnvironment('DELIVERY_FEE', defaultValue: '15');
    return double.tryParse(val) ?? 15;
  }

  static const String whatsappNumber = String.fromEnvironment(
    'WHATSAPP_NUMBER',
    defaultValue: '201000000000',
  );

  static String get whatsappUrl => 'https://wa.me/$whatsappNumber';
}
