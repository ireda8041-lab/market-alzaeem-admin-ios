import 'dart:async';
import 'dart:io';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class CheckoutScreen extends ConsumerStatefulWidget {
  const CheckoutScreen({super.key});

  @override
  ConsumerState<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends ConsumerState<CheckoutScreen> {
  final _noteController = TextEditingController();
  final _couponController = TextEditingController();
  final _addressController = TextEditingController();
  final _cityController = TextEditingController();
  final _areaController = TextEditingController();

  int? _selectedAddressId;
  String _paymentMethod = 'CASH_ON_DELIVERY';
  bool _placing = false;
  bool _validatingCoupon = false;
  String? _error;
  String? _couponMessage;
  bool _couponSuccess = false;
  String? _discountCode;
  double _discountAmount = 0;
  bool _showNewAddress = false;
  bool _agreedToTerms = false;
  bool _requestInvoice = false;

  double _deliveryFee = AppDefaults.deliveryFee;
  double _taxPercentage = 0;

  bool _isB2BApproved = false;
  double? _walletBalance;
  bool _loadingWallet = false;

  static const _paymentMethods = [
    ('CASH_ON_DELIVERY', 'الدفع عند الاستلام', Icons.money),
    ('CARD', 'بطاقة ائتمان', Icons.credit_card),
    ('WALLET', 'المحفظة', Icons.account_balance_wallet),
    ('BANK_TRANSFER', 'تحويل بنكي', Icons.account_balance),
    ('CREDIT', 'ائتمان (جملة)', Icons.business),
  ];

  @override
  void initState() {
    super.initState();
    _loadSettings();
    _loadUser();
  }

  @override
  void dispose() {
    _noteController.dispose();
    _couponController.dispose();
    _addressController.dispose();
    _cityController.dispose();
    _areaController.dispose();
    super.dispose();
  }

  Future<void> _loadSettings() async {
    try {
      final client = ref.read(apiClientProvider);
      final res = await client.get('/api/settings');
      if (!mounted) return;
      if (res.data['success'] == true) {
        final s = res.data['data']['settings'] as Map<String, dynamic>;
        final taxRaw = s['taxPercentage'];
        final feeRaw = s['deliveryFee'];
        setState(() {
          _taxPercentage = taxRaw is num ? taxRaw.toDouble() : double.tryParse(taxRaw?.toString() ?? '') ?? 0;
          _deliveryFee = feeRaw is num ? feeRaw.toDouble() : double.tryParse(feeRaw?.toString() ?? '') ?? AppDefaults.deliveryFee;
        });
      }
    } catch (e) {
      if (!mounted) return;
    }
  }

  Future<void> _loadUser() async {
    try {
      final user = await ref.read(authServiceProvider).getStoredUser();
      if (!mounted) return;
      setState(() => _isB2BApproved = user?.isB2B ?? false);
    } catch (e) {
      if (!mounted) return;
    }
  }

  Future<void> _loadWallet() async {
    setState(() => _loadingWallet = true);
    try {
      final wallet = await ref.read(walletServiceProvider).getWallet();
      if (!mounted) return;
      setState(() => _walletBalance = wallet.balance);
    } catch (e) {
      if (!mounted) return;
      String errorMessage = 'فشل تحميل رصيد المحفظة';
      if (e is SocketException) {
        errorMessage = 'تحقق من الاتصال بالإنترنت';
      } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) {
        errorMessage = 'انتهاء وقت الطلب، حاول مرة أخرى';
      }
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(errorMessage), backgroundColor: Colors.red, behavior: SnackBarBehavior.floating),
      );
    }
    if (mounted) setState(() => _loadingWallet = false);
  }

  List<(String, String, IconData)> get _visiblePaymentMethods {
    return _paymentMethods.where((m) => m.$1 != 'CREDIT' || _isB2BApproved).toList();
  }

  Future<void> _applyCoupon() async {
    if (_couponController.text.trim().isEmpty) return;
    setState(() { _validatingCoupon = true; _couponMessage = null; _couponSuccess = false; });
    try {
      final client = ref.read(apiClientProvider);
      final res = await client.post('/api/cart/validate-coupon', data: {
        'code': _couponController.text.trim(),
      });
      if (!mounted) return;
      if (res.data['success'] == true) {
        final msg = res.data['message'] as String?;
        setState(() {
          _discountCode = _couponController.text.trim();
          _discountAmount = (res.data['data']['discountAmount'] as num?)?.toDouble() ?? 0;
          _couponMessage = msg ?? 'تم تطبيق الكوبون - خصم ${_discountAmount.toStringAsFixed(2)} ج.م';
          _couponSuccess = true;
        });
      } else {
        final msg = res.data['message'] as String?;
        final errors = res.data['errors'];
        String errorText;
        if (msg != null && msg.isNotEmpty) {
          errorText = msg;
        } else if (errors is List && errors.isNotEmpty) {
          errorText = errors.join('، ');
        } else {
          errorText = 'كود الخصم غير صالح أو منتهي الصلاحية';
        }
        setState(() {
          _discountCode = null;
          _discountAmount = 0;
          _couponMessage = errorText;
          _couponSuccess = false;
        });
      }
    } on TimeoutException {
      if (!mounted) return;
      setState(() { _couponMessage = 'انتهت مهلة الاتصال، حاول مرة أخرى'; _couponSuccess = false; });
    } catch (e) {
      if (!mounted) return;
      final msg = e.toString().replaceAll('Exception: ', '');
      setState(() {
        _couponMessage = msg.contains('not found') || msg.contains('invalid')
            ? 'كود الخصم غير صالح'
            : 'فشل التحقق من الكوبون: $msg';
        _couponSuccess = false;
      });
    }
    if (mounted) setState(() => _validatingCoupon = false);
  }

  bool _validate() {
    if (_selectedAddressId == null && !_showNewAddress) {
      setState(() => _error = 'يرجى اختيار عنوان التوصيل');
      return false;
    }
    if (_showNewAddress) {
      if (_addressController.text.trim().isEmpty) {
        setState(() => _error = 'يرجى إدخال عنوان التوصيل');
        return false;
      }
      if (_cityController.text.trim().isEmpty) {
        setState(() => _error = 'يرجى إدخال المدينة');
        return false;
      }
      if (_areaController.text.trim().isEmpty) {
        setState(() => _error = 'يرجى إدخال المنطقة');
        return false;
      }
    }
    if (!_agreedToTerms) {
      setState(() => _error = 'يرجى الموافقة على الشروط والأحكام');
      return false;
    }
    return true;
  }

  Future<void> _placeOrder() async {
    if (!_validate()) return;

    final cartData = ref.read(_cartProvider).valueOrNull;
    if (cartData == null) {
      setState(() => _error = 'لم يتم تحميل بيانات السلة بعد');
      return;
    }

    final subtotal = cartData.subtotal;
    final tax = subtotal * (_taxPercentage / 100);
    final total = subtotal + tax + _deliveryFee - _discountAmount;

    if (_paymentMethod == 'WALLET' && _walletBalance != null && total > _walletBalance!) {
      setState(() => _error = 'رصيد المحفظة غير كافٍ. الرصيد المتوفر: ${_walletBalance!.toStringAsFixed(2)} ج.م، والمطلوب: ${total.toStringAsFixed(2)} ج.م');
      return;
    }

    final outOfStock = cartData.cart.items.where((i) => !i.product.inStock).toList();
    if (outOfStock.isNotEmpty) {
      setState(() => _error = 'بعض المنتجات غير متوفرة بالمخزون: ${outOfStock.map((i) => i.product.name).join('، ')}');
      return;
    }

    setState(() { _placing = true; _error = null; });

    try {
      int addressId = _selectedAddressId ?? 0;
      if (_showNewAddress) {
        final addr = await ref.read(addressServiceProvider).createAddress(
          fullAddress: _addressController.text.trim(),
          city: _cityController.text.trim(),
          area: _areaController.text.trim(),
          isDefault: false,
        );
        addressId = addr.id;
      }

      if (!mounted) return;
      final order = await ref.read(orderServiceProvider).createOrder(
        addressId: addressId,
        paymentMethod: _paymentMethod,
        customerNote: _noteController.text.trim().isNotEmpty ? _noteController.text.trim() : null,
        couponCode: _discountCode,
        requestInvoice: _requestInvoice,
      );

      ref.read(cartRefreshProvider.notifier).state++;

      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => OrderSuccessScreen(
            orderNumber: order.orderNumber,
            total: order.totalAmount,
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      final msg = e.toString().replaceAll('Exception: ', '');
      if (msg.contains('Unauthorized')) {
        setState(() => _error = 'يرجى تسجيل الدخول أولاً');
      } else if (msg.contains('insufficient') && msg.contains('wallet')) {
        setState(() => _error = 'رصيد المحفظة غير كافٍ');
      } else if (msg.contains('insufficient stock')) {
        setState(() => _error = 'الكمية المطلوبة غير متوفرة في المخزون');
      } else if (msg.contains('coupon')) {
        setState(() => _error = 'الكوبون غير صالح: $msg');
      } else if (msg.contains('address')) {
        setState(() => _error = 'عنوان التوصيل غير صالح');
      } else {
        setState(() => _error = msg.isNotEmpty ? msg : 'حدث خطأ أثناء إنشاء الطلب. حاول مرة أخرى');
      }
    }
    if (mounted) setState(() => _placing = false);
  }

  @override
  Widget build(BuildContext context) {
    final cartAsync = ref.watch(_cartProvider);
    final addrAsync = ref.watch(_addressesProvider);
    final appBar = AppBar(title: const Text('إتمام الطلب'), centerTitle: true);

    return cartAsync.when(
      loading: () => Scaffold(appBar: appBar, body: const Center(child: CircularProgressIndicator())),
      error: (e, _) => Scaffold(
        appBar: appBar,
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(32),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              Icon(Icons.error_outline, size: 48, color: Colors.red.shade300),
              const SizedBox(height: 16),
              Text('فشل تحميل بيانات السلة', style: TextStyle(color: Colors.grey.shade600, fontSize: 16)),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: () => ref.invalidate(_cartProvider),
                icon: const Icon(Icons.refresh), label: const Text('إعادة المحاولة'),
              ),
            ]),
          ),
        ),
      ),
      data: (cartData) {
        if (cartData.cart.items.isEmpty) {
          return Scaffold(
            appBar: appBar,
            body: Center(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                Icon(Icons.shopping_cart_outlined, size: 64, color: Colors.grey.shade300),
                const SizedBox(height: 16),
                Text('سلتك فارغة', style: TextStyle(fontSize: 16, color: Colors.grey.shade500)),
                const SizedBox(height: 8),
                Text('أضف منتجات قبل إنشاء الطلب', style: TextStyle(fontSize: 13, color: Colors.grey.shade400)),
                const SizedBox(height: 24),
                ElevatedButton.icon(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.arrow_back), label: const Text('العودة للتسوق'),
                ),
              ]),
            ),
          );
        }

        final subtotal = cartData.subtotal;
        final tax = subtotal * (_taxPercentage / 100);
        final total = subtotal + tax + _deliveryFee - _discountAmount;

        return Scaffold(
          appBar: appBar,
          bottomNavigationBar: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: Colors.white, boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.08), blurRadius: 8, offset: const Offset(0, -2))]),
            child: SafeArea(
              top: false,
              child: SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton(
                  onPressed: _placing ? null : _placeOrder,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green.shade700,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    elevation: 2,
                  ),
                  child: _placing
                    ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white))
                    : Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                        const Text('تأكيد الطلب', style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
                        const SizedBox(width: 8),
                        Text('(${total.toStringAsFixed(2)} ج.م)', style: const TextStyle(fontSize: 14)),
                      ]),
                ),
              ),
            ),
          ),
          body: RefreshIndicator(
            onRefresh: () async { ref.invalidate(_cartProvider); ref.invalidate(_addressesProvider); await _loadSettings(); },
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                if (_error != null)
                  Container(
                    padding: const EdgeInsets.all(12),
                    margin: const EdgeInsets.only(bottom: 16),
                    decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.red.shade200)),
                    child: Row(children: [
                      const Icon(Icons.error_outline, color: Colors.red, size: 20),
                      const SizedBox(width: 8),
                      Expanded(child: Text(_error!, style: TextStyle(color: Colors.red.shade700, fontSize: 13))),
                    ]),
                  ),

                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.green.shade50, borderRadius: BorderRadius.circular(8)),
                          child: const Icon(Icons.shopping_bag, color: Colors.green, size: 20)),
                        const SizedBox(width: 12),
                        Text('المنتجات (${cartData.itemCount})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      ]),
                      const Divider(height: 20),
                      ...cartData.cart.items.map((item) => Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Row(children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(6),
                            child: Container(width: 44, height: 44, color: Colors.grey.shade100,
                              child: item.product.imageUrl != null
                                  ? CachedNetworkImage(
                                      imageUrl: item.product.imageUrl!,
                                      fit: BoxFit.cover,
                                      placeholder: (context, url) => const Center(child: CircularProgressIndicator(strokeWidth: 1)),
                                      errorWidget: (context, url, error) => Icon(Icons.inventory, color: Colors.grey.shade400, size: 22),
                                    )
                                  : Icon(Icons.inventory, color: Colors.grey.shade400, size: 22)),
                          ),
                          const SizedBox(width: 12),
                          Expanded(child: Text(item.product.name, style: const TextStyle(fontWeight: FontWeight.w500), maxLines: 2, overflow: TextOverflow.ellipsis)),
                          const SizedBox(width: 8),
                          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                            Text('${item.total.toStringAsFixed(2)} ج.م', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                            Text('الكمية: ${item.quantity}', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                          ]),
                        ]),
                      )),
                    ]),
                  ),
                ),
                const SizedBox(height: 12),

                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.blue.shade50, borderRadius: BorderRadius.circular(8)),
                          child: const Icon(Icons.location_on, color: Colors.blue, size: 20)),
                        const SizedBox(width: 12),
                        const Text('عنوان التوصيل', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      ]),
                      const SizedBox(height: 12),
                      addrAsync.when(
                        loading: () => const Padding(padding: EdgeInsets.all(12), child: Center(child: CircularProgressIndicator(strokeWidth: 2))),
                        error: (e, _) => Padding(
                          padding: const EdgeInsets.all(12),
                          child: Row(children: [
                            Text('فشل تحميل العناوين', style: TextStyle(color: Colors.grey.shade600)),
                            const Spacer(),
                            TextButton.icon(onPressed: () => ref.invalidate(_addressesProvider), icon: const Icon(Icons.refresh, size: 18), label: const Text('إعادة')),
                          ]),
                        ),
                        data: (addresses) => Column(
                          children: [
                            if (addresses.isNotEmpty && !_showNewAddress)
                              ...addresses.map((addr) => RadioListTile<int>(
                                contentPadding: EdgeInsets.zero,
                                title: Text(addr.title ?? 'عنوان', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                                subtitle: Text(addr.fullAddress, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)),
                                dense: true,
                                value: addr.id,
                                groupValue: _selectedAddressId,
                                onChanged: (v) => setState(() => _selectedAddressId = v),
                                activeColor: Colors.green,
                              )),
                            if (_showNewAddress)
                              Column(children: [
                                TextField(
                                  controller: _addressController,
                                  decoration: const InputDecoration(labelText: 'العنوان بالكامل *', border: OutlineInputBorder(), prefixIcon: Icon(Icons.location_on), isDense: true),
                                  maxLines: 2,
                                ),
                                const SizedBox(height: 12),
                                Row(children: [
                                  Expanded(child: TextField(
                                    controller: _cityController,
                                    decoration: const InputDecoration(labelText: 'المدينة *', border: OutlineInputBorder(), prefixIcon: Icon(Icons.location_city), isDense: true),
                                  )),
                                  const SizedBox(width: 12),
                                  Expanded(child: TextField(
                                    controller: _areaController,
                                    decoration: const InputDecoration(labelText: 'المنطقة *', border: OutlineInputBorder(), prefixIcon: Icon(Icons.map), isDense: true),
                                  )),
                                ]),
                              ]),
                            const SizedBox(height: 4),
                            TextButton.icon(
                              onPressed: () => setState(() { _showNewAddress = !_showNewAddress; _selectedAddressId = null; }),
                              icon: Icon(_showNewAddress ? Icons.list : Icons.add_location, size: 18),
                              label: Text(_showNewAddress ? 'اختر من العناوين المسجلة' : 'إضافة عنوان جديد', style: const TextStyle(fontSize: 13)),
                            ),
                          ],
                        ),
                      ),
                    ]),
                  ),
                ),
                const SizedBox(height: 12),

                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.amber.shade50, borderRadius: BorderRadius.circular(8)),
                          child: const Icon(Icons.credit_card, color: Colors.amber, size: 20)),
                        const SizedBox(width: 12),
                        const Text('طريقة الدفع', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      ]),
                      const SizedBox(height: 8),
                      ..._visiblePaymentMethods.map((m) => _buildPaymentTile(m)),
                    ]),
                  ),
                ),
                const SizedBox(height: 12),

                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.purple.shade50, borderRadius: BorderRadius.circular(8)),
                          child: const Icon(Icons.discount, color: Colors.purple, size: 20)),
                        const SizedBox(width: 12),
                        const Text('كود الخصم', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      ]),
                      const SizedBox(height: 12),
                      Row(children: [
                        Expanded(child: TextField(
                          controller: _couponController,
                          decoration: const InputDecoration(hintText: 'أدخل كود الخصم', border: OutlineInputBorder(), isDense: true, contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 12)),
                        )),
                        const SizedBox(width: 8),
                        ElevatedButton(
                          onPressed: _validatingCoupon ? null : _applyCoupon,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.green,
                            padding: const EdgeInsets.symmetric(horizontal: 20),
                          ),
                          child: _validatingCoupon
                            ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                            : const Text('تطبيق', style: TextStyle(color: Colors.white)),
                        ),
                      ]),
                      if (_couponMessage != null)
                        Container(
                          margin: const EdgeInsets.only(top: 8),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          decoration: BoxDecoration(
                            color: _couponSuccess ? Colors.green.shade50 : Colors.red.shade50,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: _couponSuccess ? Colors.green.shade200 : Colors.red.shade200),
                          ),
                          child: Row(children: [
                            Icon(
                              _couponSuccess ? Icons.check_circle : Icons.cancel,
                              size: 18,
                              color: _couponSuccess ? Colors.green.shade700 : Colors.red.shade700,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _couponMessage!,
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w500,
                                  color: _couponSuccess ? Colors.green.shade700 : Colors.red.shade700,
                                ),
                              ),
                            ),
                          ]),
                        ),
                    ]),
                  ),
                ),
                const SizedBox(height: 12),

                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.orange.shade50, borderRadius: BorderRadius.circular(8)),
                          child: const Icon(Icons.notes, color: Colors.orange, size: 20)),
                        const SizedBox(width: 12),
                        const Text('ملاحظات', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      ]),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _noteController,
                        decoration: const InputDecoration(hintText: 'أي ملاحظات للطلب (اختياري)', border: OutlineInputBorder(), isDense: true),
                        maxLines: 2,
                      ),
                    ]),
                  ),
                ),
                const SizedBox(height: 12),

                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: Colors.teal.shade50, borderRadius: BorderRadius.circular(8)),
                          child: const Icon(Icons.receipt, color: Colors.teal, size: 20)),
                        const SizedBox(width: 12),
                        const Text('ملخص الطلب', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      ]),
                      const Divider(height: 20),
                      _summaryRow('المجموع الفرعي', '${subtotal.toStringAsFixed(2)} ج.م'),
                      if (_taxPercentage > 0) ...[const SizedBox(height: 8), _summaryRow('الضريبة ($_taxPercentage%)', '${tax.toStringAsFixed(2)} ج.م')],
                      const SizedBox(height: 8),
                      _summaryRow('رسوم التوصيل', _deliveryFee > 0 ? '${_deliveryFee.toStringAsFixed(2)} ج.م' : 'مجاناً'),
                      if (_discountAmount > 0) ...[const SizedBox(height: 8), _summaryRow('الخصم', '-${_discountAmount.toStringAsFixed(2)} ج.م', valueColor: Colors.red)],
                      const Divider(height: 20),
                      _summaryRow('الإجمالي', '${total.toStringAsFixed(2)} ج.م', isTotal: true, valueColor: Colors.green.shade700),
                    ]),
                  ),
                ),
                const SizedBox(height: 12),

                Row(children: [
                  SizedBox(
                    height: 24, width: 24,
                    child: Checkbox(
                      value: _agreedToTerms,
                      onChanged: (v) => setState(() => _agreedToTerms = v ?? false),
                      activeColor: Colors.green,
                      materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(child: Text.rich(TextSpan(
                    text: 'أوافق على ', style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                    children: [
                      TextSpan(text: 'الشروط والأحكام', style: TextStyle(color: Colors.green.shade700, fontWeight: FontWeight.w600)),
                      TextSpan(text: ' وسياسة الإرجاع'),
                    ],
                  ))),
                ]),
                const SizedBox(height: 8),
                Row(children: [
                  SizedBox(
                    height: 24, width: 24,
                    child: Checkbox(
                      value: _requestInvoice,
                      onChanged: (v) => setState(() => _requestInvoice = v ?? false),
                      activeColor: Colors.green,
                      materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(child: Text.rich(TextSpan(
                    text: 'طلب فاتورة ', style: TextStyle(fontSize: 12, color: Colors.grey.shade700, fontWeight: FontWeight.w600),
                  ))),
                ]),
                const SizedBox(height: 100),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildPaymentTile((String, String, IconData) m) {
    if (m.$1 == 'WALLET') {
      return Column(
        children: [
          RadioListTile<String>(
            contentPadding: EdgeInsets.zero,
            title: Text(m.$2, style: const TextStyle(fontSize: 14)),
            secondary: Icon(m.$3, color: Colors.green.shade600, size: 22),
            dense: true,
            value: m.$1,
            groupValue: _paymentMethod,
            onChanged: (v) {
              setState(() => _paymentMethod = v!);
              if (v == 'WALLET') _loadWallet();
            },
            activeColor: Colors.green,
          ),
          if (_paymentMethod == 'WALLET')
            Padding(
              padding: const EdgeInsets.only(right: 36, bottom: 4),
              child: _loadingWallet
                ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                : _walletBalance != null
                  ? Row(children: [
                      Icon(Icons.account_balance_wallet, size: 14, color: Colors.grey.shade600),
                      const SizedBox(width: 4),
                      Text(
                        'رصيد المحفظة: ${_walletBalance!.toStringAsFixed(2)} ج.م',
                        style: TextStyle(fontSize: 12, color: _walletBalance! >= 0 ? Colors.grey.shade700 : Colors.red),
                      ),
                    ])
                  : const SizedBox.shrink(),
            ),
        ],
      );
    }
    return RadioListTile<String>(
      contentPadding: EdgeInsets.zero,
      title: Text(m.$2, style: const TextStyle(fontSize: 14)),
      secondary: Icon(m.$3, color: Colors.green.shade600, size: 22),
      dense: true,
      value: m.$1,
      groupValue: _paymentMethod,
      onChanged: (v) => setState(() => _paymentMethod = v!),
      activeColor: Colors.green,
    );
  }

  Widget _summaryRow(String label, String value, {bool isTotal = false, Color? valueColor}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(fontSize: isTotal ? 16 : 14, fontWeight: isTotal ? FontWeight.bold : FontWeight.normal, color: Colors.grey.shade700)),
        Text(value, style: TextStyle(fontSize: isTotal ? 17 : 14, fontWeight: FontWeight.bold, color: valueColor ?? Colors.grey.shade900)),
      ],
    );
  }
}

class OrderSuccessScreen extends StatelessWidget {
  final String orderNumber;
  final double total;

  const OrderSuccessScreen({super.key, required this.orderNumber, required this.total});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('تم الطلب بنجاح'), centerTitle: true),
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(32),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: Colors.green.shade50,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(Icons.check_circle, size: 64, color: Colors.green.shade700),
                ),
                const SizedBox(height: 24),
                const Text('تم إنشاء الطلب بنجاح', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                const SizedBox(height: 12),
                Text('شكراً لثقتك بنا! سيتم تجهيز طلبك بأسرع وقت.', style: TextStyle(fontSize: 14, color: Colors.grey.shade600), textAlign: TextAlign.center),
                const SizedBox(height: 24),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.green.shade50,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Column(children: [
                    _infoRow('رقم الطلب', '#$orderNumber'),
                    const SizedBox(height: 8),
                    _infoRow('الإجمالي', '${total.toStringAsFixed(2)} ج.م'),
                  ]),
                ),
                const SizedBox(height: 32),
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: ElevatedButton.icon(
                    onPressed: () => Navigator.of(context).pushNamedAndRemoveUntil('/orders', (_) => false),
                    icon: const Icon(Icons.receipt_long),
                    label: const Text('عرض الطلبات', style: TextStyle(fontSize: 16)),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.green.shade700,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: OutlinedButton.icon(
                    onPressed: () => Navigator.of(context).pushNamedAndRemoveUntil('/home', (_) => false),
                    icon: const Icon(Icons.shopping_bag_outlined),
                    label: const Text('متابعة التسوق', style: TextStyle(fontSize: 16)),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Colors.green.shade700,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      side: BorderSide(color: Colors.green.shade300),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _infoRow(String label, String value) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(fontSize: 14, color: Colors.grey.shade600)),
        Text(value, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
      ],
    );
  }
}

final _cartProvider = FutureProvider.autoDispose<({Cart cart, double subtotal, int itemCount})>((ref) {
  return ref.watch(cartServiceProvider).getCart();
});

final _addressesProvider = FutureProvider.autoDispose<List<Address>>((ref) {
  return AddressService(ref.watch(apiClientProvider)).getAddresses();
});
