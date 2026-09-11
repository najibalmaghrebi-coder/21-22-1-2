import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Endowment, Financing, LedgerEntry, Project, SocialFund, Sukuk } from '../lib/types';
import { money } from '../lib/finance';
import { useI18n } from '../lib/i18n';
import { Badge, Bar, Card, Empty, KPI, Table, statusTone } from '../lib/ui';

export default function Dashboard() {
  const { t } = useI18n();
  const [endowments, setEndowments] = useState<Endowment[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [financings, setFinancings] = useState<Financing[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [sukuk, setSukuk] = useState<Sukuk[]>([]);
  const [funds, setFunds] = useState<SocialFund[]>([]);

  useEffect(() => {
    supabase.from('endowments').select('*').then((r) => r.data && setEndowments(r.data));
    supabase.from('projects').select('*').then((r) => r.data && setProjects(r.data));
    supabase.from('financings').select('*').then((r) => r.data && setFinancings(r.data));
    supabase.from('ledger_entries').select('*').order('id', { ascending: false }).limit(500).then((r) => r.data && setLedger(r.data));
    supabase.from('sukuk').select('*').then((r) => r.data && setSukuk(r.data));
    supabase.from('social_funds').select('*').then((r) => r.data && setFunds(r.data));
  }, []);

  const totalWaqf = endowments.reduce((s, e) => s + e.value, 0);
  // returns include both direct returns and posted waqf return allocations
  const returns = ledger
    .filter((l) => l.category === 'return' || l.category === 'allocation')
    .reduce((s, l) => s + l.debit, 0);
  const activePrincipal = financings.filter((f) => f.status === 'active').reduce((s, f) => s + f.principal, 0);
  const budget = projects.reduce((s, p) => s + p.budget, 0);
  const beneficiaries = projects.reduce((s, p) => s + p.beneficiaries, 0);
  const pending = financings.filter((f) => f.status === 'pending');
  const sukukWallet = sukuk.reduce((s, k) => s + k.unit_price * k.subscribed, 0);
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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-8">
        <KPI label={t('kpiEndowments')} value={money(totalWaqf)} />
        <KPI label={t('kpiReturns')} value={money(returns)} tone="gold" />
        <KPI label={t('kpiActive')} value={money(activePrincipal)} />
        <KPI label={t('kpiBeneficiaries')} value={new Intl.NumberFormat('en-US').format(beneficiaries)} tone="gold" />
        <KPI label={t('kpiBudget')} value={money(budget)} />
        <KPI label={t('kpiPending')} value={String(pending.length)} tone={pending.length ? 'amber' : 'green'} />
        <KPI label={t('sukuk')} value={money(sukukWallet)} tone="gold" />
        <KPI label={t('funds')} value={money(fundsTotal)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t('bySector')}>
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

        <Card title={t('byFinancing')}>
          <div className="flex flex-wrap gap-2">
            {byStatus.map(([s, n]) => (
              <Badge key={s} tone={statusTone(s as never)}>
                {t(s as never)}: {n}
              </Badge>
            ))}
          </div>
          <div className="mt-4">
            <div className="mb-2 text-xs font-bold text-amber-700">⚠ {t('gateNotice')}</div>
            <Table head={[t('refNo'), t('financingKind'), t('principal'), t('status')]}>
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
                  <td colSpan={4} className="px-3 py-4 text-center text-slate-400">
                    {t('noPending')}
                  </td>
                </tr>
              )}
            </Table>
            {pending.length === 0 && <Empty text={t('noPending')} />}
          </div>
        </Card>
      </div>
    </div>
  );
}
