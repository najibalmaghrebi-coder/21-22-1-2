import { GoogleGenerativeAI } from '@google/generative-ai';

export type SmartAnalysis = {
  headline: string;
  summary: string;
  risks: string[];
  opportunities: string[];
  nextActions: string[];
};

type AnalysisInput = {
  totalWaqf: number;
  returns: number;
  activePrincipal: number;
  budget: number;
  beneficiaries: number;
  sukukWallet: number;
  fundsTotal: number;
  pending: number;
  avgProfitRate: number;
};

function localAnalysis(input: AnalysisInput): SmartAnalysis {
  const liquidityRatio = input.fundsTotal > 0 ? (input.fundsTotal / Math.max(input.activePrincipal, 1)) * 100 : 0;
  const coverage = input.returns > 0 ? (input.returns / Math.max(input.activePrincipal, 1)) * 100 : 0;
  const growthSignal = input.budget > 0 && input.beneficiaries > 0 ? (input.beneficiaries / (input.budget / 1000)) * 10 : 0;

  const headline = liquidityRatio > 50 && coverage > 18
    ? 'الوضع المالي صحي مع قدرة على التوسع المستدام.'
    : 'الوضع المالي قابل للتحسين مع فرصة لتقوية السيولة.';

  const summary = liquidityRatio > 50 && coverage > 18
    ? 'أظهرت المؤشرات أن المؤسسة تمتلك تغطية جيدة للأصول النشطة، مع وجود قاعدة مالية مستقرة تدعم تنمية المشاريع وتحسين العائد الاجتماعي.'
    : 'تحتاج المؤسسة إلى ترشيد السيولة وتركيز الاستثمارات على الفرص ذات العائد الأعلى مع تقليل التعرض للتأخيرات التشغيلية.';

  const risks = [
    input.pending > 0 ? 'توجد طلبات معلقة تحتاج سرعة في الموافقة الشرعية للحفاظ على الزخم المالي.' : 'لا توجد ملفات معلقة بشكل ملحوظ، لكن ينبغي متابعة التنفيذ بانتظام.',
    input.avgProfitRate > 20 ? 'نسبة الربح مرتفعة نسبيًا في بعض الصيغ وقد تؤثر على قدرة العملاء على السداد.' : 'معدل الربح في حدود مقبولة نسبيًا.',
    input.activePrincipal > input.totalWaqf * 0.8 ? 'نسبة التمويـل النشط قد تكون مرتفعة مقارنة بالأصول الوقفية، لذلك من المهم تقوية قاعدة الاحتياطيات.' : 'الأصول الوقفية تساهم بشكل مناسب بغطاء التمويل النشط.',
  ];

  const opportunities = [
    input.sukukWallet > 0 ? 'تنويع المحفظة عبر الصكوك الإسلامية يوفر مصدرًا مستقرًا للعائد مع إدارة مخاطر مناسبة.' : 'يمكن تعزيز الدخل من خلال إطلاق صكوك أو منتجات استثمارية متوافقة مع الشريعة.',
    input.budget > 0 && input.beneficiaries > 0 ? 'المشاريع التنموية الحالية تمثل فرصة مهمة لتضخيم الأثر الاجتماعي وتحسين صورة المؤسسة.' : 'مجالات التوسع في المشاريع الاجتماعية يمكن أن تعزز الأثر طويل الأجل.',
    liquidityRatio > 40 ? 'السيولة الحالية تسمح بتوسيع محفظة الاستثمارات دون المساس بأمان المؤسسة.' : 'يمكن تحسين السيولة من خلال مراجعة التوزيع النقدي وتخفيض التزامات غير الضرورية.',
  ];

  const nextActions = [
    'مراجعة الطلبات المعلقة وتجهيز القرار الشرعي خلال 48 ساعة.',
    'إعادة توزيع المحفظة نحو مصادر ربح أكثر استقرارًا مع الالتزام بمؤشرات المخاطرة.',
    'تحديث توقعات التدفق النقدي وتحسين نسبة الاحتياطيات بناءً على السيناريوهات السلبية.',
  ];

  return { headline, summary, risks, opportunities, nextActions };
}

function parseGeminiResponse(raw: string): SmartAnalysis {
  const text = raw.replace(/```json|```/gi, '').trim();
  const match = text.match(/\{[\s\S]*\}/);
  const payload = match ? match[0] : text;
  const parsed = JSON.parse(payload);
  return {
    headline: String(parsed.headline ?? 'الوضع المالي في نطاق مقبول.'),
    summary: String(parsed.summary ?? 'تعتمد المؤسسة على مقاييس قوية مع مجال للتحسين.'),
    risks: Array.isArray(parsed.risks) ? parsed.risks.map(String) : [],
    opportunities: Array.isArray(parsed.opportunities) ? parsed.opportunities.map(String) : [],
    nextActions: Array.isArray(parsed.nextActions) ? parsed.nextActions.map(String) : [],
  };
}

export async function analyzeFinancialHealth(input: AnalysisInput): Promise<SmartAnalysis> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    return localAnalysis(input);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 500,
      },
    });

    const prompt = `
      You are a financial analyst for a sustainable waqf and financing institution.
      Review the following KPIs and return valid JSON only with this schema:
      {
        "headline": "string",
        "summary": "string",
        "risks": ["string", "string", "string"],
        "opportunities": ["string", "string", "string"],
        "nextActions": ["string", "string", "string"]
      }

      Metrics:
      totalWaqf=${input.totalWaqf}
      returns=${input.returns}
      activePrincipal=${input.activePrincipal}
      budget=${input.budget}
      beneficiaries=${input.beneficiaries}
      sukukWallet=${input.sukukWallet}
      fundsTotal=${input.fundsTotal}
      pending=${input.pending}
      avgProfitRate=${input.avgProfitRate}

      Give concise but useful Arabic/English bilingual analysis from an institutional finance lens.
    `;

    const result = await model.generateContent(prompt);
    const text = await result.response.text();
    return parseGeminiResponse(text);
  } catch (error) {
    console.warn('Financial AI analysis failed, using local model fallback:', error);
    return localAnalysis(input);
  }
}
