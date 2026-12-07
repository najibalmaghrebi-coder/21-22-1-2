import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Account, Financing } from '../lib/types';
import { money } from '../lib/finance';
import { useI18n } from '../lib/i18n';
import { Badge, Field, Modal, Table, btn, btnGhost, inputCls, statusTone } from '../lib/ui';
import { errText, logAudit } from '../lib/db';
import type { Perms } from '../lib/finance';

const blank = { account_no: '', holder_name: '', holder_kind: 'depositor' as Account['holder_kind'], national_id: '', biometric_ref: '', phone: '', balance: 0 };

export default function Accounts({ perms }: { perms: Perms }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<Account[]>([]);
  const [financings, setFinancings] = useState<Financing[]>([]);
  const [open, setOpen] = useState(false);
  const [creditFor, setCreditFor] = useState<Account | null>(null);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');

  const load = () => {
    supabase.from('accounts').select('*').order('account_no').then((r) => r.data && setRows(r.data));
    supabase.from('financings').select('*').then((r) => r.data && setFinancings(r.data));
  };
  useEffect(() => {
    load();
  }, []);

  const submit = async () => {
    setError('');
    if (!form.account_no || !form.holder_name) return setError('رقم الحساب والاسم مطلوبان | Account no. and name are required');
    const payload = { ...form, biometric_ref: form.biometric_ref || `BIO-${Math.random().toString(16).slice(2, 10).toUpperCase()}` };
    const { error: e } = await supabase.from('accounts').insert(payload);
    if (e) return setError(errText(e));
    await logAudit('create', 'account', form.account_no, { holder: form.holder_name });
    setOpen(false);
    setForm(blank);
    load();
  };

  const activeAccounts = rows.filter((a) => a.status === 'active').length;
  const totalBalance = rows.reduce((s, a) => s + a.balance, 0);
  const waqifAccounts = rows.filter((a) => a.holder_kind === 'waqif').length;

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-[30px] border border-emerald-200/80 bg-[linear-gradient(135deg,_rgba(8,35,27,0.96)_0%,_rgba(16,82,64,0.92)_42%,_rgba(191,143,48,0.88)_100%)] p-5 text-white shadow-[0_20px_45px_rgba(20,59,46,0.24)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-100/80">Portfolio overview</p>
            <h2 className="mt-2 text-2xl font-black text-white">{t('accounts')}</h2>
          </div>
          {perms.editRecords && (
            <button className={btn} onClick={() => setOpen(true)}>
              + {t('newAccount')}
            </button>
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-[20px] border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-100/80">Active</div>
            <div className="mt-2 text-xl font-black">{activeAccounts}</div>
          </div>
          <div className="rounded-[20px] border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-100/80">Balance</div>
            <div className="mt-2 text-xl font-black">{money(totalBalance)}</div>
          </div>
          <div className="rounded-[20px] border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-100/80">Waqf holders</div>
            <div className="mt-2 text-xl font-black">{waqifAccounts}</div>
          </div>
        </div>
      </div>

      <Table head={[t('accountNo'), t('holder'), t('holderKind'), t('biometric'), t('phone'), t('balance'), t('status'), t('actions')]}>
        {rows.map((a) => (
          <tr key={a.id}>
            <td className="px-3 py-2.5 font-mono text-xs">{a.account_no}</td>
            <td className="px-3 py-2.5 font-semibold text-slate-800">{a.holder_name}</td>
            <td className="px-3 py-2.5">
              <Badge tone={a.holder_kind === 'waqif' ? 'gold' : a.holder_kind === 'depositor' ? 'blue' : 'green'}>
                {t(a.holder_kind === 'waqif' ? 'waqifAcc' : a.holder_kind)}
              </Badge>
            </td>
            <td className="px-3 py-2.5 font-mono text-[10px] text-emerald-700">🔒 {a.biometric_ref || '—'}</td>
            <td className="px-3 py-2.5 text-xs">{a.phone || '—'}</td>
            <td className="px-3 py-2.5 font-semibold">{money(a.balance)}</td>
            <td className="px-3 py-2.5">
              <Badge tone={a.status === 'active' ? 'green' : 'gray'}>{t(a.status)}</Badge>
            </td>
            <td className="px-3 py-2.5">
              <button className={btnGhost} onClick={() => setCreditFor(a)}>
                {t('creditFile')}
              </button>
            </td>
          </tr>
        ))}
      </Table>

      <Modal open={!!creditFor} onClose={() => setCreditFor(null)} title={creditFor ? `${t('creditFile')} — ${creditFor.holder_name}` : ''}>
        {creditFor && <CreditFile account={creditFor} financings={financings.filter((f) => f.client_name === creditFor.holder_name)} />}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title={t('newAccount')}>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('accountNo')}>
            <input className={inputCls} value={form.account_no} onChange={(e) => setForm({ ...form, account_no: e.target.value })} placeholder="WB-2xxxx" />
          </Field>
          <Field label={t('holder')}>
            <input className={inputCls} value={form.holder_name} onChange={(e) => setForm({ ...form, holder_name: e.target.value })} />
          </Field>
          <Field label={t('holderKind')}>
            <select className={inputCls} value={form.holder_kind} onChange={(e) => setForm({ ...form, holder_kind: e.target.value as never })}>
              <option value="depositor">{t('depositor')}</option>
              <option value="waqif">{t('waqifAcc')}</option>
              <option value="beneficiary">{t('beneficiary')}</option>
            </select>
          </Field>
          <Field label={t('nationalId')}>
            <input className={inputCls} value={form.national_id} onChange={(e) => setForm({ ...form, national_id: e.target.value })} placeholder="اختياري — يُعوّض بالبصمة" />
          </Field>
          <Field label={t('biometric')}>
            <input className={inputCls} value={form.biometric_ref} onChange={(e) => setForm({ ...form, biometric_ref: e.target.value })} placeholder="BIO-XXXXXXXX" />
          </Field>
          <Field label={t('phone')}>
            <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
        </div>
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

function CreditFile({ account, financings }: { account: Account; financings: Financing[] }) {
  const { t } = useI18n();
  const total = financings.reduce((s, f) => s + f.principal, 0);
  const outstanding = financings
    .filter((f) => f.status === 'active' || f.status === 'approved')
    .reduce((s, f) => s + f.principal, 0);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 text-sm">
        <div className="rounded-lg bg-emerald-50 p-3">
          <div className="text-xs text-emerald-700">{t('balance')}</div>
          <div className="font-extrabold">{money(account.balance)}</div>
        </div>
        <div className="rounded-lg bg-amber-50 p-3">
          <div className="text-xs text-amber-700">{t('outstanding')}</div>
          <div className="font-extrabold">{money(outstanding)}</div>
        </div>
        <div className="rounded-lg bg-slate-100 p-3">
          <div className="text-xs text-slate-500">{t('repayments')}</div>
          <div className="font-extrabold">{financings.filter((f) => f.status === 'completed').length}</div>
        </div>
      </div>
      {financings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">
          {t('noFinancings')}
        </div>
      ) : (
        <Table head={[t('refNo'), t('financingKind'), t('principal'), t('status')]}>
          {financings.map((f) => (
            <tr key={f.id}>
              <td className="px-3 py-2 font-mono text-xs">{f.ref_no}</td>
              <td className="px-3 py-2">{t(f.kind)}</td>
              <td className="px-3 py-2">{money(f.principal)}</td>
              <td className="px-3 py-2">
                <Badge tone={statusTone(f.status)}>{t(f.status)}</Badge>
              </td>
            </tr>
          ))}
        </Table>
      )}
      <p className="text-[10px] text-slate-400">
        {t('total')}: {money(total)}
      </p>
    </div>
  );
}
