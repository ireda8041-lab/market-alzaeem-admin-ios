class Supplier {
  final int id;
  final String companyName;
  final String? contactName;
  final String? phone;
  final String? email;
  final String? address;
  final String? taxId;
  final String? paymentTerms;
  final String? notes;
  final double commissionPct;
  final bool isActive;
  final String createdAt;
  final int? branchId;
  final Map<String, dynamic>? counts;

  Supplier({
    required this.id,
    required this.companyName,
    this.contactName,
    this.phone,
    this.email,
    this.address,
    this.taxId,
    this.paymentTerms,
    this.notes,
    this.commissionPct = 0,
    this.isActive = true,
    required this.createdAt,
    this.branchId,
    this.counts,
  });

  factory Supplier.fromJson(Map<String, dynamic> json) {
    return Supplier(
      id: json['id'] as int,
      companyName: json['companyName'] as String? ?? '',
      contactName: json['contactName'] as String?,
      phone: json['phone'] as String?,
      email: json['email'] as String?,
      address: json['address'] as String?,
      taxId: json['taxId'] as String?,
      paymentTerms: json['paymentTerms'] as String?,
      notes: json['notes'] as String?,
      commissionPct: (json['commissionPct'] as num?)?.toDouble() ?? 0,
      isActive: json['isActive'] as bool? ?? true,
      createdAt: json['createdAt'] as String? ?? '',
      branchId: json['branchId'] as int?,
      counts: json['_count'] as Map<String, dynamic>?,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'companyName': companyName,
    'contactName': contactName,
    'phone': phone,
    'email': email,
    'address': address,
    'taxId': taxId,
    'paymentTerms': paymentTerms,
    'notes': notes,
    'commissionPct': commissionPct,
    'isActive': isActive,
  };
}
