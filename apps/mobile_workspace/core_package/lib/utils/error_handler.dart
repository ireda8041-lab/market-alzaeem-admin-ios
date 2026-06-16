import 'dart:io';
import 'dart:async';

class AppErrorHandler {
  static String getMessage(dynamic error) {
    if (error is SocketException) {
      return 'تحقق من الاتصال بالإنترنت';
    }
    if (error is TimeoutException) {
      return 'انتهت مهلة الاتصال، حاول مرة أخرى';
    }
    if (error is FormatException) {
      return 'خطأ في صيغة البيانات المستلمة';
    }
    final msg = error.toString();
    if (msg.contains('TimeoutException') || msg.contains('timeout')) {
      return 'انتهت مهلة الاتصال، حاول مرة أخرى';
    }
    if (msg.contains('Unauthorized') || msg.contains('unauthorized')) {
      return 'يرجى تسجيل الدخول أولاً';
    }
    if (msg.contains('not found') || msg.contains('NotFoundException')) {
      return 'البيانات المطلوبة غير موجودة';
    }
    if (msg.contains('ServerException') || msg.contains('Internal Server Error') || msg.contains('500')) {
      return 'خطأ في الخادم، حاول مرة أخرى لاحقاً';
    }
    return 'حدث خطأ غير متوقع، حاول مرة أخرى';
  }

  static String getMessageWithFallback(dynamic error, String fallback) {
    final msg = getMessage(error);
    return msg == 'حدث خطأ غير متوقع، حاول مرة أخرى' ? fallback : msg;
  }
}
