import React from 'react';
import { useI18n } from './i18n';
import type { FinancingStatus, Role } from './types';

export const Card: React.FC<{ title?: string; children: React.ReactNode; className?: string }> = ({
  title,
  children,
  className = '',
}) => (
  <div className={`rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm ${className}`}>
    {title && <h3 className="mb-3 text-base font-bold text-emerald-900">{title}</h3>}
    {children}
  </div>
);

export const KPI: React.FC<{ label: string; value: string; tone?: 'green' | 'gold' | 'amber' | 'red' }> = ({
  label,
  value,
  tone = 'green',
}) => {
  const tones: Record<string, string> = {
    green: 'bg-emerald-800 text-emerald-50',
    gold: 'bg-amber-600 text-amber-50',
    amber: 'bg-amber-100 text-amber-900 border border-amber-300',
    red: 'bg-red-100 text-red-800 border border-red-300',
  };
  return (
    <div className={`rounded-xl p-4 shadow-sm ${tones[tone]}`}>
      <div className="text-xs font-semibold opacity-80">{label}</div>
      <div className="mt-1 text-xl font-extrabold tracking-tight">{value}</div>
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
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100';

export const btn =
  'rounded-lg bg-emerald-800 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50';

export const btnGold =
  'rounded-lg bg-amber-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50';

export const btnGhost =
  'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-600 hover:text-emerald-800';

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
  <div className="overflow-x-auto rounded-xl border border-slate-200">
    <table className="w-full min-w-[640px] text-start text-sm">
      <thead>
        <tr className="bg-emerald-900 text-white">
          {head.map((h, i) => (
            <th key={i} className="px-3 py-2.5 text-start font-bold">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 bg-white">{children}</tbody>
    </table>
  </div>
);

export const Empty: React.FC<{ text: string }> = ({ text }) => (
  <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">{text}</div>
);
