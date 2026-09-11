import type { Financing, FinancingKind, Role, Sector } from './types';

export const money = (n: number) => {
  const lang = (typeof document !== 'undefined' && document.documentElement.lang) || 'ar';
  const num = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n || 0);
  return lang === 'ar' ? `${num} ر.ي` : `YER ${num}`;
};

export const dateFmt = (s?: string | null) =>
  s ? new Date(s).toISOString().slice(0, 10) : '—';

export const KINDS: FinancingKind[] = ['murabaha', 'musharaka', 'mudaraba', 'istisnaa', 'qard_hasan'];

export const SECTORS: Sector[] = ['agriculture', 'health', 'education', 'water', 'energy', 'sme'];

/** Compute a repayment / profit schedule for a financing contract. */
export function buildSchedule(f: Financing) {
  const rows: { period: string; amount: number; note: string }[] = [];
  const rate = f.profit_rate / 100;

  if (f.kind === 'murabaha' || f.kind === 'istisnaa') {
    const profit = f.principal * rate * (f.term_months / 12);
    const total = f.principal + profit;
    if (f.kind === 'murabaha') {
      const m = total / f.term_months;
      for (let i = 1; i <= f.term_months; i++)
        rows.push({ period: `M${i}`, amount: m, note: '' });
      return { profit, total, rows };
    }
    const q = Math.ceil(f.term_months / 3);
    const inst = total / q;
    for (let i = 1; i <= q; i++) rows.push({ period: `Q${i}`, amount: inst, note: '' });
    return { profit, total, rows };
  }

  if (f.kind === 'qard_hasan') {
    const m = f.principal / f.term_months;
    for (let i = 1; i <= f.term_months; i++)
      rows.push({ period: `M${i}`, amount: m, note: '' });
    return { profit: 0, total: f.principal, rows };
  }

  // musharaka / mudaraba: profit share, no fixed redemption schedule
  const annualProfit = f.principal * rate;
  const years = Math.ceil(f.term_months / 12);
  for (let y = 1; y <= years; y++)
    rows.push({
      period: `Y${y}`,
      amount: annualProfit * (y === years ? (f.term_months - (years - 1) * 12) / 12 : 1),
      note: 'expected_profit_share',
    });
  return { profit: annualProfit * (f.term_months / 12), total: f.principal, rows };
}

/** Waqf return allocation preview by endowment ratios. */
export const allocateReturn = (value: number, ret: number, dev: number, proj: number, waqif: number) => ({
  development: (value * ret * dev) / 10000,
  projects: (value * ret * proj) / 10000,
  waqif: (value * ret * waqif) / 10000,
});

export type Perms = {
  manageUsers: boolean;
  viewAudit: boolean;
  editRecords: boolean; // endowments / accounts / projects
  createFinancing: boolean;
  approveFinancing: boolean;
  shariahDecide: boolean;
  ledgerInsert: boolean;
};

export function permsFor(role: Role | undefined): Perms {
  const r = role ?? 'auditor';
  const admin = r === 'admin';
  const edit = admin || r === 'operations' || r === 'accountant';
  return {
    manageUsers: admin,
    viewAudit: admin || r === 'auditor',
    editRecords: edit,
    createFinancing: admin || r === 'operations',
    approveFinancing: admin || r === 'executive',
    shariahDecide: r === 'shariah' || admin,
    ledgerInsert: admin || r === 'accountant' || r === 'operations',
  };
}
