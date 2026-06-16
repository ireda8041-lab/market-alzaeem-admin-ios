import { NextResponse } from "next/server";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";

const openApiDoc = {
  openapi: "3.0.3",
  info: {
    title: "سوق الزعيم API",
    description: "واجهة برمجة تطبيقات سوق الزعيم للتجارة الإلكترونية. تدعم B2C و B2B.",
    version: "1.0.0",
    contact: { name: "فريق سوق الزعيم", url: BASE_URL },
  },
  servers: [
    { url: BASE_URL, description: "Production" },
    { url: "http://localhost:3000", description: "Development" },
  ],
  paths: {
    "/api/products": {
      get: {
        tags: ["المنتجات"],
        summary: "قائمة المنتجات",
        description: "جلب المنتجات مع فلترة وبحث وترتيب",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "categoryId", in: "query", schema: { type: "integer" } },
          { name: "sort", in: "query", schema: { type: "string", enum: ["price", "name", "createdAt", "stock"] } },
          { name: "order", in: "query", schema: { type: "string", enum: ["asc", "desc"] } },
          { name: "featured", in: "query", schema: { type: "string", enum: ["true"] } },
          { name: "minPrice", in: "query", schema: { type: "number" } },
          { name: "maxPrice", in: "query", schema: { type: "number" } },
        ],
        responses: { "200": { description: "قائمة المنتجات مع تفاصيل الصفحات" } },
      },
    },
    "/api/products/suggest": {
      get: {
        tags: ["المنتجات"],
        summary: "اقتراحات البحث",
        description: "اقتراحات تلقائية أثناء الكتابة في البحث",
        parameters: [
          { name: "q", in: "query", required: true, schema: { type: "string", minLength: 2 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 5 } },
        ],
        responses: { "200": { description: "قائمة الاقتراحات" } },
      },
    },
    "/api/products/compare": {
      get: {
        tags: ["المنتجات"],
        summary: "مقارنة المنتجات",
        description: "مقارنة بين منتجين أو أكثر",
        parameters: [
          { name: "ids", in: "query", required: true, schema: { type: "string" }, description: "أرقام المنتجات مفصولة بفواصل" },
        ],
        responses: { "200": { description: "بيانات المقارنة" } },
      },
    },
    "/api/categories": {
      get: {
        tags: ["التصنيفات"],
        summary: "قائمة التصنيفات",
        description: "جلب جميع التصنيفات النشطة مع عدد المنتجات",
        responses: { "200": { description: "قائمة التصنيفات" } },
      },
    },
    "/api/orders": {
      post: {
        tags: ["الطلبات"],
        summary: "إنشاء طلب جديد",
        description: "إنشاء طلب شراء جديد (B2C و B2B)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  items: { type: "array", items: { type: "object", properties: { productId: { type: "integer" }, quantity: { type: "integer" } } } },
                  addressId: { type: "integer" },
                  paymentMethod: { type: "string", enum: ["CASH_ON_DELIVERY", "CARD", "WALLET", "BANK_TRANSFER", "CREDIT"] },
                  deliveryZoneId: { type: "integer" },
                  couponCode: { type: "string" },
                  customerNote: { type: "string" },
                },
                required: ["items", "addressId", "paymentMethod"],
              },
            },
          },
        },
        responses: { "200": { description: "تم إنشاء الطلب" }, "400": { description: "بيانات غير صالحة" } },
      },
      get: {
        tags: ["الطلبات"],
        summary: "طلبات المستخدم",
        description: "جلب طلبات المستخدم الحالي",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
          { name: "status", in: "query", schema: { type: "string" } },
        ],
        responses: { "200": { description: "قائمة الطلبات" } },
      },
    },
    "/api/orders/[id]": {
      patch: {
        tags: ["الطلبات"],
        summary: "تحديث حالة الطلب",
        description: "تحديث حالة الطلب (إلغاء، تغيير حالة)",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  status: { type: "string", description: "الحالة الجديدة" },
                  note: { type: "string" },
                },
              },
            },
          },
        },
        responses: { "200": { description: "تم التحديث" } },
      },
    },
    "/api/newsletter": {
      post: {
        tags: ["النشرة البريدية"],
        summary: "اشتراك في النشرة البريدية",
        description: "تسجيل بريد إلكتروني في النشرة البريدية",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: { email: { type: "string", format: "email" }, name: { type: "string" } },
                required: ["email"],
              },
            },
          },
        },
        responses: { "200": { description: "تم الاشتراك" } },
      },
    },
    "/api/delivery-zones": {
      get: {
        tags: ["الشحن"],
        summary: "مناطق التوصيل",
        description: "جلب مناطق التوصيل المتاحة مع رسوم الشحن",
        responses: { "200": { description: "قائمة المناطق" } },
      },
    },
    "/api/addresses": {
      get: {
        tags: ["العناوين"],
        summary: "عناوين المستخدم",
        description: "جلب عناوين المستخدم الحالي",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "قائمة العناوين" } },
      },
      post: {
        tags: ["العناوين"],
        summary: "إضافة عنوان",
        description: "إضافة عنوان جديد للمستخدم",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  fullAddress: { type: "string" },
                  city: { type: "string" },
                  area: { type: "string" },
                  isDefault: { type: "boolean" },
                },
                required: ["fullAddress"],
              },
            },
          },
        },
        responses: { "200": { description: "تم إضافة العنوان" } },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["المصادقة"],
        summary: "تسجيل الدخول",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: { phone: { type: "string" }, password: { type: "string" } },
                required: ["phone", "password"],
              },
            },
          },
        },
        responses: { "200": { description: "تم تسجيل الدخول" }, "401": { description: "بيانات غير صحيحة" } },
      },
    },
    "/api/auth/register": {
      post: {
        tags: ["المصادقة"],
        summary: "إنشاء حساب",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: { name: { type: "string" }, phone: { type: "string" }, password: { type: "string" }, email: { type: "string" } },
                required: ["name", "phone", "password"],
              },
            },
          },
        },
        responses: { "200": { description: "تم إنشاء الحساب" } },
      },
    },
    "/api/cart": {
      get: {
        tags: ["السلة"],
        summary: "محتويات السلة",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "محتويات السلة" } },
      },
    },
    "/api/cart/merge": {
      post: {
        tags: ["السلة"],
        summary: "دمج سلة الضيف",
        description: "دمج عناصر سلة الضيف مع سلة المستخدم بعد تسجيل الدخول",
        security: [{ bearerAuth: [] }],
        requestBody: {
          content: { "application/json": { schema: { type: "object", properties: { items: { type: "array", items: { type: "object", properties: { productId: { type: "integer" }, quantity: { type: "integer" } } } } } } } },
        },
        responses: { "200": { description: "تم الدمج" } },
      },
    },
    "/api/wishlist": {
      get: {
        tags: ["المفضلة"],
        summary: "المفضلة",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "قائمة المفضلة" } },
      },
      post: {
        tags: ["المفضلة"],
        summary: "إضافة للمفضلة",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "تمت الإضافة" } },
      },
    },
    "/api/feed/google-shopping": {
      get: {
        tags: ["التغذية"],
        summary: "Google Shopping Feed",
        description: "XML feed لمتجر Google Merchant Center",
        responses: { "200": { description: "XML feed" } },
      },
    },
    "/api/health": {
      get: {
        tags: ["النظام"],
        summary: "فحص الصحة",
        description: "فحص حالة الخادم وقاعدة البيانات و Redis",
        responses: { "200": { description: "حالة النظام" } },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "أدخل التوكن المأخوذ من تسجيل الدخول",
      },
    },
    "/api/csrf": {
      get: {
        tags: ["الأمان"],
        summary: "توليد رمز CSRF",
        description: "يرجع رمز CSRF لحماية النماذج من الهجمات",
        responses: { "200": { description: "تم التوليد بنجاح", content: { "application/json": { schema: { type: "object", properties: { success: { type: "boolean" }, data: { type: "object", properties: { token: { type: "string" }, expiresIn: { type: "integer" } } } } } } } } },
      },
    },
    "/api/coupons/validate": {
      post: {
        tags: ["الخصومات"],
        summary: "التحقق من كود خصم",
        description: "التحقق من صلاحية كود الخصم وحساب قيمة الخصم",
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", properties: { code: { type: "string" }, orderTotal: { type: "number" }, productIds: { type: "array", items: { type: "integer" } }, categoryIds: { type: "array", items: { type: "integer" } } } } } } },
        responses: { "200": { description: "نتيجة التحقق" } },
      },
    },
  },
};

export async function GET() {
  return NextResponse.json(openApiDoc, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
    },
  });
}
