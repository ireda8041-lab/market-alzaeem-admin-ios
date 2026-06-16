import type OpenAI from "openai";

let client: OpenAI | null = null;

function getClient(): OpenAI | null {
  if (client) return client;
  if (!process.env.OPENAI_API_KEY) return null;
  try {
    const { default: OpenAIClass } = require("openai") as { default: new (config: { apiKey: string }) => OpenAI };
    client = new OpenAIClass({ apiKey: process.env.OPENAI_API_KEY });
  } catch {
    return null;
  }
  return client;
}

export async function generateProductDescription(params: {
  name: string;
  category?: string;
  price?: number;
  wholesalePrice?: number;
  features?: string[];
}): Promise<string> {
  const openai = getClient();
  if (!openai) {
    return `${params.name} — متوفر الآن في السوق. يتميز بجودة عالية وسعر منافس.`;
  }

  const prompt = `أنت كاتب محتوى متجر إلكتروني مصري. اكتب وصفًا تسويقيًا احترافيًا لمنتج بالعامية المصرية.

معلومات المنتج:
- الاسم: ${params.name}
${params.category ? `- التصنيف: ${params.category}` : ""}
${params.price ? `- السعر: ${params.price} جنيه` : ""}
${params.wholesalePrice ? `- سعر الجملة: ${params.wholesalePrice} جنيه` : ""}
${params.features?.length ? `- المميزات: ${params.features.join("، ")}` : ""}

المتطلبات:
- اكتب فقرتين قصيرتين (3-4 جمل لكل فقرة)
- النص بالعامية المصرية
- استخدم أسلوب تسويقي جذاب
- اذكر المميزات والفوائد
- لا تذكر معلومات غير مؤكدة عن السعر أو التوفر
- لا تضع علامات اقتباس أو "وصف:" في البداية`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 250,
      temperature: 0.7,
    });
    return response.choices[0]?.message?.content || "";
  } catch (error) {
    console.error("AI generation error:", error);
    return "";
  }
}

export async function generateSalesInsights(reportData: Record<string, unknown>): Promise<{
  summary: string;
  recommendations: string[];
}> {
  const openai = getClient();
  if (!openai) {
    return {
      summary: "تفعيل مفتاح API للذكاء الاصطناعي لعرض التحليلات الذكية.",
      recommendations: ["قم بتعيين مفتاح OPENAI_API_KEY في ملف البيئة"],
    };
  }

  const prompt = `أنت محلل مبيعات لمتجر مصري. حلل البيانات التالية وقدم رؤى وتوصيات بالعامية المصرية.

البيانات:
\`\`\`json
${JSON.stringify(reportData, null, 2)}
\`\`\`

قدم إجابتك بالصيغة التالية JSON:
{
  "summary": "فقرة قصيرة تلخص أداء المبيعات",
  "recommendations": ["توصية 1", "توصية 2", "توصية 3"]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 500,
      temperature: 0.5,
      response_format: { type: "json_object" },
    });
    const content = response.choices[0]?.message?.content;
    if (content) return JSON.parse(content);
  } catch (error) {
    console.error("AI insights error:", error);
  }

  return { summary: "", recommendations: [] };
}
