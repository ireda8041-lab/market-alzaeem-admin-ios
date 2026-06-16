class User {
  final int id;
  final String name;
  final String phone;
  final String? email;
  final String role;
  final String customerType;
  final bool isApprovedB2B;
  final int? branchId;

  const User({
    required this.id,
    required this.name,
    required this.phone,
    this.email,
    required this.role,
    required this.customerType,
    this.isApprovedB2B = false,
    this.branchId,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'] as int,
      name: json['name'] as String,
      phone: json['phone'] as String,
      email: json['email'] as String?,
      role: json['role'] as String,
      customerType: json['customerType'] as String,
      isApprovedB2B: json['isApprovedB2B'] as bool? ?? false,
      branchId: json['branchId'] as int?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'phone': phone,
      'email': email,
      'role': role,
      'customerType': customerType,
      'isApprovedB2B': isApprovedB2B,
      'branchId': branchId,
    };
  }

  bool get isAdmin {
    const adminRoles = [
      'SUPER_ADMIN', 'ADMIN', 'MANAGER', 'BRANCH_MANAGER',
      'ACCOUNTANT', 'INVENTORY_MANAGER', 'DELIVERY_MANAGER',
      'DELIVERY_AGENT', 'SALES_REP',
    ];
    return adminRoles.contains(role);
  }

  bool get isB2B => customerType == 'B2B' && isApprovedB2B;

  User copyWith({
    int? id,
    String? name,
    String? phone,
    String? email,
    String? role,
    String? customerType,
    bool? isApprovedB2B,
    int? branchId,
  }) {
    return User(
      id: id ?? this.id,
      name: name ?? this.name,
      phone: phone ?? this.phone,
      email: email ?? this.email,
      role: role ?? this.role,
      customerType: customerType ?? this.customerType,
      isApprovedB2B: isApprovedB2B ?? this.isApprovedB2B,
      branchId: branchId ?? this.branchId,
    );
  }
}
