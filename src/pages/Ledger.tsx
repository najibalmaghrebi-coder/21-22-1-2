import React, { useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { LedgerEntry, LedgerCategory } from '../lib/types';
import { dateFmt, money } from '../lib/finance';
import { useI18n } from '../lib/i18n';
import { Card, Field, Table, btn, btnGhost, inputCls } from '../lib/ui';
import { errText, logAudit } from '../lib/db';
import type { Perms } from '../lib/finance';

const CATS: LedgerCategory[] = ['waqf_in', 'deposit', 'return', 'disbursement', 'repayment', 'reversal', 'allocation', 'adjustment'];

const blank = { description: '', category: 'deposit' as LedgerCategory, debitRef: '', creditRef: '', amount: 0 };

export default function Ledger({ perms }: { perms: Perms }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<LedgerEntry[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [testMsg, setTestMsg] = useState('');
  const [chainMsg, setChainMsg] = useState('');
  const [showReports, setShowReports] = useState(false);

  React.useEffect(() => {
    supabase.from('ledger_entries').select('*').order('id', { ascending: false }).limit(300).then((r) => r.data && setRows(r.data));
  }, []);

  const totalD = rows.reduce((s, r) => s + r.debit, 0);
  const totalC = rows.reduce((s, r) => s + r.credit, 0);

  const trialBalance = useMemo(() => {
    const m = new Map<string, { d: number; c: number }>();
    rows.forEach((r) => {
      const cur = m.get(r.account_ref) ?? { d: 0, c: 0 };
      cur.d += r.debit;
      cur.c += r.credit;
      m.set(r.account_ref, cur);
    });
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [rows]);

  const exportCsv = () => {
    const head = 'id,date,description,category,account_ref,debit,credit\n';
    const body = rows
      .slice()
      .reverse()
      .map((r) => [r.id, r.entry_date, `"${r.description.replace(/"/g, '""')}"`, r.category, r.account_ref, r.debit, r.credit].join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF' + head + body], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `waqf-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const verifyChain = async () => {
    setChainMsg('');
    const { data, error: e } = await supabase.rpc('verify_ledger_chain');
    if (e) return setChainMsg(`✗ ${errText(e)}`);
    const v = data as { valid: boolean; entries?: number; broken_at?: number };
    setChainMsg(v.valid ? `✓ ${t('chainValid')} (${v.entries})` : `✗ ${t('chainBroken')} #${v.broken_at}`);
    await logAudit('ledger_chain_verify', 'ledger', '', { valid: v.valid });
  };

  const load = () => supabase.from('ledger_entries').select('*').order('id', { ascending: false }).limit(300).then((r) => r.data && setRows(r.data));

  const submitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.description || form.amount <= 0 || !form.debitRef || !form.creditRef)
      return setError('جميع حقول القيد المزدوج مطلوبة | All double-entry fields are required');
    const { error: e1 } = await supabase.from('ledger_entries').insert([
      { description: form.description, category: form.category, account_ref: form.debitRef, debit: form.amount, credit: 0 },
      { description: form.description, category: form.category, account_ref: form.creditRef, debit: 0, credit: form.amount },
    ]);
    if (e1) return setError(errText(e1));
    await logAudit('ledger_entry', 'ledger', form.debitRef, { amount: form.amount, category: form.category });
    setOpen(false);
    setForm(blank);
    load();
  };

  const reverse = async (row: LedgerEntry) => {
    setError('');
    // one exact offsetting row: a debit row is reversed by a credit row on the same ref, and vice versa
    const isDebit = row.debit > 0;
    const { error: e } = await supabase.from('ledger_entries').insert({
      description: `${t('reversalOf')} #${row.id} — ${row.description}`,
      category: 'reversal',
      account_ref: row.account_ref,
      debit: isDebit ? 0 : row.credit,
      credit: isDebit ? row.debit : 0,
      ref_type: 'reversal',
      ref_id: null,
    });
    if (e) return setError(errText(e));
    await logAudit('ledger_reversal', 'ledger', String(row.id));
    load();
  };

  const tryTamper = async (row: LedgerEntry) => {
    setTestMsg('');
    const { error: e } = await supabase.from('ledger_entries').update({ debit: row.debit === 1 ? 2 : 1 }).eq('id', row.id);
    // RLS may hide the row (no error) — verify the stored value is unchanged either way
    const { data } = await supabase.from('ledger_entries').select('debit,credit').eq('id', row.id).single();
    const intact = !!data && data.debit === row.debit && data.credit === row.credit;
    setTestMsg(
      intact
        ? `✓ ${t('ledgerNote')}`
        : `✗ ${e ? errText(e) : 'tamper detected'}`,
    );
    await logAudit('ledger_tamper_test', 'ledger', String(row.id), { blocked: intact });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-extrabold text-emerald-900">{t('ledger')}</h2>
        <div className="flex flex-wrap gap-2">
          <button className={btnGhost} onClick={() => setShowReports(!showReports)}>
            📊 {t('reports')}
          </button>
          <button className={btnGhost} onClick={exportCsv}>
            ⬇ {t('exportCsv')}
          </button>
          <button className={btnGhost} onClick={verifyChain}>
            🔗 {t('verifyChain')}
          </button>
          {perms.ledgerInsert && (
            <button className={btn} onClick={() => setOpen(true)}>
              + {t('newEntry')}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs font-bold text-sky-900">🔒 {t('ledgerNote')}</div>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
      {testMsg && <p className="rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{testMsg}</p>}
      {chainMsg && <p className="rounded-lg bg-indigo-50 p-3 text-sm font-semibold text-indigo-800">{chainMsg}</p>}

      {showReports && (
        <Card title={t('trialBalance')}>
          <div className="mb-2 flex items-center justify-between">
            {(() => {
              const d = trialBalance.reduce((s, [, v]) => s + v.d, 0);
              const c = trialBalance.reduce((s, [, v]) => s + v.c, 0);
              const balanced = Math.abs(d - c) < 0.01;
              return (
                <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${balanced ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                  {balanced ? '✓ ' + t('chainValid').split('—')[0].trim() + ' — ' + t('trialBalance') : '✗ ' + (d - c).toFixed(2)}
                </span>
              );
            })()}
            <button className={btnGhost} onClick={() => window.print()}>
              🖨 {t('print')}
            </button>
          </div>
          <Table head={[t('accountRef'), t('debit'), t('credit')]}>
            {trialBalance.map(([ref, v]) => (
              <tr key={ref}>
                <td className="px-3 py-2 font-mono text-xs">{ref}</td>
                <td className="px-3 py-2 font-semibold text-emerald-800">{money(v.d)}</td>
                <td className="px-3 py-2 font-semibold text-amber-700">{money(v.c)}</td>
              </tr>
            ))}
            <tr className="bg-slate-50 font-extrabold">
              <td className="px-3 py-2">{t('total')}</td>
              <td className="px-3 py-2 text-emerald-800">{money(trialBalance.reduce((s, [, v]) => s + v.d, 0))}</td>
              <td className="px-3 py-2 text-amber-700">{money(trialBalance.reduce((s, [, v]) => s + v.c, 0))}</td>
            </tr>
          </Table>
        </Card>
      )}

      <Card>
        <Table head={['#', t('date'), t('description'), t('category'), t('accountRef'), t('debit'), t('credit'), t('actions')]}>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="px-3 py-2 font-mono text-[10px] text-slate-400">{r.id}</td>
              <td className="px-3 py-2 text-xs">{dateFmt(r.entry_date)}</td>
              <td className="px-3 py-2">{r.description}</td>
              <td className="px-3 py-2">
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{t(`cat_${r.category}` as never)}</span>
              </td>
              <td className="px-3 py-2 font-mono text-xs">{r.account_ref}</td>
              <td className="px-3 py-2 font-semibold text-emerald-800">{r.debit ? money(r.debit) : ''}</td>
              <td className="px-3 py-2 font-semibold text-amber-700">{r.credit ? money(r.credit) : ''}</td>
              <td className="px-3 py-2">
                <div className="flex gap-1">
                  {perms.ledgerInsert && (
                    <button className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-500 hover:border-amber-500 hover:text-amber-600" onClick={() => reverse(r)}>
                      ↺ {t('reversal')}
                    </button>
                  )}
                  <button className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-400 hover:border-red-400 hover:text-red-600" onClick={() => tryTamper(r)} title="security test: attempt edit">
                    ✎?
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
        <div className="mt-3 flex justify-end gap-6 text-sm font-extrabold">
          <span className="text-emerald-800">
            {t('debit')}: {money(totalD)}
          </span>
          <span className="text-amber-700">
            {t('credit')}: {money(totalC)}
          </span>
        </div>
      </Card>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setOpen(false)}>
          <form className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()} onSubmit={submitEntry}>
            <h3 className="mb-4 text-lg font-extrabold text-emerald-900">{t('newEntry')}</h3>
            <div className="space-y-3">
              <Field label={t('description')}>
                <input className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </Field>
              <Field label={t('category')}>
                <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as LedgerCategory })}>
                  {CATS.map((c) => (
                    <option key={c} value={c}>
                      {t(`cat_${c}` as never)}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t('debitRef')}>
                  <input className={inputCls} value={form.debitRef} onChange={(e) => setForm({ ...form, debitRef: e.target.value })} placeholder="WAQF-001 / F-2026-001" />
                </Field>
                <Field label={t('creditRef')}>
                  <input className={inputCls} value={form.creditRef} onChange={(e) => setForm({ ...form, creditRef: e.target.value })} />
                </Field>
              </div>
              <Field label={t('amount')}>
                <input type="number" className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: +e.target.value })} />
              </Field>
            </div>
            {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-700">{error}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="rounded-lg px-4 py-2 text-sm font-bold text-slate-500" onClick={() => setOpen(false)}>
                {t('cancel')}
              </button>
              <button type="submit" className={btn}>
                {t('save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
