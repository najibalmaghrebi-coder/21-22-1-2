import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Lang } from './types';

const dict = {
  appName: { ar: 'البنك الوقفي للتنمية المستدامة', en: 'Waqf Sustainable Development Bank' },
  appTag: { ar: 'وساطة مالية مزدوجة بضوابط شرعية', en: 'Dual financial intermediation under Shariah' },
  // nav
  dashboard: { ar: 'لوحة القيادة', en: 'Dashboard' },
  endowments: { ar: 'الأموال الوقفية', en: 'Waqf Endowments' },
  accounts: { ar: 'الحسابات والمودعون', en: 'Accounts & Depositors' },
  financings: { ar: 'التمويلات الإسلامية', en: 'Islamic Financings' },
  projects: { ar: 'المشاريع التنموية', en: 'Development Projects' },
  shariahPg: { ar: 'الحوكمة الشرعية', en: 'Shariah Governance' },
  ledger: { ar: 'دفتر الأستاذ', en: 'General Ledger' },
  adminPg: { ar: 'إدارة النظام', en: 'System Administration' },
  logout: { ar: 'تسجيل الخروج', en: 'Sign out' },
  // roles
  admin: { ar: 'مدير النظام', en: 'System Admin' },
  executive: { ar: 'إدارة تنفيذية', en: 'Executive' },
  accountant: { ar: 'محاسب', en: 'Accountant' },
  operations: { ar: 'عمليات', en: 'Operations' },
  shariah: { ar: 'هيئة شرعية', en: 'Shariah Board' },
  auditor: { ar: 'رقابة وتدقيق', en: 'Auditor' },
  // common
  add: { ar: 'إضافة', en: 'Add' },
  save: { ar: 'حفظ', en: 'Save' },
  cancel: { ar: 'إلغاء', en: 'Cancel' },
  total: { ar: 'الإجمالي', en: 'Total' },
  status: { ar: 'الحالة', en: 'Status' },
  actions: { ar: 'إجراءات', en: 'Actions' },
  name: { ar: 'الاسم', en: 'Name' },
  value: { ar: 'القيمة', en: 'Value' },
  kind: { ar: 'النوع', en: 'Type' },
  notes: { ar: 'ملاحظات', en: 'Notes' },
  date: { ar: 'التاريخ', en: 'Date' },
  description: { ar: 'الوصف', en: 'Description' },
  amount: { ar: 'المبلغ', en: 'Amount' },
  details: { ar: 'التفاصيل', en: 'Details' },
  close: { ar: 'إغلاق', en: 'Close' },
  submit: { ar: 'إرسال', en: 'Submit' },
  approve: { ar: 'اعتماد', en: 'Approve' },
  reject: { ar: 'رفض', en: 'Reject' },
  activate: { ar: 'تفعيل', en: 'Activate' },
  complete: { ar: 'إتمام', en: 'Completed' },
  deniedByRole: { ar: 'لا تملك صلاحية هذه العملية', en: 'You are not authorized for this action' },
  // dashboard
  kpiEndowments: { ar: 'إجمالي الأصول الوقفية', en: 'Total Waqf Assets' },
  kpiReturns: { ar: 'العوائد المسجلة', en: 'Recorded Returns' },
  kpiActive: { ar: 'تمويلات نشطة (أصل)', en: 'Active Financings (principal)' },
  kpiBeneficiaries: { ar: 'المستفيدون', en: 'Beneficiaries' },
  kpiBudget: { ar: 'موازنة المشاريع', en: 'Projects Budget' },
  kpiPending: { ar: 'بانتظار الاعتماد الشرعي', en: 'Awaiting Shariah approval' },
  bySector: { ar: 'توزيع المشاريع حسب القطاع', en: 'Projects by sector' },
  byFinancing: { ar: 'التمويلات حسب الحالة', en: 'Financings by status' },
  pendingQueue: { ar: 'طابور الاعتمادات الشرعية', en: 'Shariah approval queue' },
  noPending: { ar: 'لا توجد معاملات معلقة', en: 'No pending transactions' },
  // endowments
  waqif: { ar: 'الواقف', en: 'Waqif (endower)' },
  cash: { ar: 'نقدي', en: 'Cash' },
  inkind: { ar: 'عيني', en: 'In-kind' },
  perpetual: { ar: 'مؤبد', en: 'Perpetual' },
  temporary: { ar: 'غير مؤبد', en: 'Temporary' },
  quarter: { ar: 'ربع', en: 'Quarter' },
  ratios: { ar: 'نصاب التوزيع (تطوير/مشاريع/واقف)', en: 'Allocation ratios (dev/projects/waqif)' },
  allocation: { ar: 'تخصيص العائد', en: 'Return allocation' },
  newEndowment: { ar: 'تسجيل وقف جديد', en: 'Register new endowment' },
  assetKind: { ar: 'نوع الأصل', en: 'Asset type' },
  assetDesc: { ar: 'وصف الأصل', en: 'Asset description' },
  devPct: { ar: 'نصاب التطوير %', en: 'Development %' },
  projPct: { ar: 'نصاب المشاريع %', en: 'Projects %' },
  waqifPct: { ar: 'نصاب الواقف %', en: 'Waqif %' },
  // accounts
  accountNo: { ar: 'رقم الحساب', en: 'Account No.' },
  holder: { ar: 'صاحب الحساب', en: 'Account holder' },
  holderKind: { ar: 'صفة الحساب', en: 'Holder type' },
  balance: { ar: 'الرصيد', en: 'Balance' },
  biometric: { ar: 'بصمة بيومترية', en: 'Biometric' },
  nationalId: { ar: 'الهوية', en: 'National ID' },
  phone: { ar: 'الهاتف', en: 'Phone' },
  waqifAcc: { ar: 'واقف', en: 'Waqif' },
  depositor: { ar: 'مودع', en: 'Depositor' },
  beneficiary: { ar: 'مستفيد', en: 'Beneficiary' },
  newAccount: { ar: 'فتح حساب جديد', en: 'Open new account' },
  frozen: { ar: 'مجمّد', en: 'Frozen' },
  active: { ar: 'نشط', en: 'Active' },
  // financings
  refNo: { ar: 'الرقم المرجعي', en: 'Reference' },
  financingKind: { ar: 'الصفة الشرعية', en: 'Shariah contract' },
  murabaha: { ar: 'مرابحة', en: 'Murabaha' },
  musharaka: { ar: 'مشاركة', en: 'Musharaka' },
  mudaraba: { ar: 'مضاربة', en: 'Mudaraba' },
  istisnaa: { ar: 'استصناع', en: 'Istisnaa' },
  qard_hasan: { ar: 'قرض حسن', en: 'Qard Hasan' },
  client: { ar: 'العميل', en: 'Client' },
  principal: { ar: 'أصل التمويل', en: 'Principal' },
  profitRate: { ar: 'نسبة الربح %', en: 'Profit rate %' },
  term: { ar: 'المدة (شهر)', en: 'Term (months)' },
  justification: { ar: 'المبررات الشرعية', en: 'Shariah justification' },
  newFinancing: { ar: 'طلب تمويل جديد', en: 'New financing request' },
  schedule: { ar: 'جدول السداد', en: 'Repayment schedule' },
  expectedProfit: { ar: 'الربح المتوقع', en: 'Expected profit' },
  payable: { ar: 'إجمالي المستحق', en: 'Total payable' },
  draft: { ar: 'مسودة', en: 'Draft' },
  pending: { ar: 'بانتظار الاعتماد', en: 'Pending approval' },
  approved: { ar: 'معتمد', en: 'Approved' },
  rejected: { ar: 'مرفوض', en: 'Rejected' },
  completed: { ar: 'مكتمل', en: 'Completed' },
  gateNotice: {
    ar: 'لا يمكن اعتماد أو تفعيل أي تمويل دون قرار شرعي معتمد — بوابة مفروضة في قاعدة البيانات',
    en: 'No financing can be approved or activated without an approved Shariah review — enforced at database level',
  },
  // projects
  sector: { ar: 'القطاع', en: 'Sector' },
  agriculture: { ar: 'الزراعة', en: 'Agriculture' },
  health: { ar: 'الصحة', en: 'Health' },
  education: { ar: 'التعليم', en: 'Education' },
  water: { ar: 'المياه', en: 'Water' },
  energy: { ar: 'الطاقة', en: 'Energy' },
  sme: { ar: 'المشاريع الصغيرة', en: 'SMEs' },
  sdg: { ar: 'هدف التنمية المستدامة', en: 'SDG' },
  budget: { ar: 'الموازنة', en: 'Budget' },
  spent: { ar: 'المنصرف', en: 'Spent' },
  beneficiaries: { ar: 'المستفيدون', en: 'Beneficiaries' },
  planned: { ar: 'مخطط', en: 'Planned' },
  newProject: { ar: 'مشروع جديد', en: 'New project' },
  // shariah
  reviewQueue: { ar: 'طلبات بانتظار المراجعة الشرعية', en: 'Financings awaiting Shariah review' },
  reviewHistory: { ar: 'سجل القرارات الشرعية', en: 'Shariah decisions log' },
  decisionNote: { ar: 'ملاحظة القرار', en: 'Decision note' },
  reviewer: { ar: 'المراجع', en: 'Reviewer' },
  decision: { ar: 'القرار', en: 'Decision' },
  // ledger
  ledgerNote: {
    ar: 'دفتر غير قابل للتعديل (Append-Only): يُمنع تعديل أو حذف أي قيد — التصحيح بقيود عكسية فقط',
    en: 'Append-only ledger: entries can never be edited or deleted — corrections via reversal entries only',
  },
  debit: { ar: 'مدين', en: 'Debit' },
  credit: { ar: 'دائن', en: 'Credit' },
  category: { ar: 'التصنيف', en: 'Category' },
  accountRef: { ar: 'مرجع الحساب', en: 'Account ref' },
  newEntry: { ar: 'قيد جديد (مزدوج)', en: 'New entry (double-entry)' },
  debitRef: { ar: 'مرجع الطرف المدين', en: 'Debit side ref' },
  creditRef: { ar: 'مرجع الطرف الدائن', en: 'Credit side ref' },
  reversal: { ar: 'قيد عكسي', en: 'Reversal' },
  reversalOf: { ar: 'عكسي للقيد', en: 'Reversal of entry' },
  cat_waqf_in: { ar: 'قبض وقف', en: 'Waqf in' },
  cat_deposit: { ar: 'إيداع', en: 'Deposit' },
  cat_return: { ar: 'عوائد', en: 'Return' },
  cat_disbursement: { ar: 'صرف تمويل', en: 'Disbursement' },
  cat_repayment: { ar: 'تحصيل سداد', en: 'Repayment' },
  cat_reversal: { ar: 'قيد عكسي', en: 'Reversal' },
  cat_allocation: { ar: 'تخصيص', en: 'Allocation' },
  cat_adjustment: { ar: 'تسوية', en: 'Adjustment' },
  // admin
  users: { ar: 'المستخدمون والأدوار', en: 'Users & roles' },
  changeRole: { ar: 'تغيير الدور', en: 'Change role' },
  auditLog: { ar: 'سجل التدقيق', en: 'Audit log' },
  demoAccounts: { ar: 'حسابات تجريبية (كلمة المرور: Waqf@2026)', en: 'Demo accounts (password: Waqf@2026)' },
  systemUser: { ar: 'المستخدم', en: 'User' },
  entity: { ar: 'الكيان', en: 'Entity' },
  action: { ar: 'الإجراء', en: 'Action' },
  // login
  signIn: { ar: 'تسجيل الدخول', en: 'Sign in' },
  loginHint: {
    ar: 'استخدم أحد الحسابات التجريبية للدخول بحسب دورك',
    en: 'Use one of the demo accounts according to your role',
  },
} as const;

export type Key = keyof typeof dict;

interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: Key) => string;
}

const Ctx = createContext<I18nCtx>({ lang: 'ar', setLang: () => {}, t: (k) => k });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('waqf-lang') as Lang) || 'ar');
  useEffect(() => {
    localStorage.setItem('waqf-lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  const t = (k: Key) => dict[k]?.[lang] ?? String(k);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
