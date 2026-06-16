# دليل نشر مشروع سوق الزعيم — Hostinger VPS

> **Deployment Guide for Market Al Zaeem on Hostinger VPS**

---

## جدول المحتويات

1. [متطلبات النظام](#1-متطلبات-النظام)
2. [الإعداد الأولي للخادم](#2-الإعداد-الأولي-للخادم)
3. [إعداد قاعدة البيانات](#3-إعداد-قاعدة-البيانات)
4. [إعداد المتغيرات البيئية](#4-إعداد-المتغيرات-البيئية)
5. [نشر التطبيق](#5-نشر-التطبيق)
6. [إعداد Nginx](#6-إعداد-nginx)
7. [إعداد SSL مع Certbot](#7-إعداد-ssl-مع-certbot)
8. [إدارة العمليات مع PM2](#8-إدارة-العمليات-مع-pm2)
9. [إعداد رفع الملفات](#9-إعداد-رفع-الملفات)
10. [استراتيجية النسخ الاحتياطي](#10-استراتيجية-النسخ-الاحتياطي)
11. [المراقبة](#11-المراقبة)
12. [استكشاف الأخطاء وإصلاحها](#12-استكشاف-الأخطاء-وإصلاحها)

---

## 1. متطلبات النظام

### الحد الأدنى لمتطلبات Hostinger VPS

| المواصفة | المطلوب |
|---------|---------|
| نظام التشغيل | Ubuntu 22.04 LTS أو أحدث |
| الرامات | 2GB minimum (4GB موصى به) |
| المساحة التخزينية | 40GB SSD |
| المعالج | 2 vCPU cores |
| Node.js | v20 أو v22 (LTS) |
| PostgreSQL | 16 |
| Nginx | أحدث إصدار مستقر |
| PM2 | أحدث إصدار |
| Redis | 7 (اختياري — للتخزين المؤقت) |

### البرامج المطلوب تثبيتها

```bash
# Node.js 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# PostgreSQL 16
sudo apt install -y postgresql postgresql-contrib

# Nginx
sudo apt install -y nginx

# PM2 (global)
sudo npm install -g pm2

# Certbot (Let's Encrypt SSL)
sudo apt install -y certbot python3-certbot-nginx

# Redis (اختياري)
sudo apt install -y redis-server

# أدوات إضافية
sudo apt install -y git ufw
```

---

## 2. الإعداد الأولي للخادم

### 2.1 تحديث النظام وإعداد الجدار الناري

```bash
# تحديث الحزم
sudo apt update && sudo apt upgrade -y

# إعداد UFW (جدار الحماية)
sudo ufw allow 22/tcp        # SSH
sudo ufw allow 80/tcp        # HTTP
sudo ufw allow 443/tcp       # HTTPS
sudo ufw --force enable

# إنشاء مستخدم للنشر (بدلاً من root)
sudo adduser deploy
sudo usermod -aG sudo deploy
```

### 2.2 إنشاء هيكل الدليل

```bash
# دليل التطبيق
sudo mkdir -p /var/www/market-alzaeem
sudo chown -R deploy:deploy /var/www/market-alzaeem

# دليل السجلات
sudo mkdir -p /var/log/pm2
sudo chown -R deploy:deploy /var/log/pm2

# دليل النسخ الاحتياطي
sudo mkdir -p /var/backups/market-alzaeem
sudo chown -R deploy:deploy /var/backups/market-alzaeem

# دليل رفع الملفات
sudo mkdir -p /var/www/market-alzaeem/apps/web/public/uploads
sudo chown -R deploy:deploy /var/www/market-alzaeem/apps/web/public/uploads
```

### 2.3 إعداد Swap (لتحسين الأداء)

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

---

## 3. إعداد قاعدة البيانات

### 3.1 إنشاء قاعدة البيانات والمستخدم

```bash
sudo -u postgres psql
```

ثم داخل psql:

```sql
CREATE USER market_alzaeem_user WITH PASSWORD 'your_strong_password_here';
CREATE DATABASE market_alzaeem;
GRANT ALL PRIVILEGES ON DATABASE market_alzaeem TO market_alzaeem_user;
\c market_alzaeem
GRANT ALL ON ALL TABLES IN SCHEMA public TO market_alzaeem_user;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO market_alzaeem_user;
\q
```

### 3.2 تحسين أداء PostgreSQL

```bash
# تعديل ملف التكوين
sudo nano /etc/postgresql/16/main/postgresql.conf
```

التعديلات الموصى بها:

```ini
# الذاكرة — اضبط حسب حجم VPS
shared_buffers = 512MB          # 25% من الرام
effective_cache_size = 1.5GB    # 75% من الرام
work_mem = 16MB
maintenance_work_mem = 128MB

# الاتصالات
max_connections = 100

# الأداء
random_page_cost = 1.1          # لل SSD
effective_io_concurrency = 200
wal_buffers = 16MB
```

ثم أعد تشغيل PostgreSQL:

```bash
sudo systemctl restart postgresql
```

---

## 4. إعداد المتغيرات البيئية

### 4.1 نسخ ملف المتغيرات

```bash
cd /var/www/market-alzaeem/apps/web
cp .env.example .env
nano .env
```

### 4.2 جميع المتغيرات المطلوبة

```bash
# ============================================
# Market Al Zaeem — Environment Variables
# متغيرات البيئة — املأ جميع القيم قبل التشغيل
# ============================================

# ---------- Database / قاعدة البيانات ----------
DATABASE_URL="postgresql://market_alzaeem_user:your_strong_password_here@localhost:5432/market_alzaeem"

# ---------- JWT / توكن المصادقة ----------
JWT_ACCESS_SECRET="<openssl rand -base64 32>"      # أنشئ قيمة عشوائية
JWT_REFRESH_SECRET="<openssl rand -base64 32>"     # أنشئ قيمة عشوائية مختلفة
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# ---------- App URL / رابط التطبيق ----------
NEXT_PUBLIC_APP_URL="https://marketalzaeem.com"
NEXT_PUBLIC_API_URL="https://marketalzaeem.com/api"

# ---------- Firebase Cloud Messaging / إشعارات فايربيز ----------
# مطلوب للإشعارات اللحظية — اذهب إلى Firebase Console:
#   Project Settings > Service Accounts > Generate New Private Key
FIREBASE_PROJECT_ID="your-firebase-project-id"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nXXXXX\n-----END PRIVATE KEY-----\n"

# ---------- Upload Provider / مزود الرفع ----------
# local = التخزين محلياً على الخادم
# s3    = AWS S3
# r2    = Cloudflare R2
UPLOAD_PROVIDER="local"
UPLOAD_DIR="/var/www/market-alzaeem/apps/web/public/uploads"

# ---------- Cloudflare R2 (S3-compatible) / رفع الملفات للسحابة ----------
R2_ACCOUNT_ID="your-r2-account-id"
R2_ACCESS_KEY_ID="your-r2-access-key"
R2_SECRET_ACCESS_KEY="your-r2-secret-key"
R2_BUCKET_NAME="elzaeem-uploads"
R2_PUBLIC_URL="https://pub-xxxxx.r2.dev"

# ---------- AWS S3 (بديل R2) ----------
AWS_ACCESS_KEY_ID=""
AWS_SECRET_ACCESS_KEY=""
AWS_REGION="auto"
AWS_BUCKET_NAME=""
AWS_ENDPOINT=""

# ---------- Payment Gateway / بوابة الدفع ----------
# اختر إحدى البوابات: tap أو moyasar
TAP_API_KEY=""
TAP_SECRET_KEY=""
TAP_BASE_URL="https://api.tap.company"
TAP_WEBHOOK_SECRET=""
MOYASAR_API_KEY=""
MOYASAR_SECRET_KEY=""
MOYASAR_BASE_URL="https://api.moyasar.com"
MOYASAR_WEBHOOK_SECRET=""

# ---------- SMS Provider / مزود الرسائل (للتحقق والنسيان) ----------
TWILIO_ACCOUNT_SID=""
TWILIO_AUTH_TOKEN=""
TWILIO_PHONE_NUMBER=""
INFOBIP_API_KEY=""
INFOBIP_SENDER="MarketAlZaeem"
INFOBIP_BASE_URL="https://api.infobip.com"

# ---------- Email Provider / مزود البريد (للإشعارات) ----------
RESEND_API_KEY=""
EMAIL_FROM="noreply@marketalzaeem.com"
SMTP_HOST=""
SMTP_PORT="587"
SMTP_USER=""
SMTP_PASS=""

# ---------- Redis ----------
# مطلوب للتخزين المؤقت و BullMQ
REDIS_URL="redis://localhost:6379"

# ---------- Sentry Error Tracking / تتبع الأخطاء ----------
# أنشئ مشروع في https://sentry.io واحصل على DSN
NEXT_PUBLIC_SENTRY_DSN="https://xxxxx@xxxxx.ingest.sentry.io/xxxxx"
SENTRY_ORG="your-org"
SENTRY_PROJECT="market-alzaeem"

# ---------- Google Analytics / تحليلات جوجل ----------
NEXT_PUBLIC_GA_ID="G-XXXXXXXXXX"

# ---------- OpenAI (للميزات المستقبلية) ----------
OPENAI_API_KEY=""

# ---------- Docker ----------
POSTGRES_PASSWORD="your_strong_password_here"

# ---------- Node Environment ----------
NODE_ENV="production"
```

### 4.3 إنشاء المفاتيح العشوائية

```bash
# قم بتشغيل هذه الأوامر لإنشاء مفاتيح آمنة
openssl rand -base64 32   # JWT_ACCESS_SECRET
openssl rand -base64 32   # JWT_REFRESH_SECRET
```

---

## 5. نشر التطبيق

### 5.1 استنساخ المستودع

```bash
cd /var/www/market-alzaeem

# استنساخ المستودع
git clone https://github.com/your-org/market-alzaeem.git .

# أو إذا كان المستودع موجوداً مسبقاً
git fetch origin main
git reset --hard origin/main
```

### 5.2 تثبيت الاعتماديات

```bash
cd /var/www/market-alzaeem/apps/web

# تثبيت الحزم
npm ci

# إنشاء عميل Prisma
npx prisma generate
```

### 5.3 تشغيل التهجيرات (Migrations)

```bash
npx prisma migrate deploy
```

### 5.4 بناء التطبيق

```bash
npm run build
```

### 5.5 التشغيل عبر PM2

```bash
# بدء التطبيق
pm2 start ecosystem.config.json --update-env

# حفظ قائمة العمليات لإعادة التشغيل التلقائي
pm2 save

# تفعيل الإقلاع التلقائي
pm2 startup
```

### 5.6 تشغيل سكريبت النشر الآلي (للتحديثات المستقبلية)

```bash
# نشر عادي
bash /var/www/market-alzaeem/apps/web/scripts/deploy.sh

# نشر بدون سحب من git (إذا كنت تحدث يدوياً)
bash /var/www/market-alzaeem/apps/web/scripts/deploy.sh --no-git
```

---

## 6. إعداد Nginx

### 6.1 نسخ ملف الإعدادات

```bash
# تأكد من وجود المجلد
sudo mkdir -p /etc/nginx/sites-available
sudo mkdir -p /etc/nginx/sites-enabled

# نسخ ملف الإعدادات
sudo cp /var/www/market-alzaeem/apps/web/nginx/market-alzaeem.conf \
  /etc/nginx/sites-available/market-alzaeem

# تفعيل الموقع
sudo ln -sf /etc/nginx/sites-available/market-alzaeem \
  /etc/nginx/sites-enabled/

# اختبار الإعدادات
sudo nginx -t

# إعادة تحميل Nginx
sudo systemctl reload nginx
```

### 6.2 ملف الإعدادات الكامل

راجع الملف: `apps/web/nginx/market-alzaeem.conf`

ملف Nginx يتضمن:

- **تحويل HTTP → HTTPS** تلقائياً
- **عكس الوكيل (Reverse Proxy)** إلى Next.js على port 3000
- **خدمة الملفات الثابتة** للمجلد `/uploads`
- **رؤوس الأمان**: CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy
- **ضغط Gzip** للمحتوى النصي
- **التخزين المؤقت** للأصول الثابتة (static assets) لمدة 365 يوم
- **تحديد معدل الطلبات** (Rate Limiting) لحماية API
- **دعم رفع الملفات الكبيرة** حتى 50MB
- **دعم WebSocket** للميزات اللحظية

### 6.3 نصائح Nginx

- لتحميل ثقيل: زود `worker_processes` إلى `auto` في `/etc/nginx/nginx.conf`
- زود `worker_connections` إلى `1024` أو أكثر
- تأكد من أن DNS للموقع يشير إلى IP الخادم

---

## 7. إعداد SSL مع Certbot

### 7.1 إصدار الشهادة

```bash
# تأكد من أن DNS يشير إلى هذا الخادم أولاً
sudo certbot --nginx -d marketalzaeem.com -d www.marketalzaeem.com
```

### 7.2 التجديد التلقائي

```bash
# اختبر التجديد التلقائي
sudo certbot renew --dry-run

# Certbot يضيف مهمة cron تلقائياً للتجديد
# يمكنك التأكد:
sudo systemctl status certbot.timer
```

### 7.3 إلغاء تفعيل HSTS مؤقتاً

في ملف Nginx، اترك السطر التالي معلقاً في البداية:

```nginx
# add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
```

بعد التأكد من عمل SSL بشكل صحيح لمدة 24 ساعة، قم بإلغاء تعليقه.

---

## 8. إدارة العمليات مع PM2

### 8.1 الأوامر الأساسية

```bash
# عرض الحالة
pm2 status

# عرض السجلات
pm2 logs market-alzaeem
pm2 logs market-alzaeem --lines 100

# مراقبة الأداء
pm2 monit

# إعادة التشغيل
pm2 reload market-alzaeem

# الإيقاف
pm2 stop market-alzaeem

# الحذف من PM2
pm2 delete market-alzaeem
```

### 8.2 ملف الإعدادات (ecosystem.config.json)

```json
{
  "apps": [
    {
      "name": "market-alzaeem",
      "script": "server.js",
      "cwd": "/var/www/market-alzaeem/apps/web",
      "instances": 2,
      "exec_mode": "cluster",
      "env": {
        "NODE_ENV": "production",
        "PORT": 3000
      },
      "watch": false,
      "max_memory_restart": "1G",
      "error_file": "/var/log/pm2/market-alzaeem-error.log",
      "out_file": "/var/log/pm2/market-alzaeem-out.log",
      "log_date_format": "YYYY-MM-DD HH:mm:ss Z",
      "autorestart": true,
      "exp_backoff_restart_delay": 100
    }
  ]
}
```

### 8.3 إعادة تشغيل التطبيق تلقائياً عند الإقلاع

```bash
pm2 startup
pm2 save
```

---

## 9. إعداد رفع الملفات

### 9.1 التخزين المحلي (local)

```bash
# إنشاء مجلد رفع الملفات
sudo mkdir -p /var/www/market-alzaeem/apps/web/public/uploads
sudo chown -R deploy:deploy /var/www/market-alzaeem/apps/web/public/uploads

# أدلة فرعية للتنظيم
mkdir -p /var/www/market-alzaeem/apps/web/public/uploads/products
mkdir -p /var/www/market-alzaeem/apps/web/public/uploads/categories
mkdir -p /var/www/market-alzaeem/apps/web/public/uploads/banners
mkdir -p /var/www/market-alzaeem/apps/web/public/uploads/temp
```

### 9.2 التخزين السحابي (Cloudflare R2) — موصى به للإنتاج

**لماذا R2؟**
- لا توجد رسوم خروج بيانات (exit fees)
- أداء أفضل من التخزين المحلي
- الملفات لا تفقد عند إعادة النشر
- سهولة النسخ الاحتياطي

**الإعداد:**
1. اذهب إلى [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. إنشاء R2 bucket باسم `elzaeem-uploads`
3. إنشاء API Token مع صلاحية读写
4. ضع القيم في `.env`:

```env
UPLOAD_PROVIDER="r2"
R2_ACCOUNT_ID="your-account-id"
R2_ACCESS_KEY_ID="your-access-key"
R2_SECRET_ACCESS_KEY="your-secret-key"
R2_BUCKET_NAME="elzaeem-uploads"
R2_PUBLIC_URL="https://pub-xxxxx.r2.dev"
```

### 9.3 أنواع الملفات المسموحة

| النوع | الامتدادات | الحد الأقصى للحجم |
|-------|-------------|------------------|
| صور | jpg, jpeg, png, webp, avif | 5MB |
| أيقونات | svg (sanitized) | 1MB |
| مستندات | pdf | 10MB |
| أخرى | csv, xlsx | 5MB |

### 9.4 أمان رفع الملفات

- يتم التحقق من نوع الملف (MIME type)
- يتم التحقق من الحجم
- يتم تغيير اسم الملف إلى اسم عشوائي
- لا يُسمح بملفات قابلة للتنفيذ (.exe, .sh, .php)
- يتم فحص ملفات SVG للتأكد من عدم وجود أكواد ضارة

---

## 10. استراتيجية النسخ الاحتياطي

### 10.1 نسخ قاعدة البيانات (تلقائي)

```bash
# إضافة مهمة يومية في crontab (الساعة 2 صباحاً)
crontab -e

# أضف السطر:
0 2 * * * /var/www/market-alzaeem/apps/web/scripts/backup-db.sh
```

سكريبت النسخ الاحتياطي يقوم بـ:
1. تصدير قاعدة البيانات بصيغة compressed custom format
2. تشفير الملف (اختياري)
3. رفع إلى R2/S3 (اختياري)
4. حذف النسخ الأقدم من 7 أيام

### 10.2 استعادة قاعدة البيانات

```bash
# استعادة من نسخة احتياطية
pg_restore -U market_alzaeem_user -d market_alzaeem \
  --clean --if-exists \
  /var/backups/market-alzaeem/market_alzaeem_2025-01-01_02-00-00.dump.gz

# إذا كانت النسخة مشفرة:
gpg --decrypt --batch --passphrase "$KEY" backup.sql.gz.gpg | gunzip | psql -U market_alzaeem_user -d market_alzaeem
```

### 10.3 نسخ الملفات المرفوعة

```bash
# نسخ مجلد الرفع (إذا كان محلياً)
rsync -avz /var/www/market-alzaeem/apps/web/public/uploads/ \
  /var/backups/market-alzaeem/uploads/
```

---

## 11. المراقبة

### 11.1 PM2 Monitoring

```bash
# واجهة المراقبة
pm2 monit

# عرض السجلات
pm2 logs market-alzaeem

# عرض المعلومات
pm2 show market-alzaeem
```

### 11.2 Nginx Logs

```bash
# سجلات الوصول
sudo tail -f /var/log/nginx/market-alzaeem-access.log

# سجلات الأخطاء
sudo tail -f /var/log/nginx/market-alzaeem-error.log
```

### 11.3 مراقبة النظام

```bash
# استخدام الذاكرة
free -h

# استخدام القرص
df -h

# استخدام المعالج
htop

# اتصالات PostgreSQL
sudo -u postgres psql -c "SELECT * FROM pg_stat_activity;"
```

### 11.4 أدوات مراقبة خارجية (موصى بها)

- **UptimeRobot** — مراقبة توفر الموقع مجاناً
- **Sentry** — تتبع الأخطاء (مدمج في المشروع)
- **Google Analytics** — تحليلات الزوار
- **Hostinger Monitoring** — لوحة تحكم الاستضافة

---

## 12. استكشاف الأخطاء وإصلاحها

### 12.1 خطأ 502 Bad Gateway

**السبب**: Nginx لا يستطيع الوصول إلى تطبيق Next.js

**الحل**:
```bash
# تأكد من أن التطبيق يعمل
pm2 status

# تأكد من المنفذ
pm2 show market-alzaeem | grep PORT

# تحقق من السجلات
pm2 logs market-alzaeem --lines 50

# أعد تشغيل التطبيق
pm2 reload market-alzaeem

# تحقق من Nginx
sudo nginx -t
sudo systemctl reload nginx
```

### 12.2 خطأ 429 Too Many Requests

**السبب**: تجاوزت حد الطلبات المسموح به

**الحل**:
- زيادة `rate` في إعدادات Nginx (ملف `nginx.conf`)
- أو انتظر دقيقة وأعد المحاولة

### 12.3 خطأ الاتصال بقاعدة البيانات

**السبب**: PostgreSQL لا يعمل أو بيانات الاتصال خاطئة

**الحل**:
```bash
# تحقق من حالة PostgreSQL
sudo systemctl status postgresql

# اختبر الاتصال
psql -U market_alzaeem_user -d market_alzaeem -h localhost

# تحقق من .env
cat /var/www/market-alzaeem/apps/web/.env | grep DATABASE_URL
```

### 12.4 خطأ Prisma Migrate

**السبب**: تعارض في التهجيرات أو قاعدة البيانات غير جاهزة

**الحل**:
```bash
# إعادة إنشاء عميل Prisma
npx prisma generate

# إعادة تطبيق التهجيرات
npx prisma migrate deploy

# إذا فشل، حاول إعادة تعيين التهجيرات
npx prisma migrate reset
```

### 12.5 SSL Certificate Expired

**السبب**: انتهت صلاحية شهادة Let's Encrypt

**الحل**:
```bash
# تجديد الشهادة يدوياً
sudo certbot renew

# أو إعادة إصدار
sudo certbot --nginx -d marketalzaeem.com -d www.marketalzaeem.com
```

### 12.6 مساحة القرص ممتلئة

```bash
# تحقق من المساحة
df -h

# تنظيف سجلات PM2 القديمة
pm2 flush

# تنظيف ذاكرة npm cache
npm cache clean --force

# تنظيف النسخ الاحتياطية القديمة
find /var/backups/market-alzaeem -mtime +30 -delete

# حذف build cache
rm -rf /var/www/market-alzaeem/apps/web/.next/cache
```

### 12.7 خطأ في رفع الملفات

**السبب**: صلاحيات المجلد أو حجم الملف كبير

**الحل**:
```bash
# تأكد من صلاحيات مجلد الرفع
sudo chown -R deploy:deploy /var/www/market-alzaeem/apps/web/public/uploads
sudo chmod -R 755 /var/www/market-alzaeem/apps/web/public/uploads

# تحقق من حجم الملف المسموح به في Nginx
grep client_max_body_size /etc/nginx/sites-available/market-alzaeem
```

### 12.8 PM2 لا يعيد التشغيل بعد إقلاع الخادم

```bash
# أعد تفعيل startup
pm2 startup
pm2 save

# تأكد من أن أمر startup يظهر في crontab
sudo crontab -l
```

---

## الخلاصة

بعد اتباع هذه التعليمات، سيكون مشروع سوق الزعيم جاهزاً للإنتاج على Hostinger VPS.

**الخطوات السريعة للنشر لأول مرة:**

```bash
# 1. تسجيل الدخول للخادم
ssh root@your-server-ip

# 2. تشغيل سكريبت الإعداد
bash /var/www/market-alzaeem/apps/web/scripts/setup-server.sh

# 3. نسخ المتغيرات البيئية
cp /var/www/market-alzaeem/apps/web/.env.example /var/www/market-alzaeem/apps/web/.env
nano /var/www/market-alzaeem/apps/web/.env

# 4. نشر التطبيق
bash /var/www/market-alzaeem/apps/web/scripts/deploy.sh

# 5. إعداد Nginx و SSL
sudo cp /var/www/market-alzaeem/apps/web/nginx/market-alzaeem.conf \
  /etc/nginx/sites-available/market-alzaeem
sudo ln -sf /etc/nginx/sites-available/market-alzaeem /etc/nginx/sites-enabled/
sudo certbot --nginx -d marketalzaeem.com -d www.marketalzaeem.com

# 6. إعداد النسخ الاحتياطي
crontab -e
# أضف: 0 2 * * * /var/www/market-alzaeem/apps/web/scripts/backup-db.sh
```

---

> **ملاحظة أمنية مهمة**: تأكد من تغيير جميع كلمات المرور الافتراضية والمفاتيح السرية قبل التشغيل في الإنتاج. لا تستخدم أبداً نفس المفاتيح في بيئة التطوير والإنتاج.
