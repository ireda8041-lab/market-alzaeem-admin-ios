import 'package:flutter_test/flutter_test.dart';
import 'package:core_package/core_package.dart';
import 'package:core_package/config/app_config.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('normalizeUrl', () {
    test('returns absolute URL unchanged', () {
      expect(normalizeUrl('http://example.com/image.jpg'), 'http://example.com/image.jpg');
      expect(normalizeUrl('https://cdn.example.com/img.png'), 'https://cdn.example.com/img.png');
    });

    test('prepends base URL for relative path', () {
      final result = normalizeUrl('/uploads/image.jpg');
      expect(result, '${AppConfig.apiBaseUrl}/uploads/image.jpg');
    });
  });

  group('ProductVariant', () {
    final variantJson = {
      'id': 1,
      'name': 'Size',
      'value': 'Large',
      'price': 150.0,
      'stock': 10,
      'imageUrl': '/uploads/variant.jpg',
    };

    test('fromJson parses all fields correctly', () {
      final variant = ProductVariant.fromJson(variantJson);
      expect(variant.id, 1);
      expect(variant.name, 'Size');
      expect(variant.value, 'Large');
      expect(variant.price, 150.0);
      expect(variant.stock, 10);
      expect(variant.imageUrl, '${AppConfig.apiBaseUrl}/uploads/variant.jpg');
    });

    test('fromJson handles null imageUrl', () {
      final json = Map<String, dynamic>.from(variantJson)..remove('imageUrl');
      final variant = ProductVariant.fromJson(json);
      expect(variant.imageUrl, isNull);
    });

    test('fromJson defaults stock to 0 when null', () {
      final json = Map<String, dynamic>.from(variantJson)..remove('stock');
      final variant = ProductVariant.fromJson(json);
      expect(variant.stock, 0);
    });

    test('inStock returns true when stock > 0', () {
      final variant = ProductVariant.fromJson(variantJson);
      expect(variant.inStock, isTrue);
    });

    test('inStock returns false when stock is 0', () {
      final json = Map<String, dynamic>.from(variantJson)..['stock'] = 0;
      final variant = ProductVariant.fromJson(json);
      expect(variant.inStock, isFalse);
    });
  });

  group('Product', () {
    final now = DateTime.now();
    final futureDate = now.add(const Duration(days: 7));

    final productJson = {
      'id': 1,
      'name': 'Test Product',
      'slug': 'test-product',
      'sku': 'TP-001',
      'barcode': '123456789',
      'price': 100.0,
      'wholesalePrice': 80.0,
      'discountedPrice': 90.0,
      'specialPrice': 85.0,
      'specialPriceEnd': futureDate.toIso8601String(),
      'seasonalTag': 'summer',
      'orderCount': 42,
      'discountPercent': 10,
      'imageUrl': '/uploads/product.jpg',
      'shortDescription': 'Short desc',
      'description': 'Full description',
      'stock': 50,
      'unit': 'piece',
      'weight': 1.5,
      'isActive': true,
      'isFeatured': true,
      'categoryId': 2,
      'category': {'name': 'Beverages'},
      'images': [
        {'url': '/uploads/img1.jpg'},
        {'url': '/uploads/img2.jpg'},
      ],
      'variants': [
        {'id': 1, 'name': 'Size', 'value': 'Large', 'price': 150.0, 'stock': 10},
      ],
      'averageRating': 4.5,
      'reviewCount': 12,
    };

    test('fromJson parses all fields correctly', () {
      final product = Product.fromJson(productJson);
      expect(product.id, 1);
      expect(product.name, 'Test Product');
      expect(product.slug, 'test-product');
      expect(product.sku, 'TP-001');
      expect(product.barcode, '123456789');
      expect(product.price, 100.0);
      expect(product.wholesalePrice, 80.0);
      expect(product.discountedPrice, 90.0);
      expect(product.specialPrice, 85.0);
      expect(product.seasonalTag, 'summer');
      expect(product.orderCount, 42);
      expect(product.discountPercent, 10);
      expect(product.imageUrl, '${AppConfig.apiBaseUrl}/uploads/product.jpg');
      expect(product.shortDescription, 'Short desc');
      expect(product.description, 'Full description');
      expect(product.stock, 50);
      expect(product.unit, 'piece');
      expect(product.weight, 1.5);
      expect(product.isActive, isTrue);
      expect(product.isFeatured, isTrue);
      expect(product.categoryId, 2);
      expect(product.categoryName, 'Beverages');
      expect(product.images.length, 2);
      expect(product.variants.length, 1);
      expect(product.averageRating, 4.5);
      expect(product.reviewCount, 12);
    });

    test('fromJson handles null wholesalePrice', () {
      final json = Map<String, dynamic>.from(productJson)..remove('wholesalePrice');
      final product = Product.fromJson(json);
      expect(product.wholesalePrice, isNull);
    });

    test('fromJson handles minimal data with defaults', () {
      final json = {
        'id': 1,
        'name': 'Minimal',
        'slug': 'minimal',
        'price': 50.0,
        'stock': 0,
      };
      final product = Product.fromJson(json);
      expect(product.id, 1);
      expect(product.name, 'Minimal');
      expect(product.price, 50.0);
      expect(product.stock, 0);
      expect(product.isActive, isTrue);
      expect(product.isFeatured, isFalse);
      expect(product.categoryId, 0);
      expect(product.images, isEmpty);
      expect(product.variants, isEmpty);
      expect(product.reviewCount, 0);
      expect(product.wholesalePrice, isNull);
      expect(product.discountedPrice, isNull);
      expect(product.categoryName, isNull);
    });

    test('effectivePrice returns discountedPrice first', () {
      final product = Product.fromJson(productJson);
      expect(product.effectivePrice, 90.0);
    });

    test('effectivePrice returns specialPrice when no discount', () {
      final json = Map<String, dynamic>.from(productJson)
        ..remove('discountedPrice');
      final product = Product.fromJson(json);
      expect(product.effectivePrice, 85.0);
    });

    test('effectivePrice returns price when no discount or special', () {
      final json = Map<String, dynamic>.from(productJson)
        ..remove('discountedPrice')
        ..remove('specialPrice');
      final product = Product.fromJson(json);
      expect(product.effectivePrice, 100.0);
    });

    test('hasDiscount returns true when discountedPrice < price', () {
      final product = Product.fromJson(productJson);
      expect(product.hasDiscount, isTrue);
    });

    test('hasDiscount returns false when discountedPrice is null', () {
      final json = Map<String, dynamic>.from(productJson)
        ..remove('discountedPrice');
      final product = Product.fromJson(json);
      expect(product.hasDiscount, isFalse);
    });

    test('hasSpecialPrice returns true when specialPrice is active', () {
      final product = Product.fromJson(productJson);
      expect(product.hasSpecialPrice, isTrue);
    });

    test('hasSpecialPrice returns false when specialPriceEnd is past', () {
      final past = DateTime.now().subtract(const Duration(days: 1));
      final json = Map<String, dynamic>.from(productJson)
        ..['specialPriceEnd'] = past.toIso8601String();
      final product = Product.fromJson(json);
      expect(product.hasSpecialPrice, isFalse);
    });

    test('inStock returns true when stock > 0', () {
      final product = Product.fromJson(productJson);
      expect(product.inStock, isTrue);
    });

    test('inStock returns false when stock is 0', () {
      final json = Map<String, dynamic>.from(productJson)..['stock'] = 0;
      final product = Product.fromJson(json);
      expect(product.inStock, isFalse);
    });

    test('isLowStock returns true when stock <= 5', () {
      final json = Map<String, dynamic>.from(productJson)..['stock'] = 3;
      final product = Product.fromJson(json);
      expect(product.isLowStock, isTrue);
    });

    test('isLowStock returns false when stock > 5', () {
      final product = Product.fromJson(productJson);
      expect(product.isLowStock, isFalse);
    });

    test('hasVariants returns true when variants exist', () {
      final product = Product.fromJson(productJson);
      expect(product.hasVariants, isTrue);
    });

    test('hasVariants returns false when no variants', () {
      final json = Map<String, dynamic>.from(productJson)
        ..['variants'] = [];
      final product = Product.fromJson(json);
      expect(product.hasVariants, isFalse);
    });

    test('formattedPrice includes currency symbol', () {
      final product = Product.fromJson(productJson);
      expect(product.formattedPrice, contains('ج.م'));
    });

    test('formattedWholesale returns empty string when null', () {
      final json = Map<String, dynamic>.from(productJson)
        ..remove('wholesalePrice');
      final product = Product.fromJson(json);
      expect(product.formattedWholesale, '');
    });
  });

  group('Review', () {
    test('fromJson parses all fields correctly', () {
      final json = {
        'id': 1,
        'userName': 'Ahmed',
        'rating': 4.5,
        'comment': 'Great product',
        'createdAt': '2025-06-01T10:00:00Z',
        'userImageUrl': '/uploads/user.jpg',
      };
      final review = Review.fromJson(json);
      expect(review.id, 1);
      expect(review.userName, 'Ahmed');
      expect(review.rating, 4.5);
      expect(review.comment, 'Great product');
      expect(review.userImageUrl, '/uploads/user.jpg');
    });

    test('fromJson falls back to user.name when userName is null', () {
      final json = {
        'id': 1,
        'user': {'name': 'Ali', 'imageUrl': '/ali.jpg'},
        'rating': 3.0,
        'comment': 'OK',
        'createdAt': '2025-06-01T10:00:00Z',
      };
      final review = Review.fromJson(json);
      expect(review.userName, 'Ali');
      expect(review.userImageUrl, '/ali.jpg');
    });

    test('fromJson handles missing comment', () {
      final json = {
        'id': 1,
        'userName': 'Test',
        'rating': 5.0,
        'createdAt': '2025-06-01T10:00:00Z',
      };
      final review = Review.fromJson(json);
      expect(review.comment, '');
    });

    test('formattedDate returns relative strings', () {
      final now = DateTime.now();
      final json = {
        'id': 1,
        'userName': 'Test',
        'rating': 5.0,
        'comment': 'Nice',
        'createdAt': now.toIso8601String(),
      };
      final review = Review.fromJson(json);
      expect(review.formattedDate, 'الآن');
    });
  });
}
