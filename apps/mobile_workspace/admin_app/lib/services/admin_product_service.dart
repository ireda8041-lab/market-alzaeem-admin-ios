import 'package:intl/intl.dart';
import 'package:core_package/core_package.dart';
import 'package:dio/dio.dart';

class AdminProduct {
  final int id;
  final String name;
  final String slug;
  final String? sku;
  final String? barcode;
  final double price;
  final double? wholesalePrice;
  final double? discountedPrice;
  final double? costPrice;
  final String? imageUrl;
  final String? shortDescription;
  final String? description;
  final int stock;
  final String? unit;
  final double? weight;
  final int? minStockAlert;
  final bool isActive;
  final bool isFeatured;
  final int categoryId;
  final String? categoryName;
  final List<String> images;
  final List<ProductVariant> variants;
  final double? averageRating;
  final int reviewCount;
  final int orderCount;
  final DateTime createdAt;
  final DateTime updatedAt;

  AdminProduct({
    required this.id,
    required this.name,
    required this.slug,
    this.sku,
    this.barcode,
    required this.price,
    this.wholesalePrice,
    this.discountedPrice,
    this.costPrice,
    this.imageUrl,
    this.shortDescription,
    this.description,
    required this.stock,
    this.unit,
    this.weight,
    this.minStockAlert,
    this.isActive = true,
    this.isFeatured = false,
    required this.categoryId,
    this.categoryName,
    this.images = const [],
    this.variants = const [],
    this.averageRating,
    this.reviewCount = 0,
    this.orderCount = 0,
    required this.createdAt,
    required this.updatedAt,
  });

  factory AdminProduct.fromJson(Map<String, dynamic> json) {
    return AdminProduct(
      id: json['id'] as int,
      name: json['name'] as String,
      slug: json['slug'] as String,
      sku: json['sku'] as String?,
      barcode: json['barcode'] as String?,
      price: (json['price'] as num).toDouble(),
      wholesalePrice: json['wholesalePrice'] != null ? (json['wholesalePrice'] as num).toDouble() : null,
      discountedPrice: json['discountedPrice'] != null ? (json['discountedPrice'] as num).toDouble() : null,
      costPrice: json['costPrice'] != null ? (json['costPrice'] as num).toDouble() : null,
      imageUrl: json['imageUrl'] as String?,
      shortDescription: json['shortDescription'] as String?,
      description: json['description'] as String?,
      stock: json['stock'] as int,
      unit: json['unit'] as String?,
      weight: json['weight'] != null ? (json['weight'] as num).toDouble() : null,
      minStockAlert: json['minStockAlert'] as int?,
      isActive: json['isActive'] as bool? ?? true,
      isFeatured: json['isFeatured'] as bool? ?? false,
      categoryId: json['categoryId'] as int,
      categoryName: json['category'] is Map ? json['category']['name'] as String? : null,
      images: (json['images'] as List?)?.map((e) => e['url'] as String).toList() ?? [],
      variants: (json['variants'] as List?)?.map((e) => ProductVariant.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      averageRating: (json['averageRating'] as num?)?.toDouble(),
      reviewCount: json['reviewCount'] as int? ?? 0,
      orderCount: json['orderCount'] as int? ?? 0,
      createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ?? DateTime.now(),
      updatedAt: DateTime.tryParse(json['updatedAt'] as String? ?? '') ?? DateTime.now(),
    );
  }

  String get formattedPrice {
    final fmt = NumberFormat('#,##0.00', 'ar');
    return '${fmt.format(price)} ج.م';
  }

  Map<String, dynamic> toJson() => {
    'name': name,
    'slug': slug,
    if (sku != null) 'sku': sku,
    if (barcode != null) 'barcode': barcode,
    'price': price,
    if (wholesalePrice != null) 'wholesalePrice': wholesalePrice,
    if (discountedPrice != null) 'discountedPrice': discountedPrice,
    if (costPrice != null) 'costPrice': costPrice,
    if (imageUrl != null) 'imageUrl': imageUrl,
    if (shortDescription != null) 'shortDescription': shortDescription,
    if (description != null) 'description': description,
    'stock': stock,
    if (unit != null) 'unit': unit,
    if (weight != null) 'weight': weight,
    if (minStockAlert != null) 'minStockAlert': minStockAlert,
    'isActive': isActive,
    'isFeatured': isFeatured,
    'categoryId': categoryId,
    'variants': variants.map((v) => v.toJson()).toList(),
  };

  bool get hasDiscount => discountedPrice != null && discountedPrice! < price;
  bool get isLowStock => minStockAlert != null && stock <= minStockAlert!;
  bool get inStock => stock > 0;
}

class AdminProductService {
  final ApiClient _client;

  AdminProductService(this._client);

  Future<({List<AdminProduct> products, int total, int totalPages})> getProducts({
    int page = 1,
    int limit = 20,
    String? search,
    int? categoryId,
    String? status,
    bool? featured,
    bool? lowStock,
  }) async {
    final params = <String, dynamic>{
      'page': page,
      'limit': limit,
      if (search != null) 'search': search,
      if (categoryId != null) 'categoryId': categoryId,
      if (status != null) 'status': status,
      if (featured != null) 'featured': featured,
      if (lowStock != null) 'lowStock': lowStock,
    };

    final response = await _client.get('/api/admin/products', queryParameters: params);
    if (response.data['success'] != true) {
      throw Exception('Failed to load products');
    }

    final data = response.data['data'];
    final products = (data['products'] as List?)?.map((e) => AdminProduct.fromJson(e as Map<String, dynamic>)).toList() ?? [];
    final pagination = data['pagination'];

    return (
      products: products,
      total: (pagination['total'] as int? ?? 0),
      totalPages: (pagination['totalPages'] as int? ?? 0),
    );
  }

  Future<AdminProduct> getProduct(int id) async {
    final response = await _client.get('/api/admin/products/$id');
    if (response.data['success'] != true) {
      throw Exception('Product not found');
    }
    return AdminProduct.fromJson(response.data['data']['product']);
  }

  Future<AdminProduct> createProduct(Map<String, dynamic> data, {String? imagePath}) async {
    final formData = FormData.fromMap(data);
    if (imagePath != null) {
      formData.files.add(MapEntry('image', await MultipartFile.fromFile(imagePath)));
    }

    final response = await _client.post('/api/admin/products', data: formData);
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to create product');
    }
    return AdminProduct.fromJson(response.data['data']['product']);
  }

  Future<AdminProduct> updateProduct(int id, Map<String, dynamic> data, {String? imagePath}) async {
    final formData = FormData.fromMap(data);
    if (imagePath != null) {
      formData.files.add(MapEntry('image', await MultipartFile.fromFile(imagePath)));
    }

    final response = await _client.patch('/api/admin/products/$id', data: formData);
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to update product');
    }
    return AdminProduct.fromJson(response.data['data']['product']);
  }

  Future<void> deleteProduct(int id) async {
    final response = await _client.delete('/api/admin/products/$id');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to delete product');
    }
  }

  Future<void> toggleFeatured(int id, bool featured) async {
    final response = await _client.patch('/api/admin/products/$id/toggle', data: {
      'featured': featured,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to toggle featured');
    }
  }

  Future<void> toggleActive(int id) async {
    final response = await _client.patch('/api/admin/products/$id/toggle', data: {
      'isActive': true,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to toggle product');
    }
  }

  Future<void> updateStock(int id, int stock) async {
    final response = await _client.patch('/api/admin/products/$id', data: {
      'stock': stock,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to update stock');
    }
  }

  Future<void> bulkAction(List<int> ids, String action, {dynamic value}) async {
    final response = await _client.post('/api/admin/products/batch', data: {
      'ids': ids,
      'action': action,
      'value': value,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to perform bulk action');
    }
  }

  Future<({List<Category> categories, int total})> getCategories() async {
    final response = await _client.get('/api/admin/categories', queryParameters: {'limit': 100});
    if (response.data['success'] != true) {
      throw Exception('Failed to load categories');
    }

    final data = response.data['data'];
    final categories = (data['categories'] as List?)?.map((e) => Category.fromJson(e as Map<String, dynamic>)).toList() ?? [];

    return (categories: categories, total: categories.length);
  }

  Future<Category> createCategory(Map<String, dynamic> data, {String? imagePath}) async {
    final formData = FormData.fromMap(data);
    if (imagePath != null) {
      formData.files.add(MapEntry('image', await MultipartFile.fromFile(imagePath)));
    }

    final response = await _client.post('/api/admin/categories', data: formData);
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to create category');
    }
    return Category.fromJson(response.data['data']['category']);
  }

  Future<Category> updateCategory(int id, Map<String, dynamic> data, {String? imagePath}) async {
    final formData = FormData.fromMap(data);
    if (imagePath != null) {
      formData.files.add(MapEntry('image', await MultipartFile.fromFile(imagePath)));
    }

    final response = await _client.patch('/api/admin/categories/$id', data: formData);
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to update category');
    }
    return Category.fromJson(response.data['data']['category']);
  }

  Future<void> deleteCategory(int id) async {
    final response = await _client.delete('/api/admin/categories/$id');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to delete category');
    }
  }
}