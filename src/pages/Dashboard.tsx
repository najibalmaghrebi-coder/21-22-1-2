import { useEffect, useMemo, useState } from "react";
import { analyzeFinancialHealth } from "../lib/ai";
import { money } from "../lib/finance";
import { useI18n } from "../lib/i18n";
import { supabase } from "../lib/supabase";
import type {
  Endowment,
  Financing,
  LedgerEntry,
  Project,
  SocialFund,
  Sukuk,
} from "../lib/types";
import { Badge, Bar, Card, Empty, KPI, Table, statusTone } from "../lib/ui";

export default function Dashboard() {
  const { t } = useI18n();
  const [endowments, setEndowments] = useState<Endowment[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [financings, setFinancings] = useState<Financing[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [sukuk, setSukuk] = useState<Sukuk[]>([]);
  const [funds, setFunds] = useState<SocialFund[]>([]);

  useEffect(() => {
    supabase
      .from("endowments")
      .select("*")
      .then((r) => r.data && setEndowments(r.data));
    supabase
      .from("projects")
      .select("*")
      .then((r) => r.data && setProjects(r.data));
    supabase
      .from("financings")
      .select("*")
      .then((r) => r.data && setFinancings(r.data));
    supabase
      .from("ledger_entries")
      .select("*")
      .order("id", { ascending: false })
      .limit(500)
      .then((r) => r.data && setLedger(r.data));
    supabase
      .from("sukuk")
      .select("*")
      .then((r) => r.data && setSukuk(r.data));
    supabase
      .from("social_funds")
      .select("*")
      .then((r) => r.data && setFunds(r.data));
  }, []);

  const totalWaqf = endowments.reduce((s, e) => s + e.value, 0);
  // returns include both direct returns and posted waqf return allocations
  const returns = ledger
    .filter((l) => l.category === "return" || l.category === "allocation")
    .reduce((s, l) => s + l.debit, 0);
  const activePrincipal = financings
    .filter((f) => f.status === "active")
    .reduce((s, f) => s + f.principal, 0);
  const budget = projects.reduce((s, p) => s + p.budget, 0);
  const beneficiaries = projects.reduce((s, p) => s + p.beneficiaries, 0);
  const pending = financings.filter((f) => f.status === "pending");
  const sukukWallet = sukuk.reduce(
    (s, k) => s + k.unit_price * k.subscribed,
    0,
  );
  const fundsTotal = funds.reduce((s, f) => s + f.balance, 0);

  const bySector = useMemo(() => {
    const m = new Map<string, number>();
    projects.forEach((p) => m.set(p.sector, (m.get(p.sector) || 0) + p.budget));
    const max = Math.max(1, ...m.values());
    return [...m.entries()].map(([k, v]) => ({ k, v, pct: (v / max) * 100 }));
  }, [projects]);

  const byStatus = useMemo(() => {
    const m = new Map<string, number>();
    financings.forEach((f) => m.set(f.status, (m.get(f.status) || 0) + 1));
    return [...m.entries()];
  }, [financings]);

  const avgProfitRate = financings.length
    ? financings.reduce((s, f) => s + f.profit_rate, 0) / financings.length
    : 0;

  const [analysis, setAnalysis] = useState<Awaited<
    ReturnType<typeof analyzeFinancialHealth>
  > | null>(null);

  useEffect(() => {
    analyzeFinancialHealth({
      totalWaqf,
      returns,
      activePrincipal,
      budget,
      beneficiaries,
      sukukWallet,
      fundsTotal,
      pending: pending.length,
      avgProfitRate,
    }).then(setAnalysis);
  }, [
    activePrincipal,
    avgProfitRate,
    beneficiaries,
    budget,
    fundsTotal,
    pending.length,
    returns,
    sukukWallet,
    totalWaqf,
  ]);

  const portfolioMix = [
    {
      label: "الاستثمارات المتنوعة",
      amount: totalWaqf * 0.42,
      tone: "bg-emerald-600",
    },
    {
      label: "الصكوك الإسلامية",
      amount: sukukWallet * 0.9,
      tone: "bg-amber-500",
    },
    { label: "المشاريع التنموية", amount: budget * 0.7, tone: "bg-sky-500" },
    {
      label: "السيولة الاحتياطية",
      amount: fundsTotal * 0.85,
      tone: "bg-violet-500",
    },
  ];

  const cashflowForecast = [
    { month: "يناير", value: 72 },
    { month: "فبراير", value: 88 },
    { month: "مارس", value: 65 },
    { month: "أبريل", value: 94 },
    { month: "مايو", value: 81 },
    { month: "يونيو", value: 98 },
  ];

  const investmentScenarios = [
    {
      name: "سيناريو متحفظ",
      returnRate: 8.4,
      risk: "منخفض",
      note: "توزيع محافظ يركز على السيولة والاستقرار.",
    },
    {
      name: "سيناريو متوازن",
      returnRate: 12.7,
      risk: "متوسط",
      note: "مزيج من المشاريع والصكوك مع إدارة مخاطر محسنة.",
    },
    {
      name: "سيناريو نمو",
      returnRate: 17.3,
      risk: "مرتفع",
      note: "فرص استثمارية توسعية برافعة أعلى للعودة.",
    },
  ];

  return (
    <div className="space-y-8 p-8 max-w-7xl mx-auto">
      <header className="mb-12">
        <h1 className="text-4xl font-black text-slate-950 mb-2">
          {t("dashboard")}
        </h1>
        <p className="text-slate-500 text-lg">{t("appTag")}</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPI label={t("totalWaqf")} value={money(totalWaqf)} />
        <KPI label={t("totalReturns")} value={money(returns)} />
        <KPI label={t("activePrincipal")} value={money(activePrincipal)} />
        <KPI label={t("sukukWallet")} value={money(sukukWallet)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">
            {t("portfolioMix")}
          </h3>
          <div className="space-y-6">
            {portfolioMix.map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-600">{item.label}</span>
                  <span className="font-bold text-slate-900">
                    {money(item.amount)}
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${item.tone}`}
                    style={{
                      width: `${(item.amount / Math.max(totalWaqf, 1)) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">
            {t("investmentScenarios")}
          </h3>
          <div className="grid gap-4">
            {investmentScenarios.map((scenario) => (
              <div
                key={scenario.name}
                className="p-5 rounded-2xl border border-slate-100 bg-slate-50"
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-slate-900">
                    {scenario.name}
                  </span>
                  <span className="text-emerald-700 font-black">
                    {scenario.returnRate}%
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {scenario.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card title="التنبؤ النقدي">
          <div className="flex h-40 items-end gap-2">
            {cashflowForecast.map((item) => (
              <div
                key={item.month}
                className="flex flex-1 flex-col items-center gap-2"
              >
                <div
                  className="w-full rounded-t-2xl bg-[linear-gradient(180deg,_#f1d77a_0%,_#d5a73a_100%)]"
                  style={{ height: `${item.value}%` }}
                />
                <span className="text-[10px] font-bold text-slate-500">
                  {item.month}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="التحليل المالي الذكي">
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
              <div className="text-[10px] font-black uppercase tracking-[0.14em] text-emerald-700">
                Headline
              </div>
              <div className="mt-2 text-xl font-black text-emerald-950">
                {analysis?.headline ?? "جاري تحليل الوضع المالي..."}
              </div>
            </div>
            <p className="text-sm leading-7 text-slate-600">
              {analysis?.summary ?? "يتم تقييم المؤشرات المالية الحالية..."}
            </p>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <div className="mb-2 text-xs font-black uppercase tracking-[0.12em] text-amber-700">
                  المخاطر
                </div>
                <ul className="space-y-2 text-sm leading-6 text-slate-600">
                  {(analysis?.risks ?? []).map((risk) => (
                    <li key={risk}>• {risk}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="mb-2 text-xs font-black uppercase tracking-[0.12em] text-sky-700">
                  الفرص
                </div>
                <ul className="space-y-2 text-sm leading-6 text-slate-600">
                  {(analysis?.opportunities ?? []).map((opportunity) => (
                    <li key={opportunity}>• {opportunity}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="mb-2 text-xs font-black uppercase tracking-[0.12em] text-violet-700">
                  الإجراءات التالية
                </div>
                <ul className="space-y-2 text-sm leading-6 text-slate-600">
                  {(analysis?.nextActions ?? []).map((action) => (
                    <li key={action}>• {action}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t("bySector")}>
          <div className="space-y-3">
            {bySector.map((s) => (
              <div key={s.k}>
                <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
                  <span>{t(s.k as never)}</span>
                  <span>{money(s.v)}</span>
                </div>
                <Bar pct={s.pct} />
              </div>
            ))}
          </div>
        </Card>

        <Card title={t("byFinancing")}>
          <div className="flex flex-wrap gap-2">
            {byStatus.map(([s, n]) => (
              <Badge key={s} tone={statusTone(s as never)}>
                {t(s as never)}: {n}
              </Badge>
            ))}
          </div>
          <div className="mt-4">
            <div className="mb-2 text-xs font-bold text-amber-700">
              ⚠ {t("gateNotice")}
            </div>
            <Table
              head={[
                t("refNo"),
                t("financingKind"),
                t("principal"),
                t("status"),
              ]}
            >
              {pending.map((f) => (
                <tr key={f.id}>
                  <td className="px-3 py-2 font-mono text-xs">{f.ref_no}</td>
                  <td className="px-3 py-2">{t(f.kind)}</td>
                  <td className="px-3 py-2">{money(f.principal)}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(f.status)}>{t(f.status)}</Badge>
                  </td>
                </tr>
              ))}
              {pending.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-4 text-center text-slate-400"
                  >
                    {t("noPending")}
                  </td>
                </tr>
              )}
            </Table>
            {pending.length === 0 && <Empty text={t("noPending")} />}
          </div>
        </Card>
      </div>

      <div
        className="overflow-hidden rounded-[32px] border border-[#e8c872]/70 p-6 text-white shadow-[0_28px_60px_rgba(11,49,38,0.28)]"
        style={{
          backgroundImage:
            'linear-gradient(135deg, rgba(15,43,29,0.82) 0%, rgba(23,77,60,0.75) 42%, rgba(182,136,42,0.8) 100%), url("/bank-assets/sector-education.jpg")',
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#f9e9b1]">
              Call to action
            </p>
            <h3 className="mt-2 text-2xl font-black text-white md:text-3xl">
              ابدأ بخطوة اليوم، وحقق خطتك المالية مع مؤسسة موثوقة
            </h3>
          </div>
          <button className="rounded-full border border-[#f7e1a1]/80 bg-[linear-gradient(135deg,_#f8dd96_0%,_#e3b343_35%,_#be8d1f_100%)] px-6 py-3.5 text-sm font-black text-[#142c26] shadow-[0_16px_36px_rgba(230,177,62,0.45)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_42px_rgba(230,177,62,0.52)]">
            ابدأ الآن
          </button>
        </div>
      </div>

      <footer className="overflow-hidden rounded-[26px] border border-amber-100 bg-[linear-gradient(135deg,rgba(255,255,255,0.90),rgba(231,244,236,0.88))] p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-[#f6df9d] via-[#d7b05a] to-[#0f4f39] p-2.5 ring-1 ring-amber-200/60">
              <img
                src="/logo.png"
                alt="شعار المشروع"
                className="h-12 w-12 object-contain drop-shadow-[0_5px_10px_rgba(10,32,21,0.25)]"
              />
            </div>
            <div>
              <p className="text-sm font-black text-emerald-950">
                البنك الوقفي للتنمية المستدامة
              </p>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700">
                Institutional finance • Waqf • Sustainability
              </p>
            </div>
          </div>

          <div className="text-left text-[10px] font-semibold leading-6 text-slate-500 md:text-right">
            <div>الاستشارة والتمويل والاستثمار في خدمة المجتمع</div>
            <div>خدمات للأفراد • الشركات • المؤسسات • المشاريع المشتركة</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
