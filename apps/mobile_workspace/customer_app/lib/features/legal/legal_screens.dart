import 'package:flutter/material.dart';

class TermsScreen extends StatelessWidget {
  const TermsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('الشروط والأحكام'), centerTitle: true),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('الشروط والأحكام', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              _section('1. مقدمة',
                  'باستخدامك لتطبيق ماركت الزعيم، فإنك توافق على الالتزام بهذه الشروط والأحكام. إذا كنت لا توافق على أي جزء من هذه الشروط، يرجى عدم استخدام التطبيق.'),
              _section('2. الحساب والتسجيل',
                  'يجب عليك إنشاء حساب لاستخدام خدماتنا. أنت مسؤول عن الحفاظ على سرية معلومات حسابك وكلمة المرور. يجب أن تكون معلومات التسجيل دقيقة وكاملة ومحدثة.'),
              _section('3. الطلبات والدفع',
                  'عند تقديم طلب، فإنك تقدم عرضاً لشراء المنتجات. نحتفظ بالحق في رفض أو إلغاء أي طلب. الأسعار قابلة للتغيير دون إشعار مسبق. الدفع يتم وفقاً لطرق الدفع المتاحة في التطبيق.'),
              _section('4. التوصيل',
                  'نحن نسعى لتوصيل الطلبات في الوقت المحدد، ولكن قد تتأثر أوقات التوصيل بظروف خارجة عن إرادتنا. أنت مسؤول عن توفير عنوان توصيل صحيح.'),
              _section('5. الإرجاع والاستبدال',
                  'يمكن إرجاع المنتجات خلال 24 ساعة من الاستلام بشرط أن تكون في حالتها الأصلية. بعض المنتجات لا تقبل الإرجاع لأسباب صحية.'),
              _section('6. سياسة الخصوصية',
                  'نحن نحترم خصوصيتك ونتعامل مع معلوماتك الشخصية وفقاً لسياسة الخصوصية الخاصة بنا. باستخدام التطبيق، فإنك توافق على جمع واستخدام معلوماتك وفقاً لهذه السياسة.'),
              _section('7. الملكية الفكرية',
                  'جميع المحتويات في التطبيق بما في ذلك العلامات التجارية والصور والنصوص هي ملك لماركت الزعيم ولا يجوز استخدامها دون إذن.'),
              _section('8. التعديلات',
                  'نحتفظ بالحق في تعديل هذه الشروط والأحكام في أي وقت. سنقوم بإشعارك بالتغييرات عبر التطبيق. استمرار استخدامك للتطبيق بعد التعديل يعني موافقتك على الشروط المعدلة.'),
              _section('9. التواصل',
                  'للاستفسارات والدعم، يمكنك التواصل معنا عبر: دعم فني - واتساب - بريد إلكتروني'),
              const SizedBox(height: 24),
              Text('آخر تحديث: يناير 2026', style: TextStyle(color: Colors.grey.shade500, fontSize: 12)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _section(String title, String body) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const SizedBox(height: 6),
          Text(body, style: const TextStyle(fontSize: 14, height: 1.6, color: Colors.grey)),
        ],
      ),
    );
  }
}

class ReturnPolicyScreen extends StatelessWidget {
  const ReturnPolicyScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('سياسة الإرجاع'), centerTitle: true),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('سياسة الإرجاع والاستبدال', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              _section('مدة الإرجاع',
                  'يحق للعميل إرجاع المنتجات خلال 24 ساعة من تاريخ الاستلام. يتم احتساب المدة من وقت تسليم الطلب.'),
              _section('شروط الإرجاع',
                  '• أن يكون المنتج في حالته الأصلية\n• أن يكون المنتج غير مستخدم\n• أن تكون العبوة الأصلية سليمة\n• وجود فاتورة الشراء'),
              _section('المنتجات غير القابلة للإرجاع',
                  '• المنتجات الغذائية المفتوحة\n• المنتجات الصحية والشخصية\n• المنتجات المخصصة حسب الطلب\n• الكمامات ومستلزمات الحماية'),
              _section('آلية الإرجاع',
                  '1. التواصل مع خدمة العملاء خلال 24 ساعة\n2. تقديم صورة الفاتورة\n3. توضيح سبب الإرجاع\n4. انتظار تأكيد فريق الدعم'),
              _section('استرداد المبلغ',
                  '• يتم استرداد المبلغ خلال 7-14 يوم عمل\n• المبلغ يسترد عبر نفس وسيلة الدفع\n• رسوم التوصيل غير قابلة للاسترداد\n• في حالة تلف المنتج بسبب العميل، لا يتم الاسترداد'),
              _section('الاستبدال',
                  'يمكن استبدال المنتج بنفس القيمة أو بقيمة أعلى مع دفع الفرق. يتوفر الاستبدال للمنتجات ذات العيوب المصنعية فقط.'),
              _section('الإلغاء',
                  'يمكن إلغاء الطلب قبل الشحن. بعد الشحن، يتم تطبيق سياسة الإرجاع العادية.'),
              const SizedBox(height: 24),
              Text('آخر تحديث: يناير 2026', style: TextStyle(color: Colors.grey.shade500, fontSize: 12)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _section(String title, String body) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const SizedBox(height: 6),
          Text(body, style: const TextStyle(fontSize: 14, height: 1.6, color: Colors.grey)),
        ],
      ),
    );
  }
}
