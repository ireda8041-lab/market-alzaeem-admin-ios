import 'product.dart';

class CartItem {
  final int id;
  final Product product;
  int quantity;
  final double? unitPrice;

  CartItem({
    required this.id,
    required this.product,
    this.quantity = 1,
    this.unitPrice,
  });

  double get total => product.price * quantity;
  double get wholesaleTotal => (product.wholesalePrice ?? product.price) * quantity;

  factory CartItem.fromJson(Map<String, dynamic> json) {
    final unitPriceRaw = json['price'] ?? json['unitPrice'];
    return CartItem(
      id: json['id'] as int,
      product: json['product'] != null
          ? Product.fromJson(json['product'] as Map<String, dynamic>)
          : Product(id: 0, name: '', slug: '', price: 0.0, stock: 0, categoryId: 0),
      quantity: json['quantity'] as int? ?? 1,
      unitPrice: unitPriceRaw != null ? (unitPriceRaw as num).toDouble() : null,
    );
  }

  CartItem copyWith({int? id, Product? product, int? quantity, double? unitPrice}) {
    return CartItem(
      id: id ?? this.id,
      product: product ?? this.product,
      quantity: quantity ?? this.quantity,
      unitPrice: unitPrice ?? this.unitPrice,
    );
  }
}

class Cart {
  final int id;
  final List<CartItem> items;

  const Cart({required this.id, required this.items});

  double get subtotal => items.fold(0, (sum, item) => sum + item.total);
  double get wholesaleSubtotal => items.fold(0, (sum, item) => sum + item.wholesaleTotal);
  int get itemCount => items.fold(0, (sum, item) => sum + item.quantity);
  bool get isEmpty => items.isEmpty;

  factory Cart.fromJson(Map<String, dynamic> json) {
    return Cart(
      id: json['id'] as int,
      items: (json['items'] as List?)?.map((e) => CartItem.fromJson(e as Map<String, dynamic>)).toList() ?? [],
    );
  }
}
