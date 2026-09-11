import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Endowment } from '../lib/types';
import { allocateReturn, money } from '../lib/finance';
import { useI18n } from '../lib/i18n';
import { Badge, Card, Field, Modal, Table, btn, inputCls } from '../lib/ui';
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
  dev_pct: 25,
  projects_pct: 60,
  waqif_pct: 15,
  notes: '',
};

export default function Endowments({ perms }: { perms: Perms }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<Endowment[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');

  const load = () => supabase.from('endowments').select('*').order('created_at').then((r) => r.data && setRows(r.data));
  useEffect(() => {
    load();
  }, []);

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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-emerald-900">{t('endowments')}</h2>
        {perms.editRecords && (
          <button className={btn} onClick={() => setOpen(true)}>
            + {t('newEndowment')}
          </button>
        )}
      </div>

      <Table head={[t('name'), t('waqif'), t('kind'), t('value'), t('status'), t('ratios'), t('allocation')]}>
        {rows.map((e) => {
          const alloc = allocateReturn(e.value, 5, e.dev_pct, e.projects_pct, e.waqif_pct);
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
              </td>
              <td className="px-3 py-2.5 font-mono text-xs">
                {e.dev_pct}/{e.projects_pct}/{e.waqif_pct}
              </td>
              <td className="px-3 py-2.5 text-xs text-slate-500">
                {t('devPct').replace(' %', '')}: {money(alloc.development)} · {t('projects')}: {money(alloc.projects)} ·{' '}
                {t('waqifAcc')}: {money(alloc.waqif)}
                <div className="mt-0.5 text-[10px] text-slate-400">(5% annual return example)</div>
              </td>
            </tr>
          );
        })}
      </Table>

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
    </div>
  );
}
