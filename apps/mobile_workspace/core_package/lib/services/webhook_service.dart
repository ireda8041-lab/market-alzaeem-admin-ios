import '../network/api_client.dart';

class PaymentWebhookEvent {
  final String type;
  final String orderNumber;
  final double amount;
  final String status;
  final String? provider;
  final Map<String, dynamic>? rawData;

  PaymentWebhookEvent({
    required this.type,
    required this.orderNumber,
    required this.amount,
    required this.status,
    this.provider,
    this.rawData,
  });

  factory PaymentWebhookEvent.fromJson(Map<String, dynamic> json) {
    return PaymentWebhookEvent(
      type: json['type'] as String? ?? 'payment',
      orderNumber: json['orderNumber'] as String? ?? '',
      amount: (json['amount'] as num?)?.toDouble() ?? 0.0,
      status: json['status'] as String? ?? 'UNKNOWN',
      provider: json['provider'] as String?,
      rawData: json['rawData'] as Map<String, dynamic>?,
    );
  }
}

class PaymentWebhookHandler {
  final ApiClient _client;

  PaymentWebhookHandler(this._client);

  Future<bool> handleTapCallback({
    required String tapId,
    required String orderNumber,
    required String status,
  }) async {
    final response = await _client.post('/api/payments/tap/callback', data: {
      'tapId': tapId,
      'orderNumber': orderNumber,
      'status': status,
    });
    return response.data['success'] == true;
  }

  Future<bool> handleMoyasarCallback({
    required String moyasarId,
    required String orderNumber,
    required String status,
  }) async {
    final response = await _client.post('/api/payments/moyasar/callback', data: {
      'moyasarId': moyasarId,
      'orderNumber': orderNumber,
      'status': status,
    });
    return response.data['success'] == true;
  }

  Future<PaymentWebhookEvent?> verifyPayment({
    required String orderNumber,
    required String paymentMethod,
  }) async {
    final response = await _client.get('/api/payments/verify', queryParameters: {
      'orderNumber': orderNumber,
      'method': paymentMethod,
    });
    if (response.data['success'] == true) {
      return PaymentWebhookEvent.fromJson(response.data['data']);
    }
    return null;
  }

  Future<List<PaymentWebhookEvent>> getPendingVerifications() async {
    final response = await _client.get('/api/payments/pending');
    if (response.data['success'] != true) return [];
    final data = response.data['data'] as List?;
    return data?.map((e) => PaymentWebhookEvent.fromJson(e as Map<String, dynamic>)).toList() ?? [];
  }
}

class WebhookService {
  final ApiClient _client;

  WebhookService(this._client);

  Future<bool> processTapPayment({
    required double amount,
    required String orderNumber,
    required String currency,
  }) async {
    final response = await _client.post('/api/payments/tap/init', data: {
      'amount': amount,
      'orderNumber': orderNumber,
      'currency': currency,
      'customer': {},
      'redirect': {},
    });
    return response.data['success'] == true;
  }

  Future<Map<String, dynamic>?> processMoyasarPayment({
    required double amount,
    required String orderNumber,
    required String description,
    Map<String, dynamic>? source,
  }) async {
    final response = await _client.post('/api/payments/moyasar/init', data: {
      'amount': amount,
      'orderNumber': orderNumber,
      'description': description,
      'source': source ?? {'type': 'creditcard'},
    });
    if (response.data['success'] == true) {
      return response.data['data'] as Map<String, dynamic>?;
    }
    return null;
  }
}