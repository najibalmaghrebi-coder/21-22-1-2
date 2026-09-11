import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Financing, ShariaMinute, ShariahReview } from '../lib/types';
import { dateFmt, money } from '../lib/finance';
import { useI18n } from '../lib/i18n';
import { Badge, Card, Empty, Field, KPI, Modal, Table, btn, btnGhost, btnGold, inputCls } from '../lib/ui';
import { errText, logAudit } from '../lib/db';
import type { Perms } from '../lib/finance';

export default function Shariah({ perms }: { perms: Perms }) {
  const { t } = useI18n();
  const [pending, setPending] = useState<Financing[]>([]);
  const [history, setHistory] = useState<ShariahReview[]>([]);
  const [minutes, setMinutes] = useState<ShariaMinute[]>([]);
  const [minuteOpen, setMinuteOpen] = useState(false);
  const [minuteForm, setMinuteForm] = useState({ attendees: '', summary: '' });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [me, setMe] = useState<{ id: string; name: string }>({ id: '', name: '' });

  const load = () => {
    supabase.from('financings').select('*').eq('status', 'pending').then((r) => r.data && setPending(r.data));
    supabase.from('shariah_reviews').select('*').order('decided_at', { ascending: false }).then((r) => r.data && setHistory(r.data));
    supabase.from('shariah_minutes').select('*').order('session_date', { ascending: false }).then((r) => r.data && setMinutes(r.data));
  };

  useEffect(() => {
    load();
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        const p = await supabase.from('profiles').select('full_name,full_name_en,role').eq('user_id', data.user.id).single();
        setMe({
          id: data.user.id,
          name: p.data?.role === 'shariah' ? p.data.full_name : 'System Admin (delegated)',
        });
      }
    })();
  }, []);

  const decide = async (f: Financing, decision: 'approved' | 'rejected') => {
    setError('');
    const note = (notes[f.id] || '').trim();
    if (!note) return setError('ملاحظة القرار إلزامية للتوثيق | A decision note is mandatory');
    const { error: e1 } = await supabase.from('shariah_reviews').insert({
      financing_id: f.id,
      decision,
      notes: note,
      reviewer: me.id || null,
      reviewer_name: me.name,
    });
    if (e1) return setError(errText(e1));
    const { error: e2 } = await supabase.from('financings').update({ status: decision, decision_note: note }).eq('id', f.id);
    if (e2) return setError(errText(e2));
    await logAudit(`shariah_${decision}`, 'financing', f.ref_no, { note });
    setNotes({ ...notes, [f.id]: '' });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-extrabold text-emerald-900">{t('shariahPg')}</h2>
        {perms.shariahDecide && (
          <button className={btnGhost} onClick={() => setMinuteOpen(true)}>
            + {t('addMinute')}
          </button>
        )}
      </div>

      <ComplianceStats history={history} />

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      <Card title={t('reviewQueue')}>
        {pending.length === 0 ? (
          <Empty text={t('noPending')} />
        ) : (
          <div className="space-y-4">
            {pending.map((f) => (
              <div key={f.id} className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-xs text-slate-500">{f.ref_no}</span>
                  <span className="font-extrabold text-emerald-900">{t(f.kind)}</span>
                  <span className="text-sm text-slate-700">{f.client_name}</span>
                  <span className="font-bold">{money(f.principal)}</span>
                  <span className="text-xs text-slate-500">
                    {f.term_months}m · {f.profit_rate}%
                  </span>
                </div>
                <div className="mt-2 rounded-lg bg-white p-3 text-sm leading-7 text-slate-700">
                  <span className="font-bold text-emerald-800">{t('justification')}: </span>
                  {f.shariah_justification}
                </div>
                {perms.shariahDecide ? (
                  <div className="mt-3 space-y-2">
                    <Field label={t('decisionNote')}>
                      <textarea rows={2} className={inputCls} value={notes[f.id] || ''} onChange={(e) => setNotes({ ...notes, [f.id]: e.target.value })} />
                    </Field>
                    <div className="flex gap-2">
                      <button className={btn} onClick={() => decide(f, 'approved')}>
                        ✓ {t('approve')}
                      </button>
                      <button className={btnGold} onClick={() => decide(f, 'rejected')}>
                        ✕ {t('reject')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs font-bold text-slate-400">{t('deniedByRole')}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title={t('reviewHistory')}>
        <Table head={[t('date'), t('financingKind'), t('reviewer'), t('decision'), t('decisionNote')]}>
          {history.map((r) => {
            const f = pending.find((x) => x.id === r.financing_id);
            return (
              <tr key={r.id}>
                <td className="px-3 py-2.5 text-xs">{dateFmt(r.decided_at)}</td>
                <td className="px-3 py-2.5 font-mono text-xs">{f?.ref_no ?? r.financing_id.slice(0, 8)}</td>
                <td className="px-3 py-2.5">{r.reviewer_name}</td>
                <td className="px-3 py-2.5">
                  <Badge tone={r.decision === 'approved' ? 'green' : 'red'}>{t(r.decision)}</Badge>
                </td>
                <td className="px-3 py-2.5 text-xs text-slate-600">{r.notes}</td>
              </tr>
            );
          })}
        </Table>
      </Card>

      <Card title={t('minutes')}>
        {minutes.length === 0 ? (
          <Empty text={t('noPending')} />
        ) : (
          <Table head={[t('date'), t('attendees'), t('notes')]}>
            {minutes.map((m) => (
              <tr key={m.id}>
                <td className="px-3 py-2.5 text-xs">{dateFmt(m.session_date)}</td>
                <td className="px-3 py-2.5 text-sm">{m.attendees}</td>
                <td className="px-3 py-2.5 text-xs text-slate-600">{m.summary}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={minuteOpen} onClose={() => setMinuteOpen(false)} title={t('addMinute')}>
        <div className="space-y-3">
          <Field label={t('attendees')}>
            <input className={inputCls} value={minuteForm.attendees} onChange={(e) => setMinuteForm({ ...minuteForm, attendees: e.target.value })} />
          </Field>
          <Field label={t('notes')}>
            <textarea rows={4} className={inputCls} value={minuteForm.summary} onChange={(e) => setMinuteForm({ ...minuteForm, summary: e.target.value })} />
          </Field>
          <div className="flex justify-end">
            <button
              className={btn}
              disabled={!minuteForm.summary}
              onClick={async () => {
                const { error: e } = await supabase.from('shariah_minutes').insert(minuteForm);
                if (e) return setError(errText(e));
                await logAudit('shariah_minute', 'shariah_minutes');
                setMinuteOpen(false);
                setMinuteForm({ attendees: '', summary: '' });
                load();
              }}
            >
              {t('save')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function ComplianceStats({ history }: { history: ShariahReview[] }) {
  const { t } = useI18n();
  if (history.length === 0) return null;
  const approved = history.filter((r) => r.decision === 'approved').length;
  const rate = Math.round((approved / history.length) * 100);
  const avgDays = (() => {
    const ds = history.map((r) => (Date.now() - new Date(r.decided_at).getTime()) / 86400000).filter((d) => d >= 0);
    return ds.length ? Math.round(ds.reduce((a, b) => a + b, 0) / ds.length) : 0;
  })();
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KPI label={t('compliance')} value={`${history.length}`} />
      <KPI label={t('preApproved')} value={`${rate}%`} tone={rate >= 60 ? 'green' : 'gold'} />
      <KPI label={t('avgReviewDays')} value={String(avgDays)} tone="gold" />
      <KPI label={t('rejected')} value={String(history.length - approved)} tone={history.length - approved ? 'amber' : 'green'} />
    </div>
  );
}
