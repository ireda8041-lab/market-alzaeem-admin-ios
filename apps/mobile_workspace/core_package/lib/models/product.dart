import 'package:equatable/equatable.dart';
import 'package:intl/intl.dart';
import '../config/app_config.dart';

String normalizeUrl(String url) {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return '${AppConfig.apiBaseUrl}$url';
}

class ProductVariant extends Equatable {
  final int? id;
  final String name;
  final String? value;
  final double price;
  final int stock;
  final String? imageUrl;

  const ProductVariant({
    this.id,
    required this.name,
    this.value,
    required this.price,
    required this.stock,
    this.imageUrl,
  });

  factory ProductVariant.fromJson(Map<String, dynamic> json) {
    return ProductVariant(
      id: json['id'] as int?,
      name: json['name'] as String,
      value: json['value'] as String?,
      price: (json['price'] as num).toDouble(),
      stock: json['stock'] as int? ?? 0,
      imageUrl: json['imageUrl'] != null ? normalizeUrl(json['imageUrl'] as String) : null,
    );
  }

  bool get inStock => stock > 0;

  Map<String, dynamic> toJson() => {
    'name': name,
    'value': value,
    'price': price,
    'stock': stock,
    'imageUrl': imageUrl,
  };

  @override
  List<Object?> get props => [id, name, price, stock];
}

class Review {
  final int id;
  final String userName;
  final double rating;
  final String comment;
  final DateTime createdAt;
  final String? userImageUrl;

  const Review({
    required this.id,
    required this.userName,
    required this.rating,
    required this.comment,
    required this.createdAt,
    this.userImageUrl,
  });

  factory Review.fromJson(Map<String, dynamic> json) {
    return Review(
      id: json['id'] as int,
      userName: (json['userName'] as String?) ?? (json['user'] is Map ? json['user']['name'] as String? : null) ?? 'مستخدم',
      rating: (json['rating'] as num).toDouble(),
      comment: json['comment'] as String? ?? json['review'] as String? ?? '',
      createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ?? DateTime.now(),
      userImageUrl: json['userImageUrl'] as String? ?? (json['user'] is Map ? json['user']['imageUrl'] as String? : null),
    );
  }

  String get formattedDate {
    final diff = DateTime.now().difference(createdAt);
    if (diff.inMinutes < 1) return 'الآن';
    if (diff.inMinutes < 60) return 'قبل ${diff.inMinutes} دقيقة';
    if (diff.inHours < 24) return 'قبل ${diff.inHours} ساعة';
    if (diff.inDays < 30) return 'قبل ${diff.inDays} يوم';
    return '${createdAt.day}/${createdAt.month}/${createdAt.year}';
  }
}

class Product extends Equatable {
  final int id;
  final String name;
  final String slug;
  final String? sku;
  final String? barcode;
  final double price;
  final double? wholesalePrice;
  final double? discountedPrice;
  final double? specialPrice;
  final DateTime? specialPriceEnd;
  final String? seasonalTag;
  final int? orderCount;
  final int? discountPercent;
  final String? imageUrl;
  final String? shortDescription;
  final String? description;
  final int stock;
  final String? unit;
  final double? weight;
  final bool isActive;
  final bool isFeatured;
  final int categoryId;
  final String? categoryName;
  final List<String> images;
  final List<ProductVariant> variants;
  final double? averageRating;
  final int reviewCount;

  const Product({
    required this.id,
    required this.name,
    required this.slug,
    this.sku,
    this.barcode,
    required this.price,
    this.wholesalePrice,
    this.discountedPrice,
    this.specialPrice,
    this.specialPriceEnd,
    this.seasonalTag,
    this.orderCount,
    this.discountPercent,
    this.imageUrl,
    this.shortDescription,
    this.description,
    required this.stock,
    this.unit,
    this.weight,
    this.isActive = true,
    this.isFeatured = false,
    required this.categoryId,
    this.categoryName,
    this.images = const [],
    this.variants = const [],
    this.averageRating,
    this.reviewCount = 0,
  });

  factory Product.fromJson(Map<String, dynamic> json) {
    return Product(
      id: json['id'] as int,
      name: json['name'] as String,
      slug: json['slug'] as String,
      sku: json['sku'] as String?,
      barcode: json['barcode'] as String?,
      price: (json['price'] as num).toDouble(),
      wholesalePrice: json['wholesalePrice'] != null ? (json['wholesalePrice'] as num).toDouble() : null,
      discountedPrice: json['discountedPrice'] != null ? (json['discountedPrice'] as num).toDouble() : null,
      specialPrice: json['specialPrice'] != null ? (json['specialPrice'] as num).toDouble() : null,
      specialPriceEnd: json['specialPriceEnd'] != null ? DateTime.tryParse(json['specialPriceEnd'] as String) : null,
      seasonalTag: json['seasonalTag'] as String?,
      orderCount: json['orderCount'] as int?,
      discountPercent: json['discountPercent'] as int?,
      imageUrl: json['imageUrl'] != null ? normalizeUrl(json['imageUrl'] as String) : null,
      shortDescription: json['shortDescription'] as String?,
      description: json['description'] as String?,
      stock: json['stock'] as int,
      unit: json['unit'] as String?,
      weight: json['weight'] != null ? (json['weight'] as num).toDouble() : null,
      isActive: json['isActive'] as bool? ?? true,
      isFeatured: json['isFeatured'] as bool? ?? false,
      categoryId: json['categoryId'] as int? ?? 0,
      categoryName: json['category'] != null ? json['category']['name'] as String? : null,
      images: json['images'] != null
          ? (json['images'] as List).map((e) => normalizeUrl((e['url'] as String?) ?? '')).toList()
          : [],
      variants: json['variants'] != null
          ? (json['variants'] as List).map((e) => ProductVariant.fromJson(e as Map<String, dynamic>)).toList()
          : [],
      averageRating: (json['averageRating'] as num?)?.toDouble(),
      reviewCount: json['reviewCount'] as int? ?? 0,
    );
  }

  String get formattedPrice => NumberFormat('#,##0.00', 'en_US').format(price) + ' ج.م';
  String get formattedWholesale => wholesalePrice != null ? NumberFormat('#,##0.00', 'en_US').format(wholesalePrice!) + ' ج.م' : '';
  double get effectivePrice => discountedPrice ?? specialPrice ?? price;
  bool get hasDiscount => discountedPrice != null && discountedPrice! < price;
  bool get hasSpecialPrice => specialPrice != null && specialPriceEnd != null && specialPriceEnd!.isAfter(DateTime.now());
  bool get hasVariants => variants.isNotEmpty;
  bool get isLowStock => stock <= 5;
  bool get inStock => stock > 0;

  @override
  List<Object?> get props => [id, name, price, stock, isActive, variants];
}
