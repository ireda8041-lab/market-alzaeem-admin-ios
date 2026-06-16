import '../models/cart.dart';
import '../network/api_client.dart';

class CartService {
  final ApiClient _client;

  CartService(this._client);

  Future<({Cart cart, double subtotal, int itemCount})> getCart() async {
    final response = await _client.get('/api/cart');
    if (response.data['success'] != true) {
      throw Exception('Failed to load cart');
    }

    final data = response.data['data'];
    final cartData = data['cart'];
    return (
      cart: cartData != null ? Cart.fromJson(cartData as Map<String, dynamic>) : Cart(id: 0, items: const []),
      subtotal: (data['subtotal'] as num?)?.toDouble() ?? 0,
      itemCount: data['itemCount'] as int? ?? 0,
    );
  }

  Future<void> addToCart(int productId, int quantity, {int? variantId}) async {
    final response = await _client.post('/api/cart/items', data: {
      'productId': productId,
      'quantity': quantity,
      if (variantId != null) 'variantId': variantId,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to add to cart');
    }
  }

  Future<void> updateCartItem(int itemId, int quantity) async {
    await _client.patch('/api/cart/items/$itemId', data: {'quantity': quantity});
  }

  Future<void> removeFromCart(int itemId) async {
    await _client.delete('/api/cart/items/$itemId');
  }

  Future<void> clearCart() async {
    await _client.delete('/api/cart');
  }
}
