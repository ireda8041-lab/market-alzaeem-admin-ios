import 'package:flutter_test/flutter_test.dart';
import 'package:core_package/core_package.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Order', () {
    final orderJson = {
      'id': 1,
      'orderNumber': 'ORD-001',
      'totalAmount': 250.50,
      'subtotal': 200.00,
      'discountAmount': 10.00,
      'deliveryFee': 15.00,
      'status': 'PENDING',
      'paymentStatus': 'UNPAID',
      'paymentMethod': 'CASH_ON_DELIVERY',
      'addressToShip': '123 Main St, Cairo',
      'customerNote': 'Leave at door',
      'userId': 42,
      'user': {'name': 'Ahmed', 'phone': '01000000000'},
      'branchId': 1,
      'branch': {'name': 'Main Branch'},
      'items': [
        {
          'id': 1,
          'product': {
            'id': 10,
            'name': 'Product 1',
            'slug': 'product-1',
            'price': 100.0,
            'stock': 50,
            'categoryId': 1,
          },
          'quantity': 2,
        },
      ],
      'createdAt': '2025-06-01T10:00:00Z',
      'updatedAt': '2025-06-01T12:00:00Z',
      'isInvoiceRequested': true,
    };

    test('fromJson parses all fields correctly', () {
      final order = Order.fromJson(orderJson);
      expect(order.id, 1);
      expect(order.orderNumber, 'ORD-001');
      expect(order.totalAmount, 250.50);
      expect(order.subtotal, 200.00);
      expect(order.discountAmount, 10.00);
      expect(order.deliveryFee, 15.00);
      expect(order.status, 'PENDING');
      expect(order.paymentStatus, 'UNPAID');
      expect(order.paymentMethod, 'CASH_ON_DELIVERY');
      expect(order.addressToShip, '123 Main St, Cairo');
      expect(order.customerNote, 'Leave at door');
      expect(order.userId, 42);
      expect(order.userName, 'Ahmed');
      expect(order.userPhone, '01000000000');
      expect(order.branchId, 1);
      expect(order.branchName, 'Main Branch');
      expect(order.items.length, 1);
      expect(order.items[0].product.name, 'Product 1');
      expect(order.items[0].quantity, 2);
      expect(order.isInvoiceRequested, isTrue);
    });

    test('fromJson handles null items and nested objects', () {
      final json = {
        'id': 2,
        'orderNumber': 'ORD-002',
        'totalAmount': 100.0,
        'subtotal': 90.0,
        'status': 'DELIVERED',
        'paymentStatus': 'PAID',
        'paymentMethod': 'WALLET',
        'addressToShip': 'Cairo',
        'userId': 1,
        'createdAt': '2025-06-01T10:00:00Z',
        'updatedAt': '2025-06-01T12:00:00Z',
      };
      final order = Order.fromJson(json);
      expect(order.id, 2);
      expect(order.discountAmount, 0);
      expect(order.deliveryFee, 0);
      expect(order.items, isEmpty);
      expect(order.userName, isNull);
      expect(order.branchName, isNull);
      expect(order.customerNote, isNull);
      expect(order.isInvoiceRequested, isFalse);
    });

    test('statusLabel returns correct Arabic labels', () {
      final base = {
        'id': 1,
        'orderNumber': 'ORD',
        'totalAmount': 0.0,
        'subtotal': 0.0,
        'paymentStatus': 'UNPAID',
        'paymentMethod': 'COD',
        'addressToShip': '',
        'userId': 1,
        'createdAt': '2025-01-01T00:00:00Z',
        'updatedAt': '2025-01-01T00:00:00Z',
      };

      final cases = {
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

      for (final entry in cases.entries) {
        final json = Map<String, dynamic>.from(base)..['status'] = entry.key;
        final order = Order.fromJson(json);
        expect(order.statusLabel, entry.value,
            reason: 'Status "${entry.key}" should map to "${entry.value}"');
      }
    });

    test('statusLabel returns raw status for unknown values', () {
      final json = {
        'id': 1,
        'orderNumber': 'ORD',
        'totalAmount': 0.0,
        'subtotal': 0.0,
        'status': 'UNKNOWN_STATUS',
        'paymentStatus': 'UNPAID',
        'paymentMethod': 'COD',
        'addressToShip': '',
        'userId': 1,
        'createdAt': '2025-01-01T00:00:00Z',
        'updatedAt': '2025-01-01T00:00:00Z',
      };
      final order = Order.fromJson(json);
      expect(order.statusLabel, 'UNKNOWN_STATUS');
    });

    test('paymentArabic returns correct labels', () {
      expect(Order.paymentArabic('CASH_ON_DELIVERY'), 'دفع عند الاستلام');
      expect(Order.paymentArabic('CARD'), 'بطاقة');
      expect(Order.paymentArabic('WALLET'), 'محفظة');
      expect(Order.paymentArabic('BANK_TRANSFER'), 'تحويل بنكي');
      expect(Order.paymentArabic('CREDIT'), 'آجل');
      expect(Order.paymentArabic('UNKNOWN'), 'UNKNOWN');
    });

    test('formattedTotal includes currency symbol', () {
      final order = Order.fromJson(orderJson);
      expect(order.formattedTotal, contains('ج.م'));
      expect(order.formattedTotal, contains('250.50'));
    });

    test('fromJson parses dates correctly', () {
      final order = Order.fromJson(orderJson);
      expect(order.createdAt.year, 2025);
      expect(order.createdAt.month, 6);
      expect(order.createdAt.day, 1);
    });

    test('fromJson handles missing createdAt gracefully', () {
      final json = {
        'id': 1,
        'orderNumber': 'ORD',
        'totalAmount': 0.0,
        'subtotal': 0.0,
        'status': 'PENDING',
        'paymentStatus': 'UNPAID',
        'paymentMethod': 'COD',
        'addressToShip': '',
        'userId': 1,
        'createdAt': null,
        'updatedAt': null,
      };
      final order = Order.fromJson(json);
      expect(order.createdAt.year, 2000);
      expect(order.updatedAt.year, 2000);
    });
  });
}
