import 'package:flutter/material.dart';
import 'package:core_package/core_package.dart';
import 'package:shared_preferences/shared_preferences.dart';

class LocaleHelper {
  static Future<void> init() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final code = prefs.getString('locale') ?? 'ar';
      AppLocale.fromCode(code);
    } catch (_) {}
  }

  static Future<void> setLocale(String languageCode) async {
    if (languageCode != 'ar' && languageCode != 'en') return;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('locale', languageCode);
    } catch (_) {}
  }

  static Future<String> getSavedLocale() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      return prefs.getString('locale') ?? 'ar';
    } catch (_) {
      return 'ar';
    }
  }
}

class AppLocalizations {
  final Locale locale;

  const AppLocalizations(this.locale);

  bool get isArabic => locale.languageCode == 'ar';

  static AppLocalizations of(BuildContext context) {
    return AppLocalizations(Localizations.localeOf(context));
  }

  String _t(String ar, String en) => isArabic ? ar : en;

  String get appTitle => _t('ماركت الزعيم', 'Market Al Zaeem');
  String get home => _t('الرئيسية', 'Home');
  String get categories => _t('التصنيفات', 'Categories');
  String get orders => _t('طلباتي', 'My Orders');
  String get myOrders => _t('طلباتي', 'My Orders');
  String get cart => _t('السلة', 'Cart');
  String get profile => _t('حسابي', 'Profile');
  String get settings => _t('الإعدادات', 'Settings');
  String get editProfile => _t('تعديل الملف الشخصي', 'Edit Profile');
  String get changePassword => _t('تغيير كلمة المرور', 'Change Password');
  String get addresses => _t('عناويني', 'My Addresses');
  String get notifications => _t('الإشعارات', 'Notifications');
  String get language => _t('اللغة', 'Language');
  String get arabic => _t('العربية', 'Arabic');
  String get english => _t('الإنجليزية', 'English');
  String get enabled => _t('مفعل', 'Enabled');
  String get disabled => _t('غير مفعل', 'Disabled');
  String get search => _t('بحث...', 'Search...');
  String get products => _t('المنتجات', 'Products');
  String get noProducts => _t('لا توجد منتجات', 'No Products');
  String get addToCart => _t('أضف للسلة', 'Add to Cart');
  String get outOfStock => _t('غير متوفر', 'Out of Stock');
  String get description => _t('الوصف', 'Description');
  String get noDescription => _t('لا يوجد وصف', 'No Description');
  String get reviews => _t('التقييمات', 'Reviews');
  String get addReview => _t('أضف تقييم', 'Add Review');
  String get noReviews => _t('لا توجد تقييمات', 'No Reviews');
  String get rating => _t('التقييم', 'Rating');
  String get comment => _t('التعليق', 'Comment');
  String get submit => _t('إرسال', 'Submit');
  String get cancel => _t('إلغاء', 'Cancel');
  String get save => _t('حفظ', 'Save');
  String get delete => _t('حذف', 'Delete');
  String get confirmDelete => _t('تأكيد الحذف', 'Confirm Delete');
  String get areYouSure => _t('هل أنت متأكد؟', 'Are you sure?');
  String get undo => _t('تراجع', 'Undo');
  String get itemDeleted => _t('تم الحذف', 'Deleted');
  String get deletedWithUndo => _t('تم الحذف. تراجع?', 'Deleted. Undo?');
  String get currentPassword => _t('كلمة المرور الحالية', 'Current Password');
  String get newPassword => _t('كلمة المرور الجديدة', 'New Password');
  String get confirmPassword => _t('تأكيد كلمة المرور', 'Confirm Password');
  String get passwordRequired => _t('كلمة المرور مطلوبة', 'Password is required');
  String get passwordMinLength => _t('يجب أن تكون 8 أحرف على الأقل', 'Must be at least 8 characters');
  String get passwordsNotMatch => _t('كلمتا المرور غير متطابقتين', 'Passwords do not match');
  String get passwordChanged => _t('تم تغيير كلمة المرور بنجاح', 'Password changed successfully');
  String get passwordChangeFailed => _t('فشل تغيير كلمة المرور', 'Failed to change password');
  String get activeOrders => _t('النشطة', 'Active');
  String get pastOrders => _t('السابقة', 'History');
  String get noOrders => _t('لا توجد طلبات', 'No Orders');
  String get orderUpdated => _t('تم تحديث حالة الطلب', 'Order status updated');
  String get errorLoading => _t('حدث خطأ', 'An error occurred');
  String get retry => _t('إعادة المحاولة', 'Retry');
  String get noConnection => _t('تحقق من الاتصال بالإنترنت', 'Check your internet connection');
  String get variant => _t('المواصفات', 'Variant');
  String get selectVariant => _t('اختر المواصفات', 'Select variant');
  String get egyptianPound => _t('ج.م', 'EGP');
  String get wallet => _t('المحفظة', 'Wallet');
  String get favorites => _t('المفضلة', 'Favorites');
  String get support => _t('الدعم الفني', 'Support');
  String get logout => _t('تسجيل الخروج', 'Logout');
  String get login => _t('تسجيل الدخول', 'Login');
  String get register => _t('إنشاء حساب', 'Register');
  String get success => _t('تم بنجاح', 'Success');
  String get noData => _t('لا توجد بيانات', 'No Data');
  String get edit => _t('تعديل', 'Edit');
  String get add => _t('إضافة', 'Add');
  String get name => _t('الاسم', 'Name');
  String get email => _t('البريد الإلكتروني', 'Email');
  String get phone => _t('رقم الهاتف', 'Phone');
  String get address => _t('العنوان', 'Address');
  String get defaultAddress => _t('عنوان افتراضي', 'Default Address');
  String get addAddress => _t('إضافة عنوان', 'Add Address');
  String get editAddress => _t('تعديل عنوان', 'Edit Address');
  String get fullAddress => _t('العنوان الكامل', 'Full Address');
  String get city => _t('المدينة', 'City');
  String get area => _t('المنطقة', 'Area');
  String get deleteAddress => _t('حذف العنوان', 'Delete Address');
  String get confirmDeleteAddress => _t('هل أنت متأكد من حذف هذا العنوان؟', 'Are you sure you want to delete this address?');
  String get orderNumber => _t('رقم الطلب', 'Order Number');
  String get total => _t('الإجمالي', 'Total');
  String get subtotal => _t('المجموع الفرعي', 'Subtotal');
  String get deliveryFee => _t('رسوم التوصيل', 'Delivery Fee');
  String get discount => _t('الخصم', 'Discount');
  String get paymentMethod => _t('طريقة الدفع', 'Payment Method');
  String get status => _t('الحالة', 'Status');
  String get cashOnDelivery => _t('الدفع عند الاستلام', 'Cash on Delivery');
  String get orderDetails => _t('تفاصيل الطلب', 'Order Details');
  String get cancelOrder => _t('إلغاء الطلب', 'Cancel Order');
  String get reorder => _t('إعادة الطلب', 'Reorder');
  String get cancelConfirm => _t('هل أنت متأكد من إلغاء هذا الطلب؟', 'Are you sure you want to cancel this order?');
  String get orderCancelled => _t('تم إلغاء الطلب', 'Order Cancelled');
  String get orderPlaced => _t('تم إنشاء الطلب بنجاح', 'Order Placed Successfully');
  String get continueShopping => _t('متابعة التسوق', 'Continue Shopping');
  String get viewOrders => _t('عرض الطلبات', 'View Orders');
  String get clearCache => _t('مسح الذاكرة المؤقتة', 'Clear Cache');
  String get cacheCleared => _t('تم مسح الذاكرة المؤقتة', 'Cache cleared');
  String get aboutApp => _t('حول التطبيق', 'About App');
  String get version => _t('الإصدار', 'Version');
  String get licenses => _t('التراخيص', 'Licenses');
  String get terms => _t('الشروط والأحكام', 'Terms & Conditions');
  String get returnPolicy => _t('سياسة الإرجاع', 'Return Policy');
  String get noDescriptionAvailable => _t('لا يوجد وصف', 'No Description');
  String get reviewSubmitted => _t('تم إرسال تقييمك بنجاح', 'Your review has been submitted');
  String get reviewFailed => _t('فشل إرسال التقييم', 'Failed to submit review');
  String get variantSelected => _t('تم اختيار المواصفات', 'Variant selected');
  String get priceUpdated => _t('تم تحديث السعر', 'Price updated');
  String get addedToCart => _t('تمت الإضافة للسلة', 'Added to cart');
  String get failedToAdd => _t('فشل الإضافة للسلة', 'Failed to add to cart');
  String get writtenBy => _t('بواسطة', 'by');
  String get averageRating => _t('متوسط التقييم', 'Average Rating');
  String get outOf5 => _t('من 5', 'out of 5');
  String get star => _t('نجمة', 'Star');
  String get stars => _t('نجوم', 'Stars');
  String get update => _t('تحديث', 'Update');
  String get profileUpdated => _t('تم التحديث', 'Profile updated');
  String get profileLoadFailed => _t('فشل تحميل الملف الشخصي', 'Failed to load profile');
  String get yearsOld => _t('سنة', 'years');
  String get daysAgo => _t('أيام مضت', 'days ago');
  String get hoursAgo => _t('ساعات مضت', 'hours ago');
  String get minutesAgo => _t('دقائق مضت', 'minutes ago');
  String get justNow => _t('الآن', 'Just now');
  String get myReviews => _t('تقييماتي', 'My Reviews');
  String get productDetails => _t('تفاصيل المنتج', 'Product Details');
}
