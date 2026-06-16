import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api-response";

type OpenAIResponse = {
  choices: { message: { content: string | null } }[];
};

const FAQ_RESPONSES: Record<string, string> = {
  "delivery": "نقوم بالتوصيل لجميع المناطق داخل تغطية فروعنا. وقت التوصيل يتراوح بين ٣٠-٩٠ دقيقة حسب موقعك. للمزيد: راجع صفحة تتبع الطلب.",
  "payment": "نقبل الدفع نقداً عند الاستلام والبطاقات البنكية والتحويل البنكي. للعملاء B2B نوفر أيضاً الدفع بالائتمان. اختر طريقة الدفع عند إتمام الطلب.",
  "return": "تقدر ترجع المنتجات خلال ٢٤ ساعة من الاستلام لو كانت مش مطابقة للمواصفات. راجع سياسة الإرجاع أو اتصل بالدعم.",
  "b2b": "للتسجيل كتاجر جملة: سجل حساب عادي أولاً، ثم اذهب لصفحة B2B واملأ بيانات شركتك التجارية. سنراجع طلبك ونوافق عليه خلال ٢٤ ساعة.",
  "order": "لتتبع طلبك: اذهب لصفحة تتبع الطلب وأدخل رقم الطلب. ستتلقى أيضاً إشعارات عند تغير حالة طلبك.",
  "cancel": "تقدر تلغي الطلب قبل ما يتغير حالته لـ 'قيد التجهيز'. بعد التجهيز، مينفعش الإلغاء. اتصل بالدعم.",
  "price": "أسعارنا تنافسية وتشمل ضريبة القيمة المضافة. عملاء الجملة يحصلون على أسعار خاصة وخصومات حسب الكميات. سجل كـ B2B للاستفادة.",
  "default": "شكراً لتواصلك! تقدر تتواصل مع فريق الدعم عبر واتساب أو الاتصال على الرقم الموحد. فريقنا متاح من السبت للخميس ٩ص-٩م.",
};

function getAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return apiKey;
}

async function getAIResponse(message: string, context: string): Promise<string | null> {
  const apiKey = getAIClient();
  if (!apiKey) return null;

  const systemPrompt = `أنت مساعد سوق الزعيم، متجر إلكتروني مصري. أجب بالعامية المصرية وبأسلوب ودود ومفيد.
معلومات عن المستخدم: ${context}

القواعد:
- أجب باختصار (جملتين كحد أقصى)
- استخدم العامية المصرية
- لو معرفتش الإجابة، قول "تقدر تتواصل مع فريق الدعم"
- لو سأل عن منتجات، اقترح يتصفح الأقسام`;
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: "gpt-3.5-turbo", messages: [{ role: "system", content: systemPrompt }, { role: "user", content: message }], max_tokens: 200, temperature: 0.7 }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as OpenAIResponse;
    return data.choices?.[0]?.message?.content || null;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { message, userId } = await request.json();
    if (!message) return errorResponse("Message is required");

    const msg = (message as string).toLowerCase();
    let userContext = "زائر جديد";

    if (userId) {
      try {
        const { prisma } = await import("@/lib/prisma");
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: { name: true, _count: { select: { orders: true } } },
        });
        if (user) {
          userContext = `الاسم: ${user.name}، عدد الطلبات السابقة: ${user._count.orders}`;
        }
      } catch {}
    }

    const aiResponse = await getAIResponse(message, userContext);
    if (aiResponse) {
      return successResponse({ response: userId ? `مرحباً! ${aiResponse}` : aiResponse, type: "ai" });
    }

    let response = FAQ_RESPONSES.default;
    for (const [key, value] of Object.entries(FAQ_RESPONSES)) {
      if (msg.includes(key)) { response = value; break; }
    }
    if (userId) {
      response = `مرحباً! ` + response;
    }

    return successResponse({ response, type: "faq" });
  } catch (error) { return errorResponse("Failed to process"); }
}
