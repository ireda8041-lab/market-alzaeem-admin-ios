import '../config/app_config.dart';

String _catUrl(String url) {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return '${AppConfig.apiBaseUrl}$url';
}

class Category {
  final int id;
  final String name;
  final String slug;
  final String? imageUrl;
  final String? description;
  final int productCount;
  final int sortOrder;
  final bool isActive;

  const Category({
    required this.id,
    required this.name,
    required this.slug,
    this.imageUrl,
    this.description,
    this.productCount = 0,
    this.sortOrder = 0,
    this.isActive = true,
  });

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: json['id'] as int,
      name: json['name'] as String,
      slug: json['slug'] as String,
      imageUrl: json['imageUrl'] != null ? _catUrl(json['imageUrl'] as String) : null,
      description: json['description'] as String?,
      productCount: (json['_count'] as Map<String, dynamic>?)?['products'] as int? ?? 0,
      sortOrder: json['sortOrder'] as int? ?? 0,
      isActive: json['isActive'] as bool? ?? true,
    );
  }

  Map<String, dynamic> toJson() => {
    'name': name,
    'slug': slug,
    if (imageUrl != null) 'imageUrl': imageUrl,
    if (description != null) 'description': description,
    'sortOrder': sortOrder,
    'isActive': isActive,
  };
}
