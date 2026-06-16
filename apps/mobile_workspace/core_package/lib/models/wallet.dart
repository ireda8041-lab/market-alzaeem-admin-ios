class Wallet {
  final int id;
  final int userId;
  final double balance;
  final int points;
  final int lifetimePoints;
  final String tier;
  final List<WalletTransaction>? transactions;

  Wallet({
    required this.id,
    required this.userId,
    required this.balance,
    required this.points,
    required this.lifetimePoints,
    required this.tier,
    this.transactions,
  });

  factory Wallet.fromJson(Map<String, dynamic> json) {
    return Wallet(
      id: json['id'] as int,
      userId: json['userId'] as int,
      balance: (json['balance'] as num).toDouble(),
      points: json['points'] as int,
      lifetimePoints: json['lifetimePoints'] as int,
      tier: json['tier'] as String,
      transactions: json['transactions'] != null
          ? (json['transactions'] as List)
              .map((e) => WalletTransaction.fromJson(e as Map<String, dynamic>))
              .toList()
          : null,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'userId': userId,
    'balance': balance,
    'points': points,
    'lifetimePoints': lifetimePoints,
    'tier': tier,
  };

  String get tierLabel {
    switch (tier) {
      case 'BRONZE': return 'برونزي';
      case 'SILVER': return 'فضي';
      case 'GOLD': return 'ذهبي';
      case 'PLATINUM': return 'بلاتيني';
      default: return tier;
    }
  }
}

class WalletTransaction {
  final int id;
  final int walletId;
  final String type;
  final double amount;
  final int points;
  final double balanceAfter;
  final int pointsAfter;
  final String? description;
  final String createdAt;

  WalletTransaction({
    required this.id,
    required this.walletId,
    required this.type,
    required this.amount,
    required this.points,
    required this.balanceAfter,
    required this.pointsAfter,
    this.description,
    required this.createdAt,
  });

  factory WalletTransaction.fromJson(Map<String, dynamic> json) {
    return WalletTransaction(
      id: json['id'] as int,
      walletId: json['walletId'] as int? ?? 0,
      type: json['type'] as String,
      amount: (json['amount'] as num?)?.toDouble() ?? 0.0,
      points: json['points'] as int? ?? 0,
      balanceAfter: (json['balanceAfter'] as num?)?.toDouble() ?? 0.0,
      pointsAfter: json['pointsAfter'] as int? ?? 0,
      description: json['description'] as String?,
      createdAt: json['createdAt'] as String? ?? '',
    );
  }

  String get typeLabel {
    switch (type) {
      case 'ORDER_CASHBACK': return 'كاش باك من طلب';
      case 'REFERRAL_REWARD': return 'مكافأة دعوة';
      case 'POINTS_REDEEM': return 'استبدال نقاط';
      case 'POINTS_EARNED': return 'نقاط مكتسبة';
      case 'MANUAL_ADJUSTMENT': return 'تعديل يدوي';
      case 'REFUND': return 'استرداد';
      default: return type;
    }
  }
}
