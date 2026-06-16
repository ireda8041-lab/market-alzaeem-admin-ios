import 'package:flutter_test/flutter_test.dart';
import 'package:core_package/core_package.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('User', () {
    test('fromJson parses all fields correctly', () {
      final json = {
        'id': 1,
        'name': 'Ahmed',
        'phone': '01000000000',
        'email': 'ahmed@example.com',
        'role': 'ADMIN',
        'customerType': 'B2C',
        'isApprovedB2B': false,
        'branchId': 3,
      };

      final user = User.fromJson(json);
      expect(user.id, 1);
      expect(user.name, 'Ahmed');
      expect(user.phone, '01000000000');
      expect(user.email, 'ahmed@example.com');
      expect(user.role, 'ADMIN');
      expect(user.customerType, 'B2C');
      expect(user.isApprovedB2B, isFalse);
      expect(user.branchId, 3);
    });

    test('fromJson handles null optional fields', () {
      final json = {
        'id': 2,
        'name': 'Test',
        'phone': '01111111111',
        'role': 'CUSTOMER',
        'customerType': 'B2C',
      };

      final user = User.fromJson(json);
      expect(user.id, 2);
      expect(user.email, isNull);
      expect(user.isApprovedB2B, isFalse);
      expect(user.branchId, isNull);
    });

    group('isAdmin', () {
      test('returns true for SUPER_ADMIN role', () {
        final user = User(id: 1, name: 'A', phone: '0', role: 'SUPER_ADMIN', customerType: 'B2C');
        expect(user.isAdmin, isTrue);
      });

      test('returns true for ADMIN role', () {
        final user = User(id: 1, name: 'A', phone: '0', role: 'ADMIN', customerType: 'B2C');
        expect(user.isAdmin, isTrue);
      });

      test('returns true for MANAGER role', () {
        final user = User(id: 1, name: 'A', phone: '0', role: 'MANAGER', customerType: 'B2C');
        expect(user.isAdmin, isTrue);
      });

      test('returns true for BRANCH_MANAGER role', () {
        final user = User(id: 1, name: 'A', phone: '0', role: 'BRANCH_MANAGER', customerType: 'B2C');
        expect(user.isAdmin, isTrue);
      });

      test('returns true for ACCOUNTANT role', () {
        final user = User(id: 1, name: 'A', phone: '0', role: 'ACCOUNTANT', customerType: 'B2C');
        expect(user.isAdmin, isTrue);
      });

      test('returns false for CUSTOMER role', () {
        final user = User(id: 1, name: 'A', phone: '0', role: 'CUSTOMER', customerType: 'B2C');
        expect(user.isAdmin, isFalse);
      });

      test('returns false for empty role', () {
        final user = User(id: 1, name: 'A', phone: '0', role: '', customerType: 'B2C');
        expect(user.isAdmin, isFalse);
      });
    });

    group('isB2B', () {
      test('returns true when customerType is B2B and approved', () {
        final user = User(id: 1, name: 'A', phone: '0', role: 'CUSTOMER', customerType: 'B2B', isApprovedB2B: true);
        expect(user.isB2B, isTrue);
      });

      test('returns false when B2B but not approved', () {
        final user = User(id: 1, name: 'A', phone: '0', role: 'CUSTOMER', customerType: 'B2B', isApprovedB2B: false);
        expect(user.isB2B, isFalse);
      });

      test('returns false when customerType is B2C', () {
        final user = User(id: 1, name: 'A', phone: '0', role: 'CUSTOMER', customerType: 'B2C');
        expect(user.isB2B, isFalse);
      });
    });

    group('copyWith', () {
      final user = User(id: 1, name: 'Ahmed', phone: '01000000000', email: 'a@x.com', role: 'CUSTOMER', customerType: 'B2C');

      test('creates copy with all fields unchanged when no args', () {
        final copy = user.copyWith();
        expect(copy.id, user.id);
        expect(copy.name, user.name);
        expect(copy.phone, user.phone);
        expect(copy.email, user.email);
        expect(copy.role, user.role);
        expect(copy.customerType, user.customerType);
      });

      test('updates only the provided fields', () {
        final copy = user.copyWith(name: 'Ali', role: 'ADMIN');
        expect(copy.name, 'Ali');
        expect(copy.role, 'ADMIN');
        expect(copy.id, 1);
        expect(copy.phone, '01000000000');
      });

      test('can update all fields', () {
        final copy = user.copyWith(
          id: 2,
          name: 'New',
          phone: '01111111111',
          email: 'new@x.com',
          role: 'MANAGER',
          customerType: 'B2B',
          isApprovedB2B: true,
          branchId: 5,
        );
        expect(copy.id, 2);
        expect(copy.name, 'New');
        expect(copy.phone, '01111111111');
        expect(copy.email, 'new@x.com');
        expect(copy.role, 'MANAGER');
        expect(copy.customerType, 'B2B');
        expect(copy.isApprovedB2B, isTrue);
        expect(copy.branchId, 5);
      });
    });

    group('toJson', () {
      test('produces correct map', () {
        final user = User(
          id: 1,
          name: 'Ahmed',
          phone: '01000000000',
          email: 'a@x.com',
          role: 'CUSTOMER',
          customerType: 'B2C',
          isApprovedB2B: false,
          branchId: null,
        );

        final json = user.toJson();
        expect(json['id'], 1);
        expect(json['name'], 'Ahmed');
        expect(json['phone'], '01000000000');
        expect(json['email'], 'a@x.com');
        expect(json['role'], 'CUSTOMER');
        expect(json['customerType'], 'B2C');
        expect(json['isApprovedB2B'], isFalse);
        expect(json['branchId'], isNull);
      });

      test('includes null branchId in map', () {
        final user = User(id: 1, name: 'A', phone: '0', role: 'CUSTOMER', customerType: 'B2C');
        final json = user.toJson();
        expect(json.containsKey('branchId'), isTrue);
        expect(json['branchId'], isNull);
      });
    });
  });
}
