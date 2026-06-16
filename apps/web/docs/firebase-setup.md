# دليل إعداد Firebase — سوق الزعيم

> **الهدف**: تشغيل الإشعارات الفورية (Push Notifications) في تطبيق سوق الزعيم
  
> **المدة المتوقعة**: 20-30 دقيقة

---

## 📋 المحتويات

1. [إنشاء مشروع Firebase](#1-إنشاء-مشروع-firebase)
2. [تفعيل Firestore (إن لزم)](#2-تفعيل-firestore-إن-لزم)
3. [إنشاء Service Account وإضافة المفاتيح](#3-إنشاء-service-account-وإضافة-المفاتيح)
4. [إعداد FCM (Firebase Cloud Messaging)](#4-إعداد-fcm)
5. [إضافة تطبيق Android](#5-إضافة-تطبيق-android)
6. [إضافة تطبيق iOS](#6-إضافة-تطبيق-ios)
7. [وضع google-services.json و GoogleService-Info.plist](#7-وضع-ملفات-الإعدادات)
8. [اختبار الإشعارات](#8-اختبار-الإشعارات)
9. [حل المشكلات الشائعة](#9-حل-المشكلات-الشائعة)
10. [أكواد HTTP ومعانيها](#10-أكواد-http-المتوقعة)

---

## 1. إنشاء مشروع Firebase

1. **افتح** [console.firebase.google.com](https://console.firebase.google.com/) في المتصفح
2. **سجل الدخول** بحساب Google الخاص بك (يُفضل حساب العمل أو حساب المطور)
3. **اضغط** على "Create a project" (أو "إضافة مشروع")
4. **أدخل اسم المشروع**: `Market Al Zaeem` (أو أي اسم تختاره)
   - *ملاحظة:* الاسم الداخلي (Project ID) سيكون آلياً مثل `market-alzaeem` أو `market-alzaeem-abc12`
   - **احتفظ بهذا الاسم** — ستحتاجه لاحقاً

   > **صورة توضيحية**: شاشة إنشاء مشروع Firebase — حقل اسم المشروع وزر "Continue"

5. **فعّل Google Analytics** (اختياري — يمكنك تعطيله إذا كنت لا تحتاجه)
   - إذا فعّلته، اختر حساب Analytics موجود أو أنشئ حساباً جديداً
6. **اضغط** "Create project" وانتظر حتى ينتهي الإنشاء (يأخذ عادة 10-30 ثانية)

   > **صورة توضيحية**: شاشة "Your project is ready" مع زر "Continue"

---

## 2. تفعيل Firestore (إن لزم)

> ⚠️ **ملاحظة**: مشروع سوق الزعيم يستخدم **PostgreSQL** (وليس Firestore) لتخزين البيانات.
> Firebase يُستخدم فقط لـ Cloud Messaging (الإشعارات).
>
> **إذا احتجت لتخزين الصور أو الملفات** مستقبلاً، فيمكنك استخدام Firebase Storage.

**لتفعيل Firestore للتجارب فقط:**

1. من الشريط الجانبي الأيسر → **Firestore Database**
2. اضغط "Create database"

   > **صورة توضيحية**: صفحة Firestore Database مع زر "Create database"

3. اختر وضع:
   - **Test mode** (للاختبار — يسمح بالقراءة والكتابة للجميع لمدة 30 يوماً)
   - **Production mode** (للإنتاج — يمنع الوصول نهائياً حتى تكتب قواعد أمان)
4. اختر الموقع: `us-central` (أو أي منطقة قريبة منك)
5. اضغط "Enable"

---

## 3. إنشاء Service Account وإضافة المفاتيح

> هذه هي **الخطوة الأهم** — بدونها لن تعمل الإشعارات على السيرفر.

1. من **الشريط الجانبي الأيسر** ← أيقونة الترس ⚙️ ← **Project Settings**

   > **صورة توضيحية**: أيقونة الترس في الشريط الجانبي مع قائمة منسدلة تظهر "Project settings"

2. اختَر التاب **Service Accounts**

   > **صورة توضيحية**: صفحة Project settings مع التاب "Service Accounts" محدداً

3. **تأكد أن** `Firebase Admin SDK` هو المُحدّد (يكون افتراضياً)

4. اضغط على **"Generate New Private Key"**

   > **صورة توضيحية**: زر "Generate New Private Key" باللون البرتقالي

5. سيظهر تحذير — اضغط "Generate key"

   > **صورة توضيحية**: التحذير الذي يظهر "You are about to generate a new private key..."

6. **سيتم تحميل ملف JSON** تلقائياً — اسمه مثل `market-alzaeem-firebase-adminsdk-xxxxx.json`
   - ⚠️ **هذا الملف سري جداً** — لا تشاركه مع أحد، لا ترفعه على GitHub!
   - أضفه إلى `.gitignore` فوراً
   - احتفظ بنسخة آمنة في مدير كلمات السر

7. **افتح الملف المحمّل** — سترى محتوى مثل هذا:

```json
{
  "type": "service_account",
  "project_id": "market-alzaeem-abc12",
  "private_key_id": "a1b2c3d4e5f6...",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC8...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@market-alzaeem-abc12.iam.gserviceaccount.com",
  "client_id": "123456789012345678901",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-xxxxx%40market-alzaeem-abc12.iam.gserviceaccount.com"
}
```

### إضافة المفاتيح إلى `.env`

عدّل ملف `apps/web/.env` بهذه القيم:

| المتغير | القيمة من JSON |
|---------|----------------|
| `FIREBASE_PROJECT_ID` | `project_id` |
| `FIREBASE_CLIENT_EMAIL` | `client_email` |
| `FIREBASE_PRIVATE_KEY` | `private_key` (كامل القيمة كما هي) |

**⚠️ مهم جداً: كيفية كتابة FIREBASE_PRIVATE_KEY**

في ملف JSON، `private_key` تكون بهذا الشكل:
```
"private_key": "-----BEGIN PRIVATE KEY-----\nMIIEv...\n-----END PRIVATE KEY-----\n"
```

في `.env`، اكتبها **بنفس الطريقة** — مع `\n` كحروف وليس كأسطر جديدة:

```bash
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC8...\n-----END PRIVATE KEY-----\n"
```

> ✅ **صح**: المفتاح في سطر واحد مع `\n` بين الكلمات  
> ❌ **خطأ**: المفتاح موزع على عدة أسطر  
> ❌ **خطأ**: وضع المفتاح بين علامتي اقتباس مفردة `'...'`

**يمكنك استخدام سكريبت المساعدة لتجنب الأخطاء:**
```bash
cd apps/web
node scripts/generate-firebase-keys.js
```

---

## 4. إعداد FCM

1. من الشريط الجانبي ← **Cloud Messaging**

   > **صورة توضيحية**: قائمة Firebase مع "Cloud Messaging" محدّداً

2. اذهب إلى التاب **Web Push certificates**

   > **صورة توضيحية**: صفحة Cloud Messaging مع التاب "Web Push certificates"

3. اضغط **"Generate key"** إذا لم يكن هناك مفتاح موجود
   - هذا المفتاح (VAPID Key) يُستخدم لإرسال الإشعارات للمتصفحات

4. **انسخ المفتاح** وأضفه إلى `.env`:
   ```bash
   NEXT_PUBLIC_FCM_VAPID_KEY="BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB"
   ```

5. من نفس الصفحة، تأكد من تفعيل **Cloud Messaging API** (مفعل افتراضياً)
   - إذا وجدت "Legacy" API، يمكنك تجاهله — الـ SDK الجديد يستخدم API مختلف

---

## 5. إضافة تطبيق Android

> هذا مطلوب لإرسال الإشعارات لتطبيق **customer_app** (للكلاب و iOS) و **admin_app** (للمديرين).

### customer_app (تطبيق العميل)

1. من **Project Overview** ← أيقونة **Android** (أو "+ Add app" ← "Android")

   > **صورة توضيحية**: صفحة Project overview مع زر "+ Add app"

2. **Package name**: افتح ملف `apps/mobile_workspace/customer_app/android/app/build.gradle.kts`
   - ابحث عن `namespace` — مثلاً: `com.marketalzaeem.customer`
   - أدخله في حقل **Android package name**

3. **App nickname** (اختياري): `Market Al Zaeem Customer`

4. **Debug signing certificate** (اختياري — اتركه فارغاً للمرحلة الأولى)

5. اضغط "Register app"

   > **صورة توضيحية**: شاشة تسجيل تطبيق Android مع الحقول مملوءة

6. **حمّل ملف `google-services.json`** — سيتم تحميله تلقائياً

   > **صورة توضيحية**: خطوة تنزيل google-services.json

7. اذهب للخطوة رقم **7** لوضع الملف في المكان الصحيح

8. اضغط "Next" و "Continue to console" — **لا تتبع** التعليمات التي تطلب إضافات Gradle
   (لأننا نستخدم Flutter وليس Android Native — Flutter يتولى هذه الخطوات بنفسه)

### admin_app (تطبيق الإدارة)

كرر نفس الخطوات ولكن مع:

| الحقل | القيمة |
|-------|--------|
| Android package name | `com.marketalzaeem.admin` (أو الاسم الموجود في `android/app/build.gradle.kts`) |
| App nickname | `Market Al Zaeem Admin` |

**⚠️ مهم**: كل تطبيق يحتاج **google-services.json** خاص به — لا تستخدم نفس الملف لكليهما.

---

## 6. إضافة تطبيق iOS

> هذا مطلوب فقط لتطبيق **customer_app** (تطبيق العميل).
> تطبيق admin_app لا يحتاج iOS حالياً.

1. من **Project Overview** ← أيقونة **iOS** (أو "+ Add app" ← "iOS")

   > **صورة توضيحية**: زر إضافة تطبيق iOS

2. **iOS Bundle ID**: استخدم معرف الحزمة الموجود في مشروع Flutter
   - مثلاً: `com.marketalzaeem.customer` أو `com.marketalzaeem.customerApp`
   - يمكنك إيجاده في `apps/mobile_workspace/customer_app/ios/Runner.xcodeproj`

3. **App nickname**: `Market Al Zaeem Customer iOS`

4. **App Store ID**: اتركه فارغاً (يُملأ عند النشر)

5. **Team ID**: اتركه فارغاً (يُملأ من حساب Apple Developer)

6. اضغط "Register app"

   > **صورة توضيحية**: شاشة تسجيل تطبيق iOS

7. **حمّل ملف `GoogleService-Info.plist`** — سيتم تحميله تلقائياً

   > **صورة توضيحية**: خطوة تنزيل GoogleService-Info.plist

8. اذهب للخطوة رقم **7** لوضع الملف في المكان الصحيح

9. اضغط "Next" و "Continue to console"

---

## 7. وضع ملفات الإعدادات

### google-services.json (Android)

ضع كل ملف في المكان الصحيح:

| التطبيق | المسار |
|---------|--------|
| customer_app | `apps/mobile_workspace/customer_app/android/app/google-services.json` |
| admin_app | `apps/mobile_workspace/admin_app/android/app/google-services.json` |

> إذا لم يكن المجلد `android/app` موجوداً لتطبيق admin_app، شغّل `flutter create .` داخل مجلد admin_app أولاً.

### GoogleService-Info.plist (iOS)

| التطبيق | المسار |
|---------|--------|
| customer_app | `apps/mobile_workspace/customer_app/ios/Runner/GoogleService-Info.plist` |

### تأكد من إضافتهم في `.gitignore`

افتح `.gitignore` في جذر المشروع وتأكد من وجود:
```gitignore
# Firebase credentials
**/google-services.json
**/GoogleService-Info.plist
**/service-account*.json
```

---

## 8. اختبار الإشعارات

### 8.1 اختبار من السيرفر (API)

```bash
cd apps/web

# 1. تأكد أن Firebase معرف في .env
cat .env | grep FIREBASE

# 2. شغّل سكريبت الاختبار
bash scripts/test-notification.sh

# 3. أو اختبر API مباشرة
curl -X POST http://localhost:3000/api/admin/notifications \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "title": "🔥 اختبار",
    "body": "رسالة اختبار من لوحة الإدارة",
    "type": "ORDER_CREATED"
  }'
```

### 8.2 اختبار من Firebase Console

1. اذهب إلى **Cloud Messaging** ← **Send your first message**

   > **صورة توضيحية**: صفحة Cloud Messaging مع زر "Send your first message"

2. **أدخل**:
   - عنوان: `اختبار`
   - نص: `هذه رسالة اختبار`
3. اضغط **"Send test message"**

   > **صورة توضيحية**: شاشة إرسال رسالة اختبار

4. **أدخل FCM token** لأحد الأجهزة
   - يمكنك الحصول على التوكن من log التطبيق
   - أو من قاعدة البيانات: `SELECT token FROM "FcmToken" LIMIT 1;`

---

## 9. حل المشكلات الشائعة

### المشكلة: "Firebase Admin SDK not configured"

**السبب**: المفاتيح في `.env` غير صحيحة أو ناقصة.

**الحل**:
```bash
# تحقق من وجود القيم
grep -E '^FIREBASE_(PROJECT_ID|CLIENT_EMAIL|PRIVATE_KEY)=' apps/web/.env

# شغّل سكريبت الإعداد
bash apps/web/scripts/setup-firebase.sh
```

### المشكلة: "Invalid private key format"

**السبب**: الـ private key موزع على عدة أسطر.

**الحل**: استخدم `\\n` بدلاً من الأسطر الجديدة:
- الصح: `"-----BEGIN PRIVATE KEY-----\nMIIEvQ...\n-----END PRIVATE KEY-----\n"`
- الغلط: `"-----BEGIN PRIVATE KEY-----\nMIIEvQ...\n-----END PRIVATE KEY-----\n"` (بدون أسطر جديدة حقيقية)

استخدم سكريبت التوليد (بيحل المشكلة تلقائياً):
```bash
node apps/web/scripts/generate-firebase-keys.js
```

### المشكلة: "Credential implementation provided is null"

**السبب**: قيمة `FIREBASE_PRIVATE_KEY` في `.env` فارغة أو غير صحيحة.

**الحل**: تأكد من أن private key يبدأ بـ `-----BEGIN PRIVATE KEY-----` وينتهي بـ `-----END PRIVATE KEY-----`.

### المشكلة: "Permission denied" عند إرسال الإشعارات

**السبب**: حساب الخدمة ليس لديه صلاحية `cloudmessaging.messages.create`.

**الحل**:
1. اذهب إلى **Google Cloud Console** ← IAM & Admin
2. ابحث عن `firebase-adminsdk` في قائمة الأعضاء
3. تأكد أن لدية دور **Firebase Admin** أو **Firebase Cloud Messaging Admin**

### المشكلة: الإشعارات تظهر في السيرفر ولكن ليس في الجهاز

**السبب**: FCM token قديم أو الجهاز غير مسجل.

**الحل**:
```sql
-- تحقق من وجود توكنات في قاعدة البيانات
SELECT * FROM "FcmToken" WHERE "userId" IS NOT NULL;

-- احذف التوكنات القديمة وأعد تسجيل الجهاز
DELETE FROM "FcmToken" WHERE "updatedAt" < NOW() - INTERVAL '30 days';
```

### المشكلة: الإشعارات لا تظهر في الخلفية (Android)

**السبب**: الإعدادات الافتراضية في Android قد تمنع الإشعارات.

**الحل**:
- اذهب إلى Settings → Apps → Market Al Zaeem → Notifications
- فعّل "Allow notification"
- تأكد من أن قناة الإشعارات "admin_orders_channel" أو "orders" مفعلة

### المشكلة: خطأ "FCM token is not registered"

**السبب**: التطبيق حذف أو أعاد تثبيت وتغير الـ token القديم.

**الحل**: المشروع يتعامل مع هذا تلقائياً (في `firebase.ts` سطر 78). إذا استمرت المشكلة، استخدم:
```sql
UPDATE "FcmToken" SET "updatedAt" = NOW() WHERE "userId" = ?;
```
وأعد تسجيل الجهاز.

### المشكلة: Node.js error on startup بعد إضافة Firebase

**السبب**: القيم في `.env` بها أخطاء تمنع تشغيل التطبيق.

**الحل**:
```bash
# تأكد من صحة تنسيق ملف .env
node -e "
const fs = require('fs');
const env = fs.readFileSync('.env', 'utf-8');
const lines = env.split('\n').filter(l => l.includes('FIREBASE_'));
lines.forEach(l => console.log(l.slice(0, 60) + '...'));
"
```

---

## 10. أكواد HTTP المتوقعة

| الحالة | الكود | المعنى |
|--------|-------|--------|
| ✅ تم الإرسال | `200` | نجاح — أرسلت الإشعارات بنجاح |
| ❌ غير مصرح | `401` | التوكن غير صحيح أو منتهي الصلاحية |
| ❌ ممنوع | `403` | المستخدم ليس لديه صلاحية إرسال إشعارات |
| ❌ خطأ تحقق | `422` | البيانات المدخلة غير صحيحة |
| ❌ خطأ سيرفر | `500` | خطأ داخلي — تحقق من Firebase config |

---

## 🚀 ملخص سريع للخطوات الحرجة

```
1. Firebase Console → Create Project
2. Project Settings → Service Accounts → Generate Key
3. انسخ 3 قيم إلى .env
4. Cloud Messaging → Generate VAPID key
5. Add Android/iOS apps → Download config files
6. ضع google-services.json في android/app/
7. ضع GoogleService-Info.plist في ios/Runner/
8. شغّل test-notification.sh
9. اختبر من API
```

---

> **دعم فني**: إذا واجهت أي مشكلة، تأكد أولاً من أن الـ private key مكتوب بشكل صحيح في `.env`
> (هذه سبب 90% من المشاكل).
>
> توثيق Firebase الرسمي:
> - [Firebase Admin SDK Setup](https://firebase.google.com/docs/admin/setup)
> - [FCM Guide](https://firebase.google.com/docs/cloud-messaging)
> - [FlutterFire Overview](https://firebase.flutter.dev/docs/overview)
