import '../network/api_client.dart';

class B2BApplication {
  final int? id;
  final String status;
  final String? companyName;
  final String? taxNumber;
  final String? commercialRegister;
  final String? businessType;
  final DateTime? submittedAt;
  final DateTime? reviewedAt;
  final String? reviewNote;
  final UserInfo? user;

  B2BApplication({
    this.id,
    required this.status,
    this.companyName,
    this.taxNumber,
    this.commercialRegister,
    this.businessType,
    this.submittedAt,
    this.reviewedAt,
    this.reviewNote,
    this.user,
  });

  factory B2BApplication.fromJson(Map<String, dynamic> json) {
    return B2BApplication(
      id: json['id'] as int?,
      status: json['status'] as String,
      companyName: json['companyName'] as String?,
      taxNumber: json['taxNumber'] as String?,
      commercialRegister: json['commercialRegister'] as String?,
      businessType: json['businessType'] as String?,
      submittedAt: json['submittedAt'] != null
          ? DateTime.tryParse(json['submittedAt'] as String)
          : null,
      reviewedAt: json['reviewedAt'] != null
          ? DateTime.tryParse(json['reviewedAt'] as String)
          : null,
      reviewNote: json['reviewNote'] as String?,
      user: json['user'] != null
          ? UserInfo.fromJson(json['user'] as Map<String, dynamic>)
          : null,
    );
  }
}

class UserInfo {
  final int id;
  final String name;
  final String phone;
  final String? email;

  UserInfo({
    required this.id,
    required this.name,
    required this.phone,
    this.email,
  });

  factory UserInfo.fromJson(Map<String, dynamic> json) {
    return UserInfo(
      id: json['id'] as int,
      name: json['name'] as String? ?? '',
      phone: json['phone'] as String? ?? '',
      email: json['email'] as String?,
    );
  }
}

class B2BDashboard {
  final double creditLimit;
  final double creditUsed;
  final double creditRemaining;
  final String? b2bStatus;
  final List<B2BInvoice> invoices;
  final List<B2BOrder> pendingOrders;
  final List<B2BProduct> wholesaleProducts;
  final int? pendingApplicationId;

  B2BDashboard({
    required this.creditLimit,
    required this.creditUsed,
    required this.creditRemaining,
    this.b2bStatus,
    this.invoices = const [],
    this.pendingOrders = const [],
    this.wholesaleProducts = const [],
    this.pendingApplicationId,
  });

  factory B2BDashboard.fromJson(Map<String, dynamic> json) {
    return B2BDashboard(
      creditLimit: (json['creditLimit'] as num?)?.toDouble() ?? 0.0,
      creditUsed: (json['creditUsed'] as num?)?.toDouble() ?? 0.0,
      creditRemaining: (json['creditRemaining'] as num?)?.toDouble() ?? 0.0,
      b2bStatus: json['b2bStatus'] as String?,
      invoices: (json['invoices'] as List<dynamic>?)
              ?.map((e) => B2BInvoice.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      pendingOrders: (json['pendingOrders'] as List<dynamic>?)
              ?.map((e) => B2BOrder.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      wholesaleProducts: (json['wholesaleProducts'] as List<dynamic>?)
              ?.map((e) => B2BProduct.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      pendingApplicationId: json['pendingApplicationId'] as int?,
    );
  }
}

class B2BInvoice {
  final int id;
  final String invoiceNumber;
  final double amount;
  final double paidAmount;
  final double remainingAmount;
  final DateTime dueDate;
  final String status;
  final DateTime? createdAt;

  B2BInvoice({
    required this.id,
    required this.invoiceNumber,
    required this.amount,
    required this.paidAmount,
    required this.remainingAmount,
    required this.dueDate,
    required this.status,
    this.createdAt,
  });

  factory B2BInvoice.fromJson(Map<String, dynamic> json) {
    return B2BInvoice(
      id: json['id'] as int,
      invoiceNumber: json['invoiceNumber'] as String? ?? '',
      amount: (json['amount'] as num?)?.toDouble() ?? 0.0,
      paidAmount: (json['paidAmount'] as num?)?.toDouble() ?? 0.0,
      remainingAmount: (json['remainingAmount'] as num?)?.toDouble() ?? 0.0,
      dueDate: DateTime.parse(json['dueDate'] as String),
      status: json['status'] as String? ?? 'PENDING',
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'] as String)
          : null,
    );
  }
}

class B2BOrder {
  final int id;
  final String orderNumber;
  final double total;
  final String status;
  final int itemCount;
  final DateTime createdAt;

  B2BOrder({
    required this.id,
    required this.orderNumber,
    required this.total,
    required this.status,
    required this.itemCount,
    required this.createdAt,
  });

  factory B2BOrder.fromJson(Map<String, dynamic> json) {
    return B2BOrder(
      id: json['id'] as int,
      orderNumber: json['orderNumber'] as String? ?? '',
      total: (json['total'] as num?)?.toDouble() ?? 0.0,
      status: json['status'] as String? ?? 'PENDING',
      itemCount: json['itemCount'] as int? ?? 0,
      createdAt: DateTime.parse(json['createdAt'] as String),
    );
  }
}

class B2BProduct {
  final int id;
  final String name;
  final String? image;
  final double wholesalePrice;
  final double retailPrice;
  final String? unit;
  final int stock;

  B2BProduct({
    required this.id,
    required this.name,
    this.image,
    required this.wholesalePrice,
    required this.retailPrice,
    this.unit,
    required this.stock,
  });

  factory B2BProduct.fromJson(Map<String, dynamic> json) {
    return B2BProduct(
      id: json['id'] as int,
      name: json['name'] as String? ?? '',
      image: json['image'] as String?,
      wholesalePrice: (json['wholesalePrice'] as num?)?.toDouble() ?? 0.0,
      retailPrice: (json['retailPrice'] as num?)?.toDouble() ?? 0.0,
      unit: json['unit'] as String?,
      stock: json['stock'] as int? ?? 0,
    );
  }
}

class B2BService {
  final ApiClient _client;

  B2BService(this._client);

  Future<B2BApplication?> getStatus() async {
    final response = await _client.get('/api/b2b');
    if (response.data['success'] != true) {
      return null;
    }
    final data = response.data['data'];
    if (data['application'] == null) return null;
    return B2BApplication.fromJson(data['application']);
  }

  Future<void> apply({
    required String companyName,
    String? taxNumber,
    String? commercialRegister,
    String? businessType,
  }) async {
    final response = await _client.post('/api/b2b', data: {
      'companyName': companyName,
      if (taxNumber != null) 'taxNumber': taxNumber,
      if (commercialRegister != null) 'commercialRegister': commercialRegister,
      if (businessType != null) 'businessType': businessType,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Application failed');
    }
  }

  Future<Map<String, dynamic>?> requestQuotation({required String items, String? notes}) async {
    final response = await _client.post('/api/b2b/quotation', data: {
      'items': items,
      if (notes != null && notes.isNotEmpty) 'notes': notes,
    });
    if (response.data['success'] == true) {
      return response.data['data'] as Map<String, dynamic>?;
    }
    throw Exception(response.data['message'] ?? 'فشل طلب عرض السعر');
  }

  Future<B2BDashboard> getDashboard() async {
    final response = await _client.get('/api/b2b/dashboard');
    if (response.data['success'] == true) {
      return B2BDashboard.fromJson(response.data['data'] as Map<String, dynamic>);
    }
    throw Exception(response.data['message'] ?? 'فشل تحميل لوحة B2B');
  }

  Future<void> submitBulkOrder({
    required List<Map<String, dynamic>> items,
    String? notes,
  }) async {
    final response = await _client.post('/api/b2b/order', data: {
      'items': items,
      if (notes != null && notes.isNotEmpty) 'notes': notes,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل تقديم الطلب');
    }
  }

  Future<List<B2BApplication>> getAllApplications({String? status}) async {
    final query = <String, dynamic>{};
    if (status != null) query['status'] = status;
    final response = await _client.get('/api/admin/b2b', queryParameters: query);
    if (response.data['success'] == true) {
      final list = response.data['data'] as List<dynamic>;
      return list.map((e) => B2BApplication.fromJson(e as Map<String, dynamic>)).toList();
    }
    throw Exception(response.data['message'] ?? 'فشل تحميل الطلبات');
  }

  Future<void> reviewApplication({
    required int applicationId,
    required String status,
    String? reviewNote,
    double? creditLimit,
  }) async {
    final response = await _client.patch('/api/admin/b2b/$applicationId', data: {
      'status': status,
      if (reviewNote != null) 'reviewNote': reviewNote,
      if (creditLimit != null) 'creditLimit': creditLimit,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل تحديث الطلب');
    }
  }

  Future<List<B2BInvoice>> getCustomerInvoices({int? customerId}) async {
    final query = <String, dynamic>{};
    if (customerId != null) query['customerId'] = customerId;
    final response = await _client.get('/api/admin/b2b/invoices', queryParameters: query);
    if (response.data['success'] == true) {
      final list = response.data['data'] as List<dynamic>;
      return list.map((e) => B2BInvoice.fromJson(e as Map<String, dynamic>)).toList();
    }
    throw Exception(response.data['message'] ?? 'فشل تحميل الفواتير');
  }

  Future<void> setCreditLimit({
    required int customerId,
    required double creditLimit,
  }) async {
    final response = await _client.patch('/api/admin/b2b/$customerId/credit', data: {
      'creditLimit': creditLimit,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'فشل تحديث الحد الائتماني');
    }
  }
}
