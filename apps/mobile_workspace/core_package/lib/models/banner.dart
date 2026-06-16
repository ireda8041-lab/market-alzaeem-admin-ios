import '../config/app_config.dart';

String normalizeBannerUrl(String url) {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return '${AppConfig.apiBaseUrl}$url';
}

class Banner {
  final int id;
  final String title;
  final String? subtitle;
  final String? description;
  final String imageUrl;
  final String? linkUrl;
  final int? productId;
  final int? categoryId;
  final bool isActive;
  final int sortOrder;

  const Banner({
    required this.id,
    required this.title,
    this.subtitle,
    this.description,
    required this.imageUrl,
    this.linkUrl,
    this.productId,
    this.categoryId,
    this.isActive = true,
    this.sortOrder = 0,
  });

  factory Banner.fromJson(Map<String, dynamic> json) {
    return Banner(
      id: json['id'] as int,
      title: json['title'] as String,
      subtitle: json['subtitle'] as String?,
      description: json['description'] as String?,
      imageUrl: normalizeBannerUrl(json['imageUrl'] as String? ?? ''),
      linkUrl: json['linkUrl'] as String?,
      productId: json['productId'] as int?,
      categoryId: json['categoryId'] as int?,
      isActive: json['isActive'] as bool? ?? true,
      sortOrder: json['sortOrder'] as int? ?? 0,
    );
  }
}