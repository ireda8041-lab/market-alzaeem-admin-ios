import 'cart.dart';
import 'package:intl/intl.dart';

class Order {
  final int id;
  final String orderNumber;
  final double totalAmount;
  final double subtotal;
  final double discountAmount;
  final double deliveryFee;
  final String status;
  final String paymentStatus;
  final String paymentMethod;
  final String addressToShip;
  final String? customerNote;
  final int userId;
  final String? userName;
  final String? userPhone;
  final int? branchId;
  final String? branchName;
  final List<CartItem> items;
  final DateTime createdAt;
  final DateTime updatedAt;
  final bool isInvoiceRequested;

  const Order({
    required this.id,
    required this.orderNumber,
    required this.totalAmount,
    required this.subtotal,
    this.discountAmount = 0,
    this.deliveryFee = 0,
    required this.status,
    required this.paymentStatus,
    required this.paymentMethod,
    required this.addressToShip,
    this.customerNote,
    required this.userId,
    this.userName,
    this.userPhone,
    this.branchId,
    this.branchName,
    this.items = const [],
    required this.createdAt,
    required this.updatedAt,
    this.isInvoiceRequested = false,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: json['id'] as int,
      orderNumber: json['orderNumber'] as String,
      totalAmount: (json['totalAmount'] as num).toDouble(),
      subtotal: (json['subtotal'] as num).toDouble(),
      discountAmount: (json['discountAmount'] as num?)?.toDouble() ?? 0,
      deliveryFee: (json['deliveryFee'] as num?)?.toDouble() ?? 0,
      status: json['status'] as String,
      paymentStatus: json['paymentStatus'] as String,
      paymentMethod: json['paymentMethod'] as String,
      addressToShip: json['addressToShip'] as String,
      customerNote: json['customerNote'] as String?,
      userId: json['userId'] as int,
      userName: json['user'] is Map ? json['user']['name'] as String? : null,
      userPhone: json['user'] is Map ? json['user']['phone'] as String? : null,
      branchId: json['branchId'] as int?,
      branchName: json['branch'] is Map ? json['branch']['name'] as String? : null,
      items: (json['items'] as List?)?.map((e) => CartItem.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ?? DateTime(2000),
      updatedAt: DateTime.tryParse(json['updatedAt'] as String? ?? '') ?? DateTime(2000),
      isInvoiceRequested: json['isInvoiceRequested'] as bool? ?? false,
    );
  }

  String get formattedTotal => NumberFormat('#,##0.00', 'en_US').format(totalAmount) + ' ج.م';
  String get statusLabel {
    const labels = {
      'PENDING': 'قيد الانتظار',
      'PROCESSING': 'قيد المعالجة',
      'ACCEPTED': 'مقبول',
      'PREPARING': 'قيد التحضير',
      'READY': 'جاهز',
      'OUT_FOR_DELIVERY': 'خرج للتوصيل',
      'DELIVERED': 'تم التوصيل',
      'CANCELLED': 'ملغي',
      'REJECTED': 'مرفوض',
      'RETURNED': 'مرتجع',
    };
    return labels[status] ?? status;
  }

  static String paymentArabic(String method) {
    const labels = {
      'CASH_ON_DELIVERY': 'دفع عند الاستلام',
      'CARD': 'بطاقة',
      'WALLET': 'محفظة',
      'BANK_TRANSFER': 'تحويل بنكي',
      'CREDIT': 'آجل',
    };
    return labels[method] ?? method;
  }
}
