import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { SocialFund, Sukuk } from '../lib/types';
import { money } from '../lib/finance';
import { useI18n } from '../lib/i18n';
import { Badge, Bar, Card, Field, Modal, Table, btn, btnGhost, inputCls } from '../lib/ui';
import { errText, logAudit } from '../lib/db';
import type { Perms } from '../lib/finance';

const blankSukuk = { name: '', name_en: '', unit_price: 100000, units: 1000, return_rate: 5, notes: '' };

export default function SukukPage({ perms }: { perms: Perms }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<Sukuk[]>([]);
  const [funds, setFunds] = useState<SocialFund[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blankSukuk);
  const [fundAmt, setFundAmt] = useState<Record<string, number>>({});
  const [error, setError] = useState('');

  const load = () => {
    supabase.from('sukuk').select('*').order('created_at').then((r) => r.data && setRows(r.data));
    supabase.from('social_funds').select('*').order('kind').then((r) => r.data && setFunds(r.data));
  };
  useEffect(() => {
    load();
  }, []);

  const submitSukuk = async () => {
    setError('');
    if (!form.name || form.units <= 0 || form.unit_price <= 0)
      return setError('الاسم والوحدات والسعر مطلوبة | Name, units and price are required');
    const { error: e } = await supabase.from('sukuk').insert(form);
    if (e) return setError(errText(e));
    await logAudit('create', 'sukuk', form.name);
    setOpen(false);
    setForm(blankSukuk);
    load();
  };

  const subscribe = async (s: Sukuk, n = 1) => {
    setError('');
    if (s.status !== 'open' || s.subscribed + n > s.units) return setError('الاشتراك غير متاح | Subscription unavailable');
    const { error: e } = await supabase
      .from('sukuk')
      .update({ subscribed: s.subscribed + n, status: s.subscribed + n >= s.units ? 'closed' : 'open' })
      .eq('id', s.id);
    if (e) return setError(errText(e));
    await supabase.from('ledger_entries').insert([
      { description: `اشتراك صكوك ${s.name} — ${n} وحدة`, category: 'deposit', account_ref: `SUKUK-${s.id.slice(0, 8)}`, debit: n * s.unit_price, credit: 0 },
      { description: `اشتراك صكوك ${s.name} — ${n} وحدة`, category: 'deposit', account_ref: 'BANK-CASH', debit: 0, credit: n * s.unit_price },
    ]);
    await logAudit('sukuk_subscribe', 'sukuk', s.name, { units: n });
    load();
  };

  const moveFund = async (f: SocialFund, dir: 'in' | 'out') => {
    setError('');
    const amt = fundAmt[f.id] || 0;
    if (amt <= 0) return;
    if (dir === 'out' && f.balance < amt) return setError('الرصيد لا يكفي | Insufficient balance');
    const { error: e } = await supabase
      .from('social_funds')
      .update({ balance: dir === 'in' ? f.balance + amt : f.balance - amt })
      .eq('id', f.id);
    if (e) return setError(errText(e));
    await supabase.from('ledger_entries').insert([
      {
        description: `${dir === 'in' ? t('depositFund') : t('disburseFund')} — ${f.name}`,
        category: dir === 'in' ? 'deposit' : 'adjustment',
        account_ref: `FUND-${f.kind.toUpperCase()}`,
        debit: dir === 'in' ? amt : 0,
        credit: dir === 'in' ? 0 : amt,
      },
      {
        description: `${dir === 'in' ? t('depositFund') : t('disburseFund')} — ${f.name}`,
        category: dir === 'in' ? 'deposit' : 'adjustment',
        account_ref: 'BANK-CASH',
        debit: dir === 'in' ? 0 : amt,
        credit: dir === 'in' ? amt : 0,
      },
    ]);
    await logAudit(`fund_${dir}`, 'social_fund', f.name, { amount: amt });
    setFundAmt({ ...fundAmt, [f.id]: 0 });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-emerald-900">{t('sukukPg')}</h2>
        {perms.editRecords && (
          <button className={btn} onClick={() => setOpen(true)}>
            + {t('sukuk')}
          </button>
        )}
      </div>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      <Card title={t('sukuk')}>
        <Table head={[t('name'), t('unitPrice'), t('units'), t('subscribed'), t('profitRate'), t('status'), t('actions')]}>
          {rows.map((s) => (
            <tr key={s.id}>
              <td className="px-3 py-2.5 font-bold text-slate-800">
                {s.name}
                {s.notes && <div className="text-xs font-normal text-slate-400">{s.notes}</div>}
              </td>
              <td className="px-3 py-2.5">{money(s.unit_price)}</td>
              <td className="px-3 py-2.5">{new Intl.NumberFormat('en-US').format(s.units)}</td>
              <td className="px-3 py-2.5">
                <div className="mb-1 font-semibold">{s.subscribed.toLocaleString('en-US')}</div>
                <Bar pct={(s.subscribed / s.units) * 100} tone="bg-amber-500" />
              </td>
              <td className="px-3 py-2.5">{s.return_rate}%</td>
              <td className="px-3 py-2.5">
                <Badge tone={s.status === 'open' ? 'green' : s.status === 'closed' ? 'gold' : 'gray'}>{t(s.status)}</Badge>
              </td>
              <td className="px-3 py-2.5">
                {perms.createFinancing && s.status === 'open' && (
                  <button className={btnGhost} onClick={() => subscribe(s, 1)}>
                    + {t('subscribe')}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title={t('funds')}>
        <div className="grid gap-4 md:grid-cols-3">
          {funds.map((f) => (
            <div key={f.id} className="rounded-xl border border-emerald-900/10 bg-emerald-50/50 p-4">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-extrabold text-emerald-900">{f.name}</span>
                <Badge tone={f.kind === 'zakat' ? 'green' : f.kind === 'donation' ? 'blue' : 'gold'}>{t(f.kind)}</Badge>
              </div>
              <div className="mb-3 text-lg font-extrabold text-slate-800">{money(f.balance)}</div>
              {perms.ledgerInsert && (
                <div className="flex gap-2">
                  <input
                    type="number"
                    className={`${inputCls} flex-1`}
                    value={fundAmt[f.id] ?? ''}
                    onChange={(e) => setFundAmt({ ...fundAmt, [f.id]: +e.target.value })}
                    placeholder="0"
                  />
                  <button className={btnGhost} onClick={() => moveFund(f, 'in')}>
                    + {t('depositFund')}
                  </button>
                  <button className={btnGhost} onClick={() => moveFund(f, 'out')}>
                    − {t('disburseFund')}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={t('sukuk')}>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('name')}>
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Name (EN)">
            <input className={inputCls} value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
          </Field>
          <Field label={t('unitPrice')}>
            <input type="number" className={inputCls} value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: +e.target.value })} />
          </Field>
          <Field label={t('units')}>
            <input type="number" className={inputCls} value={form.units} onChange={(e) => setForm({ ...form, units: +e.target.value })} />
          </Field>
          <Field label={t('profitRate')}>
            <input type="number" step="0.5" className={inputCls} value={form.return_rate} onChange={(e) => setForm({ ...form, return_rate: +e.target.value })} />
          </Field>
          <Field label={t('notes')}>
            <input className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </div>
        <div className="mt-4 flex justify-end">
          <button className={btn} onClick={submitSukuk}>
            {t('save')}
          </button>
        </div>
      </Modal>
    </div>
  );
}
