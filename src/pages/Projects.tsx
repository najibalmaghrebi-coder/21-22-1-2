import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Project, Sector } from '../lib/types';
import { SECTORS, money } from '../lib/finance';
import { useI18n } from '../lib/i18n';
import { Badge, Bar, Card, Field, Modal, btn, inputCls } from '../lib/ui';
import { errText, logAudit } from '../lib/db';
import type { Perms } from '../lib/finance';

const SDGS: Record<number, string> = {
  1: 'No Poverty',
  2: 'Zero Hunger',
  3: 'Good Health',
  4: 'Quality Education',
  5: 'Gender Equality',
  6: 'Clean Water',
  7: 'Clean Energy',
  8: 'Decent Work',
  10: 'Reduced Inequality',
  17: 'Partnerships',
};

const blank = {
  code: '',
  name: '',
  name_en: '',
  sector: 'agriculture' as Sector,
  sdg_goal: 2,
  budget: 0,
  beneficiaries: 0,
  status: 'planned' as Project['status'],
  description: '',
};

export default function Projects({ perms }: { perms: Perms }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<Project[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');

  const load = () => supabase.from('projects').select('*').order('code').then((r) => r.data && setRows(r.data));
  useEffect(() => {
    load();
  }, []);

  const submit = async () => {
    setError('');
    if (!form.code || !form.name) return setError('الرمز والاسم مطلوبان | Code and name are required');
    const { error: e } = await supabase.from('projects').insert({ ...form, spent: 0 });
    if (e) return setError(errText(e));
    await logAudit('create', 'project', form.code);
    setOpen(false);
    setForm(blank);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-emerald-900">{t('projects')}</h2>
        {perms.editRecords && (
          <button className={btn} onClick={() => setOpen(true)}>
            + {t('newProject')}
          </button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((p) => {
          const pct = p.budget ? (p.spent / p.budget) * 100 : 0;
          return (
            <Card key={p.id}>
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-[10px] text-slate-400">{p.code}</div>
                  <h4 className="font-extrabold text-slate-800">{p.name}</h4>
                  {p.name_en && <div className="text-xs text-slate-400">{p.name_en}</div>}
                </div>
                <Badge tone={p.status === 'active' ? 'green' : p.status === 'completed' ? 'blue' : 'gray'}>
                  {t(p.status)}
                </Badge>
              </div>
              <div className="mb-2 flex flex-wrap gap-1">
                <Badge tone="gold">
                  {t('sector')}: {t(p.sector)}
                </Badge>
                <Badge tone="blue">SDG {p.sdg_goal} · {SDGS[p.sdg_goal] ?? ''}</Badge>
              </div>
              {p.description && <p className="mb-3 text-xs leading-6 text-slate-500">{p.description}</p>}
              <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
                <span>
                  {t('spent')} {money(p.spent)} / {money(p.budget)}
                </span>
                <span>{pct.toFixed(0)}%</span>
              </div>
              <Bar pct={pct} tone={pct > 95 ? 'bg-amber-500' : 'bg-emerald-600'} />
              <div className="mt-2 text-xs text-slate-500">
                👥 {t('beneficiaries')}: {new Intl.NumberFormat('en-US').format(p.beneficiaries)}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t('newProject')}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Code">
            <input className={inputCls} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="P-0xx" />
          </Field>
          <Field label={t('name')}>
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Name (EN)">
            <input className={inputCls} value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
          </Field>
          <Field label={t('sector')}>
            <select className={inputCls} value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value as Sector })}>
              {SECTORS.map((s) => (
                <option key={s} value={s}>
                  {t(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('sdg')}>
            <input type="number" min={1} max={17} className={inputCls} value={form.sdg_goal} onChange={(e) => setForm({ ...form, sdg_goal: +e.target.value })} />
          </Field>
          <Field label={t('budget')}>
            <input type="number" className={inputCls} value={form.budget} onChange={(e) => setForm({ ...form, budget: +e.target.value })} />
          </Field>
          <Field label={t('beneficiaries')}>
            <input type="number" className={inputCls} value={form.beneficiaries} onChange={(e) => setForm({ ...form, beneficiaries: +e.target.value })} />
          </Field>
          <Field label={t('status')}>
            <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as never })}>
              <option value="planned">{t('planned')}</option>
              <option value="active">{t('active')}</option>
            </select>
          </Field>
        </div>
        <Field label={t('description')}>
          <textarea rows={3} className={`${inputCls} mt-1`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-700">{error}</p>}
        <div className="mt-4 flex justify-end">
          <button className={btn} onClick={submit}>
            {t('save')}
          </button>
        </div>
      </Modal>
    </div>
  );
}
