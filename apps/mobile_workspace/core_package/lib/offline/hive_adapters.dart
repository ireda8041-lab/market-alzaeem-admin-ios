import 'package:hive/hive.dart';
import '../models/user.dart';
import '../models/cart.dart';
import '../models/product.dart';
import '../models/category.dart';
import '../models/banner.dart';
import '../models/order.dart';
import '../models/address.dart';
import '../models/wallet.dart';
import '../services/notification_service.dart';

class UserAdapter extends TypeAdapter<User> {
  @override
  final int typeId = 0;

  @override
  User read(BinaryReader reader) {
    return User(
      id: reader.readInt(),
      name: reader.readString(),
      phone: reader.readString(),
      email: reader.readString(),
      role: reader.readString(),
      customerType: reader.readString(),
      isApprovedB2B: reader.readBool(),
      branchId: reader.readInt(),
    );
  }

  @override
  void write(BinaryWriter writer, User obj) {
    writer.writeInt(obj.id);
    writer.writeString(obj.name);
    writer.writeString(obj.phone);
    writer.writeString(obj.email ?? '');
    writer.writeString(obj.role);
    writer.writeString(obj.customerType);
    writer.writeBool(obj.isApprovedB2B);
    writer.writeInt(obj.branchId ?? -1);
  }
}

class CartItemAdapter extends TypeAdapter<CartItem> {
  @override
  final int typeId = 1;

  @override
  CartItem read(BinaryReader reader) {
    return CartItem(
      id: reader.readInt(),
      product: reader.read() as Product,
      quantity: reader.readInt(),
      unitPrice: reader.readDouble(),
    );
  }

  @override
  void write(BinaryWriter writer, CartItem obj) {
    writer.writeInt(obj.id);
    writer.write(obj.product);
    writer.writeInt(obj.quantity);
    writer.writeDouble(obj.unitPrice ?? obj.product.price);
  }
}

class CartAdapter extends TypeAdapter<Cart> {
  @override
  final int typeId = 2;

  @override
  Cart read(BinaryReader reader) {
    final itemCount = reader.readInt();
    final items = <CartItem>[];
    for (var i = 0; i < itemCount; i++) {
      items.add(reader.read() as CartItem);
    }
    return Cart(id: reader.readInt(), items: items);
  }

  @override
  void write(BinaryWriter writer, Cart obj) {
    writer.writeInt(obj.items.length);
    for (final item in obj.items) {
      writer.write(item);
    }
    writer.writeInt(obj.id);
  }
}

class ProductVariantAdapter extends TypeAdapter<ProductVariant> {
  @override
  final int typeId = 3;

  @override
  ProductVariant read(BinaryReader reader) {
    return ProductVariant(
      id: reader.readInt(),
      name: reader.readString(),
      value: reader.readString(),
      price: reader.readDouble(),
      stock: reader.readInt(),
      imageUrl: reader.readString(),
    );
  }

  @override
  void write(BinaryWriter writer, ProductVariant obj) {
    writer.writeInt(obj.id ?? 0);
    writer.writeString(obj.name);
    writer.writeString(obj.value ?? '');
    writer.writeDouble(obj.price);
    writer.writeInt(obj.stock);
    writer.writeString(obj.imageUrl ?? '');
  }
}

class ProductAdapter extends TypeAdapter<Product> {
  @override
  final int typeId = 4;

  @override
  Product read(BinaryReader reader) {
    final variantCount = reader.readInt();
    final variants = <ProductVariant>[];
    for (var i = 0; i < variantCount; i++) {
      variants.add(reader.read() as ProductVariant);
    }
    final imageCount = reader.readInt();
    final images = <String>[];
    for (var i = 0; i < imageCount; i++) {
      images.add(reader.readString());
    }
    return Product(
      id: reader.readInt(),
      name: reader.readString(),
      slug: reader.readString(),
      sku: reader.readString(),
      barcode: reader.readString(),
      price: reader.readDouble(),
      wholesalePrice: reader.readDouble(),
      imageUrl: reader.readString(),
      shortDescription: reader.readString(),
      description: reader.readString(),
      stock: reader.readInt(),
      isActive: reader.readBool(),
      isFeatured: reader.readBool(),
      categoryId: reader.readInt(),
      categoryName: reader.readString(),
      images: images,
      variants: variants,
      averageRating: reader.readDouble(),
      reviewCount: reader.readInt(),
    );
  }

  @override
  void write(BinaryWriter writer, Product obj) {
    writer.writeInt(obj.variants.length);
    for (final v in obj.variants) {
      writer.write(v);
    }
    writer.writeInt(obj.images.length);
    for (final img in obj.images) {
      writer.writeString(img);
    }
    writer.writeInt(obj.id);
    writer.writeString(obj.name);
    writer.writeString(obj.slug);
    writer.writeString(obj.sku ?? '');
    writer.writeString(obj.barcode ?? '');
    writer.writeDouble(obj.price);
    writer.writeDouble(obj.wholesalePrice ?? 0.0);
    writer.writeString(obj.imageUrl ?? '');
    writer.writeString(obj.shortDescription ?? '');
    writer.writeString(obj.description ?? '');
    writer.writeInt(obj.stock);
    writer.writeBool(obj.isActive);
    writer.writeBool(obj.isFeatured);
    writer.writeInt(obj.categoryId);
    writer.writeString(obj.categoryName ?? '');
    writer.writeDouble(obj.averageRating ?? 0.0);
    writer.writeInt(obj.reviewCount);
  }
}

class CategoryAdapter extends TypeAdapter<Category> {
  @override
  final int typeId = 5;

  @override
  Category read(BinaryReader reader) {
    return Category(
      id: reader.readInt(),
      name: reader.readString(),
      slug: reader.readString(),
      imageUrl: reader.readString(),
      description: reader.readString(),
      productCount: reader.readInt(),
    );
  }

  @override
  void write(BinaryWriter writer, Category obj) {
    writer.writeInt(obj.id);
    writer.writeString(obj.name);
    writer.writeString(obj.slug);
    writer.writeString(obj.imageUrl ?? '');
    writer.writeString(obj.description ?? '');
    writer.writeInt(obj.productCount);
  }
}

class BannerAdapter extends TypeAdapter<Banner> {
  @override
  final int typeId = 6;

  @override
  Banner read(BinaryReader reader) {
    return Banner(
      id: reader.readInt(),
      title: reader.readString(),
      subtitle: reader.readString(),
      imageUrl: reader.readString(),
      linkUrl: reader.readString(),
      productId: reader.readInt(),
      categoryId: reader.readInt(),
      sortOrder: reader.readInt(),
    );
  }

  @override
  void write(BinaryWriter writer, Banner obj) {
    writer.writeInt(obj.id);
    writer.writeString(obj.title);
    writer.writeString(obj.subtitle ?? '');
    writer.writeString(obj.imageUrl);
    writer.writeString(obj.linkUrl ?? '');
    writer.writeInt(obj.productId ?? -1);
    writer.writeInt(obj.categoryId ?? -1);
    writer.writeInt(obj.sortOrder);
  }
}

class OrderAdapter extends TypeAdapter<Order> {
  @override
  final int typeId = 7;

  @override
  Order read(BinaryReader reader) {
    final itemCount = reader.readInt();
    final items = <CartItem>[];
    for (var i = 0; i < itemCount; i++) {
      items.add(reader.read() as CartItem);
    }
    return Order(
      id: reader.readInt(),
      orderNumber: reader.readString(),
      totalAmount: reader.readDouble(),
      subtotal: reader.readDouble(),
      discountAmount: reader.readDouble(),
      deliveryFee: reader.readDouble(),
      status: reader.readString(),
      paymentStatus: reader.readString(),
      paymentMethod: reader.readString(),
      addressToShip: reader.readString(),
      customerNote: reader.readString(),
      userId: reader.readInt(),
      userName: reader.readString(),
      userPhone: reader.readString(),
      branchId: reader.readInt(),
      branchName: reader.readString(),
      items: items,
      createdAt: DateTime.fromMillisecondsSinceEpoch(reader.readInt()),
      updatedAt: DateTime.fromMillisecondsSinceEpoch(reader.readInt()),
      isInvoiceRequested: reader.readBool(),
    );
  }

  @override
  void write(BinaryWriter writer, Order obj) {
    writer.writeInt(obj.items.length);
    for (final item in obj.items) {
      writer.write(item);
    }
    writer.writeInt(obj.id);
    writer.writeString(obj.orderNumber);
    writer.writeDouble(obj.totalAmount);
    writer.writeDouble(obj.subtotal);
    writer.writeDouble(obj.discountAmount);
    writer.writeDouble(obj.deliveryFee);
    writer.writeString(obj.status);
    writer.writeString(obj.paymentStatus);
    writer.writeString(obj.paymentMethod);
    writer.writeString(obj.addressToShip);
    writer.writeString(obj.customerNote ?? '');
    writer.writeInt(obj.userId);
    writer.writeString(obj.userName ?? '');
    writer.writeString(obj.userPhone ?? '');
    writer.writeInt(obj.branchId ?? -1);
    writer.writeString(obj.branchName ?? '');
    writer.writeInt(obj.createdAt.millisecondsSinceEpoch);
    writer.writeInt(obj.updatedAt.millisecondsSinceEpoch);
    writer.writeBool(obj.isInvoiceRequested);
  }
}

class AddressAdapter extends TypeAdapter<Address> {
  @override
  final int typeId = 8;

  @override
  Address read(BinaryReader reader) {
    return Address(
      id: reader.readInt(),
      userId: reader.readInt(),
      title: reader.readString(),
      fullAddress: reader.readString(),
      city: reader.readString(),
      area: reader.readString(),
      latitude: reader.readDouble(),
      longitude: reader.readDouble(),
      isDefault: reader.readBool(),
      createdAt: DateTime.fromMillisecondsSinceEpoch(reader.readInt()),
    );
  }

  @override
  void write(BinaryWriter writer, Address obj) {
    writer.writeInt(obj.id);
    writer.writeInt(obj.userId);
    writer.writeString(obj.title ?? '');
    writer.writeString(obj.fullAddress);
    writer.writeString(obj.city ?? '');
    writer.writeString(obj.area ?? '');
    writer.writeDouble(obj.latitude ?? 0.0);
    writer.writeDouble(obj.longitude ?? 0.0);
    writer.writeBool(obj.isDefault);
    writer.writeInt(obj.createdAt.millisecondsSinceEpoch);
  }
}

class WalletAdapter extends TypeAdapter<Wallet> {
  @override
  final int typeId = 9;

  @override
  Wallet read(BinaryReader reader) {
    final txCount = reader.readInt();
    final transactions = <WalletTransaction>[];
    for (var i = 0; i < txCount; i++) {
      transactions.add(reader.read() as WalletTransaction);
    }
    return Wallet(
      id: reader.readInt(),
      userId: reader.readInt(),
      balance: reader.readDouble(),
      points: reader.readInt(),
      lifetimePoints: reader.readInt(),
      tier: reader.readString(),
      transactions: transactions,
    );
  }

  @override
  void write(BinaryWriter writer, Wallet obj) {
    writer.writeInt(obj.transactions?.length ?? 0);
    if (obj.transactions != null) {
      for (final tx in obj.transactions!) {
        writer.write(tx);
      }
    }
    writer.writeInt(obj.id);
    writer.writeInt(obj.userId);
    writer.writeDouble(obj.balance);
    writer.writeInt(obj.points);
    writer.writeInt(obj.lifetimePoints);
    writer.writeString(obj.tier);
  }
}

class WalletTransactionAdapter extends TypeAdapter<WalletTransaction> {
  @override
  final int typeId = 10;

  @override
  WalletTransaction read(BinaryReader reader) {
    return WalletTransaction(
      id: reader.readInt(),
      walletId: reader.readInt(),
      type: reader.readString(),
      amount: reader.readDouble(),
      points: reader.readInt(),
      balanceAfter: reader.readDouble(),
      pointsAfter: reader.readInt(),
      description: reader.readString(),
      createdAt: reader.readString(),
    );
  }

  @override
  void write(BinaryWriter writer, WalletTransaction obj) {
    writer.writeInt(obj.id);
    writer.writeInt(obj.walletId);
    writer.writeString(obj.type);
    writer.writeDouble(obj.amount);
    writer.writeInt(obj.points);
    writer.writeDouble(obj.balanceAfter);
    writer.writeInt(obj.pointsAfter);
    writer.writeString(obj.description ?? '');
    writer.writeString(obj.createdAt);
  }
}

class NotificationAdapter extends TypeAdapter<AppNotification> {
  @override
  final int typeId = 11;

  @override
  AppNotification read(BinaryReader reader) {
    return AppNotification(
      id: reader.readInt(),
      title: reader.readString(),
      body: reader.readString(),
      isRead: reader.readBool(),
      createdAt: DateTime.fromMillisecondsSinceEpoch(reader.readInt()),
      type: reader.readString(),
    );
  }

  @override
  void write(BinaryWriter writer, AppNotification obj) {
    writer.writeInt(obj.id);
    writer.writeString(obj.title);
    writer.writeString(obj.body);
    writer.writeBool(obj.isRead);
    writer.writeInt(obj.createdAt.millisecondsSinceEpoch);
    writer.writeString(obj.type ?? '');
  }
}