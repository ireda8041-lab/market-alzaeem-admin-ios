import 'package:flutter/material.dart';
import 'package:core_package/core_package.dart';

class PaymentMethod {
  final int id;
  final String type;
  final String? last4;
  final String? cardBrand;
  final String? cardHolderName;
  final String? expiryDate;
  final bool isDefault;
  final DateTime createdAt;

  PaymentMethod({
    required this.id,
    required this.type,
    this.last4,
    this.cardBrand,
    this.cardHolderName,
    this.expiryDate,
    this.isDefault = false,
    DateTime? createdAt,
  }) : createdAt = createdAt ?? DateTime.now();

  factory PaymentMethod.fromJson(Map<String, dynamic> json) {
    return PaymentMethod(
      id: json['id'] as int,
      type: json['type'] as String? ?? 'card',
      last4: json['last4'] as String?,
      cardBrand: json['cardBrand'] as String?,
      cardHolderName: json['cardHolderName'] as String?,
      expiryDate: json['expiryDate'] as String?,
      isDefault: json['isDefault'] as bool? ?? false,
      createdAt: json['createdAt'] != null ? DateTime.parse(json['createdAt'] as String) : DateTime.now(),
    );
  }

  bool get isExpired {
    if (expiryDate == null || expiryDate!.length != 5) return false;
    try {
      final parts = expiryDate!.split('/');
      if (parts.length != 2) return false;
      final month = int.parse(parts[0]);
      final year = int.parse(parts[1]) + 2000;
      final now = DateTime.now();
      return year < now.year || (year == now.year && month < now.month);
    } catch (_) {
      return false;
    }
  }

  IconData get icon {
    switch (cardBrand?.toLowerCase()) {
      case 'visa':
        return Icons.credit_card;
      case 'mastercard':
        return Icons.credit_card;
      case 'amex':
        return Icons.credit_card;
      case 'mada':
        return Icons.credit_card;
      case 'meeza':
        return Icons.credit_card;
      default:
        return Icons.credit_card;
    }
  }
}

class PaymentMethodService {
  final ApiClient _client;

  PaymentMethodService(this._client);

  Future<List<PaymentMethod>> getMethods() async {
    final response = await _client.get('/api/payment-methods');
    if (response.data['success'] == true) {
      final list = response.data['data'] as List<dynamic>;
      return list.map((e) => PaymentMethod.fromJson(e as Map<String, dynamic>)).toList();
    }
    throw Exception(response.data['message'] ?? 'فشل تحميل طرق الدفع');
  }

  Future<void> addCard({
    required String cardNumber,
    required String holderName,
    required String expiryDate,
    required String cvv,
  }) async {
    final response = await _client.post('/api/payment-methods', data: {
      'cardNumber': cardNumber.replaceAll(' ', ''),
      'cardHolderName': holderName,
      'expiryDate': expiryDate,
      'cvv': cvv,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل إضافة البطاقة');
    }
  }

  Future<void> deleteMethod(int id) async {
    final response = await _client.delete('/api/payment-methods/$id');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل حذف طريقة الدفع');
    }
  }

  Future<void> setDefault(int id) async {
    final response = await _client.patch('/api/payment-methods/$id/default');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل تعيين الطريقة الافتراضية');
    }
  }
}
