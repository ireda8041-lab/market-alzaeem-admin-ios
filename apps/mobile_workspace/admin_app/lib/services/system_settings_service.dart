import 'package:core_package/core_package.dart';

class SystemSettings {
  double deliveryFee;
  double freeDeliveryThreshold;
  double taxRate;
  int minOrderAmount;
  String currency;
  bool enableB2B;
  bool enableWallet;
  bool enableCashOnDelivery;
  bool enableCardPayment;
  String? supportPhone;
  String? supportEmail;
  String? whatsappNumber;
  double maxB2BCreditLimit;
  int maxFailedLoginAttempts;
  String? storeName;
  String? storeAddress;

  SystemSettings({
    this.deliveryFee = 0.0,
    this.freeDeliveryThreshold = 0.0,
    this.taxRate = 0.0,
    this.minOrderAmount = 0,
    this.currency = 'ج.م',
    this.enableB2B = false,
    this.enableWallet = false,
    this.enableCashOnDelivery = true,
    this.enableCardPayment = true,
    this.supportPhone,
    this.supportEmail,
    this.whatsappNumber,
    this.maxB2BCreditLimit = 0.0,
    this.maxFailedLoginAttempts = 5,
    this.storeName,
    this.storeAddress,
  });

  factory SystemSettings.fromJson(Map<String, dynamic> json) {
    return SystemSettings(
      deliveryFee: (json['deliveryFee'] as num?)?.toDouble() ?? 0.0,
      freeDeliveryThreshold:
          (json['freeDeliveryThreshold'] as num?)?.toDouble() ?? 0.0,
      taxRate: (json['taxRate'] as num?)?.toDouble() ?? 0.0,
      minOrderAmount: (json['minOrderAmount'] as num?)?.toInt() ?? 0,
      currency: json['currency'] as String? ?? 'ج.م',
      enableB2B: json['enableB2B'] as bool? ?? false,
      enableWallet: json['enableWallet'] as bool? ?? false,
      enableCashOnDelivery:
          json['enableCashOnDelivery'] as bool? ?? true,
      enableCardPayment: json['enableCardPayment'] as bool? ?? true,
      supportPhone: json['supportPhone'] as String?,
      supportEmail: json['supportEmail'] as String?,
      whatsappNumber: json['whatsappNumber'] as String?,
      maxB2BCreditLimit:
          (json['maxB2BCreditLimit'] as num?)?.toDouble() ?? 0.0,
      maxFailedLoginAttempts:
          (json['maxFailedLoginAttempts'] as num?)?.toInt() ?? 5,
      storeName: json['storeName'] as String?,
      storeAddress: json['storeAddress'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'deliveryFee': deliveryFee,
      'freeDeliveryThreshold': freeDeliveryThreshold,
      'taxRate': taxRate,
      'minOrderAmount': minOrderAmount,
      'currency': currency,
      'enableB2B': enableB2B,
      'enableWallet': enableWallet,
      'enableCashOnDelivery': enableCashOnDelivery,
      'enableCardPayment': enableCardPayment,
      'supportPhone': supportPhone,
      'supportEmail': supportEmail,
      'whatsappNumber': whatsappNumber,
      'maxB2BCreditLimit': maxB2BCreditLimit,
      'maxFailedLoginAttempts': maxFailedLoginAttempts,
      'storeName': storeName,
      'storeAddress': storeAddress,
    };
  }
}

class SystemSettingsService {
  final ApiClient _client;

  SystemSettingsService(this._client);

  Future<SystemSettings> getSettings() async {
    final response = await _client.get('/api/admin/settings');
    if (response.data['success'] != true) {
      throw Exception('فشل تحميل الإعدادات');
    }
    return SystemSettings.fromJson(
        response.data['data'] as Map<String, dynamic>);
  }

  Future<void> updateSettings(SystemSettings settings) async {
    final response =
        await _client.post('/api/admin/settings', data: settings.toJson());
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل حفظ الإعدادات');
    }
  }
}
