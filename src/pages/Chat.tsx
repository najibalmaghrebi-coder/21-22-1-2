import React, { useEffect, useMemo, useState } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { supabase } from '../lib/supabase';
import { useI18n } from '../lib/i18n';
import { btn, btnGhost, Card, inputCls } from '../lib/ui';

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
};

type SummaryData = {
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

function formatMoney(value: number) {
  return new Intl.NumberFormat('ar-SA', { maximumFractionDigits: 0 }).format(value) + ' ر.س';
}

async function askGemini(question: string, snapshot: SummaryData): Promise<string> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (!apiKey) {
    return 'لم يتم تهيئة مفتاح Gemini بعد. أضف VITE_GEMINI_API_KEY في متغيرات البيئة لاستخدام الدردشة.';
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 500,
      },
    });

    const prompt = `
      You are a helpful assistant for a waqf-based sustainable finance bank.
      Use Arabic when the user writes Arabic, but keep the answer practical and concise.
      The institution snapshot is:
      totalWaqf=${snapshot.totalWaqf}
      returns=${snapshot.returns}
      activePrincipal=${snapshot.activePrincipal}
      budget=${snapshot.budget}
      beneficiaries=${snapshot.beneficiaries}
      sukukWallet=${snapshot.sukukWallet}
      fundsTotal=${snapshot.fundsTotal}
      pending=${snapshot.pending}
      avgProfitRate=${snapshot.avgProfitRate}

      User question: ${question}

      Provide an answer with: brief summary, key insights, recommended next step, and risk flag if relevant.
    `;

    const result = await model.generateContent(prompt);
    const text = await result.response.text();
    return text.trim() || 'تعذر الحصول على رد من الذكاء الاصطناعي في هذه اللحظة.';
  } catch (error) {
    console.warn('Gemini chat failed:', error);
    return 'عذراً، لم يتمكن المساعد من الرد الآن. يرجى التحقق من مفتاح Gemini أو المحاولة مرة أخرى.';
  }
}

export default function Chat() {
  const { t, lang } = useI18n();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: t('chatWelcome'),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<SummaryData>({
    totalWaqf: 0,
    returns: 0,
    activePrincipal: 0,
    budget: 0,
    beneficiaries: 0,
    sukukWallet: 0,
    fundsTotal: 0,
    pending: 0,
    avgProfitRate: 0,
  });

  useEffect(() => {
    Promise.all([
      supabase.from('endowments').select('*'),
      supabase.from('financings').select('*'),
      supabase.from('projects').select('*'),
      supabase.from('sukuk').select('*'),
      supabase.from('social_funds').select('*'),
      supabase.from('ledger_entries').select('*'),
    ]).then(([endowments, financings, projects, sukuk, funds, ledger]) => {
      const totalWaqf = (endowments.data ?? []).reduce((sum, item) => sum + item.value, 0);
      const returns = (ledger.data ?? [])
        .filter((entry) => entry.category === 'return' || entry.category === 'allocation')
        .reduce((sum, entry) => sum + entry.debit, 0);
      const activePrincipal = (financings.data ?? [])
        .filter((item) => item.status === 'active')
        .reduce((sum, item) => sum + item.principal, 0);
      const budget = (projects.data ?? []).reduce((sum, item) => sum + item.budget, 0);
      const beneficiaries = (projects.data ?? []).reduce((sum, item) => sum + item.beneficiaries, 0);
      const sukukWallet = (sukuk.data ?? []).reduce((sum, item) => sum + item.unit_price * item.subscribed, 0);
      const fundsTotal = (funds.data ?? []).reduce((sum, item) => sum + item.balance, 0);
      const pending = (financings.data ?? []).filter((item) => item.status === 'pending').length;
      const avgProfitRate = (financings.data ?? []).length
        ? (financings.data ?? []).reduce((sum, item) => sum + item.profit_rate, 0) / (financings.data ?? []).length
        : 0;

      setSummary({
        totalWaqf,
        returns,
        activePrincipal,
        budget,
        beneficiaries,
        sukukWallet,
        fundsTotal,
        pending,
        avgProfitRate,
      });
    });
  }, []);

  const summaryCards = useMemo(
    () => [
      { label: lang === 'ar' ? 'إجمالي الوقف' : 'Total Waqf', value: formatMoney(summary.totalWaqf) },
      { label: lang === 'ar' ? 'العوائد' : 'Returns', value: formatMoney(summary.returns) },
      { label: lang === 'ar' ? 'استثمارات نشطة' : 'Active financing', value: formatMoney(summary.activePrincipal) },
      { label: lang === 'ar' ? 'المشاريع' : 'Projects', value: formatMoney(summary.budget) },
    ],
    [lang, summary],
  );

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const nextUserMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, nextUserMessage]);
    setInput('');
    setLoading(true);

    const answer = await askGemini(trimmed, summary);

    setMessages((prev) => [
      ...prev,
      {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: answer,
      },
    ]);
    setLoading(false);
  };

  const quickPrompts = [
    lang === 'ar' ? 'ما تقييم الوضع المالي الحالي؟' : 'What is the current financial health?',
    lang === 'ar' ? 'ما المخاطر الرئيسية في محفظة التمويل؟' : 'What are the main financing risks?',
    lang === 'ar' ? 'كيف يمكن تحسين السيولة؟' : 'How can we improve liquidity?',
  ];

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-[30px] border border-emerald-200 bg-[linear-gradient(135deg,rgba(10,47,38,0.98),rgba(16,86,69,0.92),rgba(216,170,60,0.75))] p-5 shadow-[0_22px_40px_rgba(9,35,28,0.18)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-50">
              AI Assistant
            </div>
            <h2 className="mt-3 text-2xl font-black text-white">{t('chatTitle')}</h2>
            <p className="mt-2 max-w-xl text-sm text-emerald-50/90">{t('chatSubtitle')}</p>
          </div>
          <button
            className="rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-bold text-white backdrop-blur-sm hover:bg-white/15"
            onClick={() => setMessages([{ id: 'welcome', role: 'assistant', text: t('chatWelcome') }])}
          >
            {t('clear')}
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <div key={card.label} className="rounded-[22px] border border-emerald-100 bg-white p-4 shadow-[0_12px_24px_rgba(15,23,42,0.04)]">
            <div className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">{card.label}</div>
            <div className="mt-3 text-xl font-black text-emerald-900">{card.value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_0.8fr]">
        <Card title={t('chatTitle')} className="min-h-[560px] border-emerald-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(241,249,245,0.96))] p-0">
          <div className="flex h-[510px] flex-col p-4">
            <div className="mb-4 flex flex-wrap gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => setInput(prompt)}
                  className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:border-emerald-300 hover:bg-emerald-100"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <div className="mb-3 flex-1 overflow-y-auto rounded-[22px] border border-slate-200 bg-[linear-gradient(180deg,#f8fafc,#eef7f2)] p-3">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`mb-3 flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-7 shadow-sm ${
                      message.role === 'user'
                        ? 'bg-[linear-gradient(135deg,#0d3b2d,#0f5d49)] text-white'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200'
                    }`}
                  >
                    {message.text}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="mb-3 flex justify-start">
                  <div className="max-w-[85%] rounded-2xl bg-white px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
                    جاري التفكير...
                  </div>
                </div>
              )}
            </div>

            <div className="mt-2 flex gap-2 rounded-[20px] border border-slate-200 bg-white p-2 shadow-[0_10px_20px_rgba(15,23,42,0.03)]">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={t('typeMessage')}
                className={`${inputCls} flex-1 border-none bg-transparent shadow-none focus:ring-0`}
              />
              <button className={btn} onClick={sendMessage} disabled={loading || !input.trim()}>
                {t('send')}
              </button>
            </div>
          </div>
        </Card>

        <Card title={lang === 'ar' ? 'إرشادات الاستخدام' : 'Usage guide'} className="bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,244,232,0.96))]">
          <div className="space-y-3 text-sm leading-7 text-slate-600">
            <p>• {lang === 'ar' ? 'اسأل عن تمويلات نشطة أو مشاريع معلقة.' : 'Ask about active financing or pending projects.'}</p>
            <p>• {lang === 'ar' ? 'اطلب مقارنة بين الصكوك والتمويلات.' : 'Ask to compare sukuk vs financing options.'}</p>
            <p>• {lang === 'ar' ? 'اسأل عن مخاطر السيولة أو توزيع الأوقاف.' : 'Ask about liquidity risk or waqf allocation.'}</p>
            <p className="rounded-xl bg-amber-50 p-3 text-amber-900">
              {import.meta.env.VITE_GEMINI_API_KEY
                ? (lang === 'ar' ? 'الدردشة جاهزة لاستخدام Gemini.' : 'Chat is ready to use Gemini.')
                : t('apiMissing')}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
