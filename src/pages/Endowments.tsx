import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { AssetLease, Distribution, Endowment } from '../lib/types';
import { allocateReturn, dateFmt, money } from '../lib/finance';
import { useI18n } from '../lib/i18n';
import { Badge, Card, Field, Modal, Table, btn, btnGhost, inputCls } from '../lib/ui';
import { errText, logAudit } from '../lib/db';
import type { Perms } from '../lib/finance';

const blank = {
  name: '',
  name_en: '',
  waqif_name: '',
  kind: 'cash' as 'cash' | 'inkind',
  asset_kind: '',
  asset_desc: '',
  value: 0,
  status: 'perpetual' as 'perpetual' | 'temporary' | 'quarter',
  end_date: '',
  dev_pct: 25,
  projects_pct: 60,
  waqif_pct: 15,
  notes: '',
};

export default function Endowments({ perms }: { perms: Perms }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<Endowment[]>([]);
  const [dists, setDists] = useState<Distribution[]>([]);
  const [leases, setLeases] = useState<AssetLease[]>([]);
  const [open, setOpen] = useState(false);
  const [distFor, setDistFor] = useState<Endowment | null>(null);
  const [leaseFor, setLeaseFor] = useState<Endowment | null>(null);
  const [distAmt, setDistAmt] = useState(0);
  const [leaseForm, setLeaseForm] = useState({ tenant: '', annual_rent: 0, start_date: '', end_date: '' });
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');

  const load = () => {
    supabase.from('endowments').select('*').order('created_at').then((r) => r.data && setRows(r.data));
    supabase.from('distributions').select('*').order('created_at', { ascending: false }).then((r) => r.data && setDists(r.data));
    supabase.from('asset_leases').select('*').order('created_at', { ascending: false }).then((r) => r.data && setLeases(r.data));
  };
  useEffect(() => {
    load();
  }, []);

  const postLedger = async (description: string, refA: string, refB: string, amount: number, category: 'allocation' | 'adjustment') =>
    supabase.from('ledger_entries').insert([
      { description, category, account_ref: refA, debit: amount, credit: 0 },
      { description, category, account_ref: refB, debit: 0, credit: amount },
    ]);

  const runDistribution = async () => {
    if (!distFor || distAmt <= 0) return;
    setError('');
    const e = distFor;
    // exact split: round first two components, derive the third so parts always sum to total
    const dev = Math.round((distAmt * e.dev_pct) / 100);
    const proj = Math.round((distAmt * e.projects_pct) / 100);
    const waqif = distAmt - dev - proj;
    const desc = `توزيع عوائد وقف: ${e.name}`;
    const ins = await supabase
      .from('distributions')
      .insert({ endowment_id: e.id, total_return: distAmt, dev_amount: dev, projects_amount: proj, waqif_amount: waqif });
    if (ins.error) return setError(errText(ins.error));
    const led = await postLedger(desc, `WAQF-${e.id.slice(0, 8)}`, 'BANK-CASH', distAmt, 'allocation');
    if (led.error) return setError(errText(led.error));
    await logAudit('return_distribution', 'endowment', e.name, { total: distAmt, dev, proj, waqif });
    setDistFor(null);
    setDistAmt(0);
    load();
  };

  const convertToPerpetual = async (e: Endowment) => {
    setError('');
    const waqifShare = (e.value * 0.05 * e.waqif_pct) / 100; // one annual return cycle's waqif share
    const { error: e1 } = await supabase.from('endowments').update({ status: 'perpetual', waqif_pct: 0, projects_pct: e.projects_pct + e.waqif_pct }).eq('id', e.id);
    if (e1) return setError(errText(e1));
    const led = await postLedger(`تحويل حصة الواقف إلى المؤبد — ${e.name}`, `WAQF-${e.id.slice(0, 8)}`, 'WAQF-PERPETUAL', Math.round(waqifShare), 'adjustment');
    if (led.error) return setError(errText(led.error));
    await logAudit('convert_perpetual', 'endowment', e.name);
    load();
  };

  const submit = async () => {
    setError('');
    if (form.dev_pct + form.projects_pct + form.waqif_pct !== 100) {
      setError('نصاب التوزيع يجب أن يساوي 100% | Ratios must sum to 100%');
      return;
    }
    const { error: e } = await supabase.from('endowments').insert(form);
    if (e) return setError(errText(e));
    await logAudit('create', 'endowment', form.name, { value: form.value });
    setOpen(false);
    setForm(blank);
    load();
  };

  const totalValue = rows.reduce((s, e) => s + e.value, 0);
  const perpetualCount = rows.filter((e) => e.status === 'perpetual').length;
  const distributionTotal = dists.reduce((s, d) => s + d.total_return, 0);

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-[30px] border border-amber-200/80 bg-[linear-gradient(135deg,_rgba(14,57,43,0.96)_0%,_rgba(26,97,75,0.92)_42%,_rgba(193,146,46,0.9)_100%)] p-5 text-white shadow-[0_20px_45px_rgba(20,59,46,0.2)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-100/80">Waqf portfolio</p>
            <h2 className="mt-2 text-2xl font-black text-white">{t('endowments')}</h2>
          </div>
          {perms.editRecords && (
            <button className={btn} onClick={() => setOpen(true)}>
              + {t('newEndowment')}
            </button>
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-[20px] border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-100/80">Total value</div>
            <div className="mt-2 text-xl font-black">{money(totalValue)}</div>
          </div>
          <div className="rounded-[20px] border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-100/80">Perpetual</div>
            <div className="mt-2 text-xl font-black">{perpetualCount}</div>
          </div>
          <div className="rounded-[20px] border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-100/80">Allocations</div>
            <div className="mt-2 text-xl font-black">{money(distributionTotal)}</div>
          </div>
        </div>
      </div>

      <Table head={[t('name'), t('waqif'), t('kind'), t('value'), t('status'), t('ratios'), t('allocation'), t('actions')]}>
        {rows.map((e) => {
          const alloc = allocateReturn(e.value, 5, e.dev_pct, e.projects_pct, e.waqif_pct);
          const expired = e.end_date && new Date(e.end_date) < new Date();
          return (
            <tr key={e.id} className="align-top">
              <td className="px-3 py-2.5">
                <div className="font-bold text-slate-800">{e.name}</div>
                {e.name_en && <div className="text-xs text-slate-400">{e.name_en}</div>}
                {e.asset_desc && <div className="mt-1 text-xs text-slate-500">{e.asset_desc}</div>}
              </td>
              <td className="px-3 py-2.5">{e.waqif_name}</td>
              <td className="px-3 py-2.5">
                <Badge tone={e.kind === 'cash' ? 'green' : 'blue'}>{t(e.kind)}</Badge>
              </td>
              <td className="px-3 py-2.5 font-semibold">{money(e.value)}</td>
              <td className="px-3 py-2.5">
                <Badge tone={e.status === 'perpetual' ? 'green' : e.status === 'quarter' ? 'gold' : 'gray'}>
                  {t(e.status)}
                </Badge>
                {e.end_date && (
                  <div className={`mt-1 text-[10px] ${expired ? 'font-bold text-red-600' : 'text-slate-400'}`}>
                    {t('endDate')}: {dateFmt(e.end_date)}
                  </div>
                )}
              </td>
              <td className="px-3 py-2.5 font-mono text-xs">
                {e.dev_pct}/{e.projects_pct}/{e.waqif_pct}
              </td>
              <td className="px-3 py-2.5 text-xs text-slate-500">
                {t('devPct').replace(' %', '')}: {money(alloc.development)} · {t('projects')}: {money(alloc.projects)} ·{' '}
                {t('waqifAcc')}: {money(alloc.waqif)}
                <div className="mt-0.5 text-[10px] text-slate-400">(5% annual return example)</div>
              </td>
              <td className="px-3 py-2.5">
                <div className="flex flex-wrap gap-1">
                  {perms.ledgerInsert && (
                    <button className={btnGhost} onClick={() => setDistFor(e)}>
                      {t('distribute')}
                    </button>
                  )}
                  {perms.editRecords && e.kind === 'inkind' && (
                    <button className={btnGhost} onClick={() => setLeaseFor(e)}>
                      {t('newLease')}
                    </button>
                  )}
                  {perms.editRecords && e.status !== 'perpetual' && (
                    <button className={btnGhost} onClick={() => convertToPerpetual(e)}>
                      {t('convertPerpetual')}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          );
        })}
      </Table>

      {dists.length > 0 && (
        <Card title={`${t('distribute')} — ${dists.length}`}>
          <Table head={[t('date'), t('endowments'), t('totalReturn'), t('devPct'), t('projects'), t('waqifAcc')]}>
            {dists.slice(0, 10).map((d) => {
              const e = rows.find((x) => x.id === d.endowment_id);
              return (
                <tr key={d.id}>
                  <td className="px-3 py-2 text-xs">{dateFmt(d.entry_date)}</td>
                  <td className="px-3 py-2">{e?.name ?? d.endowment_id.slice(0, 8)}</td>
                  <td className="px-3 py-2 font-bold">{money(d.total_return)}</td>
                  <td className="px-3 py-2 text-xs">{money(d.dev_amount)}</td>
                  <td className="px-3 py-2 text-xs">{money(d.projects_amount)}</td>
                  <td className="px-3 py-2 text-xs">{money(d.waqif_amount)}</td>
                </tr>
              );
            })}
          </Table>
        </Card>
      )}

      {leases.length > 0 && (
        <Card title={t('leases')}>
          <Table head={[t('endowments'), t('tenant'), t('annualRent'), t('date'), t('status')]}>
            {leases.map((l) => {
              const e = rows.find((x) => x.id === l.endowment_id);
              return (
                <tr key={l.id}>
                  <td className="px-3 py-2">{e?.name ?? l.endowment_id.slice(0, 8)}</td>
                  <td className="px-3 py-2">{l.tenant}</td>
                  <td className="px-3 py-2 font-semibold">{money(l.annual_rent)}</td>
                  <td className="px-3 py-2 text-xs">
                    {dateFmt(l.start_date)} → {dateFmt(l.end_date)}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={l.status === 'active' ? 'green' : 'gray'}>{l.status}</Badge>
                  </td>
                </tr>
              );
            })}
          </Table>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={t('newEndowment')}>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('name')}>
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Name (EN)">
            <input className={inputCls} value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
          </Field>
          <Field label={t('waqif')}>
            <input className={inputCls} value={form.waqif_name} onChange={(e) => setForm({ ...form, waqif_name: e.target.value })} />
          </Field>
          <Field label={t('value')}>
            <input type="number" className={inputCls} value={form.value} onChange={(e) => setForm({ ...form, value: +e.target.value })} />
          </Field>
          <Field label={t('kind')}>
            <select className={inputCls} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as never })}>
              <option value="cash">{t('cash')}</option>
              <option value="inkind">{t('inkind')}</option>
            </select>
          </Field>
          <Field label={t('status')}>
            <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as never })}>
              <option value="perpetual">{t('perpetual')}</option>
              <option value="temporary">{t('temporary')}</option>
              <option value="quarter">{t('quarter')}</option>
            </select>
          </Field>
          {form.status !== 'perpetual' && (
            <Field label={t('endDate')}>
              <input type="date" className={inputCls} value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </Field>
          )}
          {form.kind === 'inkind' && (
            <>
              <Field label={t('assetKind')}>
                <select className={inputCls} value={form.asset_kind} onChange={(e) => setForm({ ...form, asset_kind: e.target.value })}>
                  <option value="real_estate">Real estate</option>
                  <option value="land">Land</option>
                  <option value="other">Other</option>
                </select>
              </Field>
              <Field label={t('assetDesc')}>
                <input className={inputCls} value={form.asset_desc} onChange={(e) => setForm({ ...form, asset_desc: e.target.value })} />
              </Field>
            </>
          )}
          <Field label={t('devPct')}>
            <input type="number" className={inputCls} value={form.dev_pct} onChange={(e) => setForm({ ...form, dev_pct: +e.target.value })} />
          </Field>
          <Field label={t('projPct')}>
            <input type="number" className={inputCls} value={form.projects_pct} onChange={(e) => setForm({ ...form, projects_pct: +e.target.value })} />
          </Field>
          <Field label={t('waqifPct')}>
            <input type="number" className={inputCls} value={form.waqif_pct} onChange={(e) => setForm({ ...form, waqif_pct: +e.target.value })} />
          </Field>
          <Field label={t('notes')}>
            <input className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </div>
        {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-700">{error}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button className={btn} onClick={submit}>
            {t('save')}
          </button>
        </div>
      </Modal>

      <Modal open={!!distFor} onClose={() => setDistFor(null)} title={distFor ? `${t('distribute')} — ${distFor.name}` : ''}>
        {distFor && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              {t('ratios')}: {distFor.dev_pct}/{distFor.projects_pct}/{distFor.waqif_pct}
            </p>
            <Field label={t('totalReturn')}>
              <input type="number" className={inputCls} value={distAmt || ''} onChange={(e) => setDistAmt(+e.target.value)} />
            </Field>
            {distAmt > 0 && (
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-lg bg-emerald-50 p-2">
                  <div className="text-[10px] text-emerald-700">{t('devPct')}</div>
                  <div className="font-extrabold">{money((distAmt * distFor.dev_pct) / 100)}</div>
                </div>
                <div className="rounded-lg bg-amber-50 p-2">
                  <div className="text-[10px] text-amber-700">{t('projects')}</div>
                  <div className="font-extrabold">{money((distAmt * distFor.projects_pct) / 100)}</div>
                </div>
                <div className="rounded-lg bg-slate-100 p-2">
                  <div className="text-[10px] text-slate-500">{t('waqifAcc')}</div>
                  <div className="font-extrabold">{money((distAmt * distFor.waqif_pct) / 100)}</div>
                </div>
              </div>
            )}
            {error && <p className="rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-700">{error}</p>}
            <div className="flex justify-end">
              <button className={btn} disabled={distAmt <= 0} onClick={runDistribution}>
                {t('save')}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!leaseFor} onClose={() => setLeaseFor(null)} title={leaseFor ? `${t('newLease')} — ${leaseFor.name}` : ''}>
        {leaseFor && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('tenant')}>
                <input className={inputCls} value={leaseForm.tenant} onChange={(e) => setLeaseForm({ ...leaseForm, tenant: e.target.value })} />
              </Field>
              <Field label={t('annualRent')}>
                <input type="number" className={inputCls} value={leaseForm.annual_rent || ''} onChange={(e) => setLeaseForm({ ...leaseForm, annual_rent: +e.target.value })} />
              </Field>
              <Field label={t('date')}>
                <input type="date" className={inputCls} value={leaseForm.start_date} onChange={(e) => setLeaseForm({ ...leaseForm, start_date: e.target.value })} />
              </Field>
              <Field label={t('endDate')}>
                <input type="date" className={inputCls} value={leaseForm.end_date} onChange={(e) => setLeaseForm({ ...leaseForm, end_date: e.target.value })} />
              </Field>
            </div>
            <div className="flex justify-end">
              <button
                className={btn}
                disabled={!leaseForm.tenant}
                onClick={async () => {
                  setError('');
                  const { error: e } = await supabase.from('asset_leases').insert({ endowment_id: leaseFor.id, ...leaseForm, start_date: leaseForm.start_date || null, end_date: leaseForm.end_date || null });
                  if (e) return setError(errText(e));
                  await logAudit('create_lease', 'endowment', leaseFor.name, { tenant: leaseForm.tenant });
                  setLeaseFor(null);
                  setLeaseForm({ tenant: '', annual_rent: 0, start_date: '', end_date: '' });
                  load();
                }}
              >
                {t('save')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
