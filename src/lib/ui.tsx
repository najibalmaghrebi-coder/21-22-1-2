import React from 'react';
import { useI18n } from './i18n';
import type { FinancingStatus, Role } from './types';

export const Card: React.FC<{ title?: string; children: React.ReactNode; className?: string }> = ({
  title,
  children,
  className = '',
}) => (
  <div className={`overflow-hidden rounded-[26px] border border-amber-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(245,248,245,0.96))] p-5 shadow-[0_18px_35px_rgba(15,23,42,0.06)] ring-1 ring-emerald-100 backdrop-blur-sm ${className}`}>
    {title && <h3 className="mb-3 border-b border-emerald-100 pb-2 text-base font-black tracking-[-0.02em] text-emerald-950">{title}</h3>}
    {children}
  </div>
);

export const KPI: React.FC<{ label: string; value: string; tone?: 'green' | 'gold' | 'amber' | 'red' }> = ({
  label,
  value,
  tone = 'green',
}) => {
  const tones: Record<string, string> = {
    green: 'border border-emerald-700/20 bg-[linear-gradient(135deg,_rgba(14,77,57,1)_0%,_rgba(22,103,79,1)_48%,_rgba(13,49,39,1)_100%)] text-emerald-50 shadow-[0_18px_30px_rgba(14,97,75,0.18)]',
    gold: 'border border-amber-200/60 bg-[linear-gradient(135deg,_#f9e9b7_0%,_#e8c973_32%,_#b67e1f_100%)] text-amber-950 shadow-[0_18px_30px_rgba(182,126,31,0.18)]',
    amber: 'border border-amber-300 bg-[linear-gradient(135deg,_#fffaf0_0%,_#fdf0c2_40%,_#f9e9b8_100%)] text-amber-900 shadow-[0_16px_28px_rgba(180,130,45,0.09)]',
    red: 'border border-red-200 bg-[linear-gradient(135deg,_#fff8f8_0%,_#ffe7e7_38%,_#fee2e2_100%)] text-red-800 shadow-[0_16px_28px_rgba(220,38,38,0.08)]',
  };
  return (
    <div className={`rounded-[22px] p-4 ${tones[tone]}`}>
      <div className="text-[10px] font-black uppercase tracking-[0.14em] opacity-80">{label}</div>
      <div className="mt-2 text-[1.15rem] font-black tracking-[-0.04em]">{value}</div>
    </div>
  );
};

const badgeTones: Record<string, string> = {
  green: 'bg-emerald-100 text-emerald-800',
  gold: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-700',
  gray: 'bg-slate-100 text-slate-600',
  blue: 'bg-sky-100 text-sky-800',
};

export const Badge: React.FC<{ tone?: keyof typeof badgeTones; children: React.ReactNode }> = ({
  tone = 'gray',
  children,
}) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeTones[tone]}`}>{children}</span>;

export const statusTone = (s: FinancingStatus): keyof typeof badgeTones =>
  s === 'active' || s === 'approved' ? 'green' : s === 'pending' ? 'gold' : s === 'rejected' ? 'red' : s === 'completed' ? 'blue' : 'gray';

export const roleTone = (r: Role): keyof typeof badgeTones =>
  r === 'admin' ? 'red' : r === 'shariah' ? 'gold' : r === 'auditor' ? 'blue' : 'green';

export const Bar: React.FC<{ pct: number; tone?: string }> = ({ pct, tone = 'bg-emerald-600' }) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
    <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, pct)}%` }} />
  </div>
);

export const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block text-sm">
    <span className="mb-1 block font-semibold text-slate-600">{label}</span>
    {children}
  </label>
);

export const inputCls =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100';

export const btn =
  'rounded-xl bg-[linear-gradient(135deg,_#0d3f31_0%,_#0f5e48_40%,_#0b2f25_100%)] px-4 py-2.5 text-sm font-black text-white shadow-[0_18px_28px_rgba(15,94,72,0.22)] transition hover:translate-y-[-1px] hover:shadow-[0_22px_30px_rgba(15,94,72,0.26)] disabled:cursor-not-allowed disabled:opacity-50';

export const btnGold =
  'rounded-xl bg-[linear-gradient(135deg,_#f9e7b0_0%,_#e0ba5d_35%,_#b9831f_100%)] px-4 py-2.5 text-sm font-black text-[#1f2d1d] shadow-[0_18px_28px_rgba(217,167,58,0.24)] transition hover:translate-y-[-1px] hover:shadow-[0_22px_32px_rgba(217,167,58,0.28)] disabled:cursor-not-allowed disabled:opacity-50';

export const btnGhost =
  'rounded-xl border border-slate-300 bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-emerald-600 hover:text-emerald-800 hover:shadow-[0_12px_20px_rgba(15,94,72,0.08)]';

export const Modal: React.FC<{ open: boolean; onClose: () => void; title: string; children: React.ReactNode }> = ({
  open,
  onClose,
  title,
  children,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="max-h-[88vh] w-full max-w-2xl overflow-auto rounded-xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-emerald-900">{title}</h3>
          <CloseBtn onClose={onClose} />
        </div>
        {children}
      </div>
    </div>
  );
};

const CloseBtn: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useI18n();
  return (
    <button className="text-sm font-bold text-slate-400 hover:text-slate-700" onClick={onClose}>
      {t('close')} ✕
    </button>
  );
};

export const Table: React.FC<{ head: React.ReactNode[]; children: React.ReactNode }> = ({ head, children }) => (
  <div className="overflow-x-auto rounded-[22px] border border-amber-200/60 bg-white shadow-[0_16px_26px_rgba(15,23,42,0.04)]">
    <table className="w-full min-w-[640px] text-start text-sm">
      <thead>
        <tr className="bg-[linear-gradient(135deg,_#0d3b2d_0%,_#114d39_36%,_#b7862d_100%)] text-white">
          {head.map((h, i) => (
            <th key={i} className="px-3 py-3 text-start text-[11px] font-black uppercase tracking-[0.08em]">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 bg-white/80">{children}</tbody>
    </table>
  </div>
);

export const Empty: React.FC<{ text: string }> = ({ text }) => (
  <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">{text}</div>
);
