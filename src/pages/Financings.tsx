import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Branch } from '../lib/types';
import { KINDS, buildSchedule, dateFmt, money } from '../lib/finance';
import { useI18n } from '../lib/i18n';
import { Badge, Bar, Card, Field, Modal, Table, btn, btnGhost, btnGold, inputCls, statusTone } from '../lib/ui';
import { errText, logAudit } from '../lib/db';
import type { Perms } from '../lib/finance';
import type { Financing, FinancingKind, Project, Role, ShariahReview } from '../lib/types';

export default function Financings({ perms, role }: { perms: Perms; role: Role }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<Financing[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [reviews, setReviews] = useState<ShariahReview[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Financing | null>(null);
  const [error, setError] = useState('');
  const nextYear = new Date().getFullYear();

  const blank = {
    ref_no: `F-${nextYear}-${String(Date.now()).slice(-3)}`,
    kind: 'murabaha' as FinancingKind,
    project_id: '',
    client_name: '',
    principal: 0,
    profit_rate: 6.5,
    term_months: 12,
    shariah_justification: '',
    branch_id: '',
  };
  const [form, setForm] = useState(blank);

  const load = () => {
    supabase.from('financings').select('*').order('created_at', { ascending: false }).then((r) => r.data && setRows(r.data));
    supabase.from('shariah_reviews').select('*').then((r) => r.data && setReviews(r.data));
    supabase.from('projects').select('id,code,name').then((r) => r.data && setProjects(r.data as Project[]));
    supabase.from('branches').select('*').then((r) => r.data && setBranches(r.data));
  };
  useEffect(() => {
    load();
  }, []);

  const reviewOf = (id: string) => reviews.find((r) => r.financing_id === id);

  const submit = async () => {
    setError('');
    if (!form.client_name || form.principal <= 0) return setError('العميل والمبلغ مطلوبان | Client and principal are required');
    if (!form.shariah_justification.trim())
      return setError('المبررات الشرعية إلزامية لكل معاملة | Shariah justification is mandatory');
    const payload = { ...form, project_id: form.project_id || null, branch_id: form.branch_id || null, status: 'pending' as const };
    const { error: e } = await supabase.from('financings').insert(payload);
    if (e) return setError(errText(e));
    await logAudit('create_financing', 'financing', payload.ref_no, { kind: payload.kind, principal: payload.principal });
    setOpen(false);
    setForm(blank);
    load();
  };

  const transition = async (f: Financing, status: Financing['status']) => {
    setError('');
    // dual control: large financings need executive/admin authority to activate
    if (status === 'active' && f.principal >= 100000 && !perms.approveFinancing) {
      return setError(t('thresholdNotice'));
    }
    const { error: e } = await supabase.from('financings').update({ status }).eq('id', f.id);
    if (e) return setError(errText(e));
    await logAudit(`financing_${status}`, 'financing', f.ref_no);
    load();
  };

  const projName = (id: string | null) => projects.find((p) => p.id === id)?.name ?? '—';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-emerald-900">{t('financings')}</h2>
        {perms.createFinancing && (
          <button className={btn} onClick={() => setOpen(true)}>
            + {t('newFinancing')}
          </button>
        )}
      </div>

      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-900">
        ⚠ {t('gateNotice')}
      </div>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      <Table head={[t('refNo'), t('financingKind'), t('client'), t('principal'), t('profitRate'), t('term'), t('status'), t('actions')]}>
        {rows.map((f) => {
          const rv = reviewOf(f.id);
          return (
            <tr key={f.id}>
              <td className="px-3 py-2.5 font-mono text-xs">{f.ref_no}</td>
              <td className="px-3 py-2.5 font-bold text-emerald-900">{t(f.kind)}</td>
              <td className="px-3 py-2.5">{f.client_name}</td>
              <td className="px-3 py-2.5 font-semibold">{money(f.principal)}</td>
              <td className="px-3 py-2.5">{f.profit_rate}%</td>
              <td className="px-3 py-2.5">{f.term_months}</td>
              <td className="px-3 py-2.5">
                <Badge tone={statusTone(f.status)}>{t(f.status)}</Badge>
                {rv && <div className="mt-1 text-[10px] text-slate-400">{t('decision')}: {t(rv.decision)}</div>}
              </td>
              <td className="px-3 py-2.5">
                <div className="flex flex-wrap gap-1">
                  <button className={btnGhost} onClick={() => setDetail(f)}>
                    {t('details')}
                  </button>
                  {perms.createFinancing && f.status === 'draft' && (
                    <button className={btnGhost} onClick={() => transition(f, 'pending')}>
                      {t('submit')}
                    </button>
                  )}
                  {perms.approveFinancing && f.status === 'approved' && (
                    <button className={btnGold} onClick={() => transition(f, 'active')}>
                      {t('activate')}
                    </button>
                  )}
                  {perms.approveFinancing && f.status === 'active' && (
                    <button className={btnGhost} onClick={() => transition(f, 'completed')}>
                      {t('complete')}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          );
        })}
      </Table>

      {/* new financing */}
      <Modal open={open} onClose={() => setOpen(false)} title={t('newFinancing')}>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('refNo')}>
            <input className={inputCls} value={form.ref_no} onChange={(e) => setForm({ ...form, ref_no: e.target.value })} />
          </Field>
          <Field label={t('financingKind')}>
            <select className={inputCls} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as FinancingKind })}>
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(k)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('client')}>
            <input className={inputCls} value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} />
          </Field>
          <Field label={t('projects')}>
            <select className={inputCls} value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
              <option value="">—</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('principal')}>
            <input type="number" className={inputCls} value={form.principal} onChange={(e) => setForm({ ...form, principal: +e.target.value })} />
          </Field>
          <Field label={t('profitRate')}>
            <input type="number" step="0.5" className={inputCls} value={form.profit_rate} onChange={(e) => setForm({ ...form, profit_rate: +e.target.value })} />
          </Field>
          <Field label={t('term')}>
            <input type="number" className={inputCls} value={form.term_months} onChange={(e) => setForm({ ...form, term_months: +e.target.value })} />
          </Field>
          <Field label={t('branch')}>
            <select className={inputCls} value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })}>
              <option value="">—</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label={`${t('justification')} *`}>
          <textarea
            rows={4}
            className={`${inputCls} mt-1`}
            value={form.shariah_justification}
            onChange={(e) => setForm({ ...form, shariah_justification: e.target.value })}
            placeholder="اذكر الأركان والشروط الشرعية للصيغة، وصف المحلول، وآلية توزيع الربح..."
          />
        </Field>
        {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-700">{error}</p>}
        <div className="mt-4 flex justify-end">
          <button className={btn} onClick={submit}>
            {t('submit')} ({t('pending')})
          </button>
        </div>
      </Modal>

      {/* detail */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail ? `${detail.ref_no} — ${t(detail.kind)}` : ''}>
        {detail && (
          <FinancingDetail
            f={detail}
            projectName={projName(detail.project_id)}
            review={reviewOf(detail.id)}
            role={role}
            canPost={perms.ledgerInsert}
            onPosted={load}
          />
        )}
      </Modal>
    </div>
  );
}

function FinancingDetail({
  f,
  projectName,
  review,
  canPost,
  onPosted,
}: {
  f: Financing;
  projectName: string;
  review?: ShariahReview;
  role: Role;
  canPost: boolean;
  onPosted: () => void;
}) {
  const { t } = useI18n();
  const sch = buildSchedule(f);
  const [paid, setPaid] = useState(0);
  const [inst, setInst] = useState(0);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!f.ref_no) return;
    supabase
      .from('ledger_entries')
      .select('debit')
      .eq('category', 'repayment')
      .eq('account_ref', f.ref_no)
      .then((r) => r.data && setPaid(r.data.reduce((s, x) => s + x.debit, 0)));
  }, [f.ref_no]);

  const recordInstallment = async () => {
    setErr('');
    if (inst <= 0) return;
    const remaining = sch.total - paid;
    const amt = Math.min(inst, remaining);
    const desc = `${t('repayments')} — ${f.ref_no}`;
    const { error: e } = await supabase.from('ledger_entries').insert([
      { description: desc, category: 'repayment', account_ref: f.ref_no, debit: amt, credit: 0 },
      { description: desc, category: 'repayment', account_ref: 'BANK-CASH', debit: 0, credit: amt },
    ]);
    if (e) return setErr(errText(e));
    await logAudit('installment_paid', 'financing', f.ref_no, { amount: amt });
    setInst(0);
    onPosted();
  };

  const pct = sch.total ? Math.min(100, (paid / sch.total) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 text-sm">
        <div className="rounded-lg bg-emerald-50 p-3">
          <div className="text-xs text-emerald-700">{t('principal')}</div>
          <div className="font-extrabold">{money(f.principal)}</div>
        </div>
        <div className="rounded-lg bg-amber-50 p-3">
          <div className="text-xs text-amber-700">{t('expectedProfit')}</div>
          <div className="font-extrabold">{money(sch.profit)}</div>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="text-xs text-slate-500">{t('payable')}</div>
          <div className="font-extrabold">{money(sch.total)}</div>
        </div>
      </div>

      {(f.status === 'active' || f.status === 'completed') && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
          <div className="mb-1 flex justify-between text-xs font-bold text-slate-600">
            <span>{t('repayments')}: {money(paid)}</span>
            <span>{pct.toFixed(0)}%</span>
          </div>
          <Bar pct={pct} tone={pct >= 100 ? 'bg-emerald-600' : 'bg-amber-500'} />
          {f.status === 'active' && canPost && pct < 100 && (
            <div className="mt-2 flex gap-2">
              <input
                type="number"
                className={`${inputCls} flex-1`}
                value={inst || ''}
                onChange={(e) => setInst(+e.target.value)}
                placeholder={money(sch.total - paid)}
              />
              <button className={btn} onClick={recordInstallment}>
                {t('repayments')} +
              </button>
            </div>
          )}
          {err && <p className="mt-2 rounded bg-red-50 p-2 text-xs font-semibold text-red-700">{err}</p>}
        </div>
      )}

      <div className="text-sm">
        <span className="font-bold text-slate-500">{t('projects')}: </span>
        {projectName}
      </div>
      <Card title={t('justification')}>
        <p className="text-sm leading-7 text-slate-700">{f.shariah_justification || '—'}</p>
        {review && (
          <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs">
            <Badge tone={review.decision === 'approved' ? 'green' : 'red'}>{t(review.decision)}</Badge>{' '}
            <span className="font-bold">{review.reviewer_name}</span> · {dateFmt(review.decided_at)}
            <p className="mt-1 text-slate-600">{review.notes}</p>
          </div>
        )}
      </Card>
      <div>
        <h4 className="mb-2 text-sm font-bold text-emerald-900">{t('schedule')}</h4>
        <div className="max-h-60 overflow-auto rounded-lg border border-slate-200">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-slate-100 font-bold text-slate-600">
              <tr>
                <th className="px-3 py-1.5 text-start">#</th>
                <th className="px-3 py-1.5 text-start">{t('amount')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sch.rows.map((r, i) => (
                <tr key={i}>
                  <td className="px-3 py-1.5 font-mono">{r.period}</td>
                  <td className="px-3 py-1.5">{money(r.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
