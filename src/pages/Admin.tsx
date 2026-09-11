import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { AuditEntry, Profile, Role } from '../lib/types';
import { dateFmt } from '../lib/finance';
import { useI18n } from '../lib/i18n';
import { Badge, Card, Empty, Table, roleTone } from '../lib/ui';
import { errText, logAudit } from '../lib/db';
import type { Perms } from '../lib/finance';

const ROLES: Role[] = ['admin', 'executive', 'accountant', 'operations', 'shariah', 'auditor'];

const DEMO = [
  ['admin@waqf.bank', 'admin'],
  ['ceo@waqf.bank', 'executive'],
  ['cpa@waqf.bank', 'accountant'],
  ['ops@waqf.bank', 'operations'],
  ['shariah@waqf.bank', 'shariah'],
  ['audit@waqf.bank', 'auditor'],
] as const;

export default function Admin({ perms }: { perms: Perms }) {
  const { t } = useI18n();
  const [users, setUsers] = useState<Profile[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [error, setError] = useState('');

  const load = () => {
    supabase.from('profiles').select('*').then((r) => r.data && setUsers(r.data));
    supabase.from('audit_log').select('*').order('id', { ascending: false }).limit(100).then((r) => r.data && setAudit(r.data));
  };
  useEffect(() => {
    load();
  }, []);

  const changeRole = async (u: Profile, role: Role) => {
    setError('');
    const { error: e } = await supabase.from('profiles').update({ role }).eq('user_id', u.user_id);
    if (e) return setError(errText(e));
    await logAudit('change_role', 'profile', u.user_id, { role });
    load();
  };

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-extrabold text-emerald-900">{t('admin')}</h2>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      <Card title={t('users')}>
        <Table head={[t('systemUser'), t('name'), t('status'), t('actions')]}>
          {users.map((u) => (
            <tr key={u.user_id}>
              <td className="px-3 py-2.5">
                {u.full_name}
                <div className="text-xs text-slate-400">{u.full_name_en}</div>
              </td>
              <td className="px-3 py-2.5">
                <Badge tone={roleTone(u.role)}>{t(u.role)}</Badge>
              </td>
              <td className="px-3 py-2.5 text-xs">
                {perms.manageUsers ? (
                  <select className="rounded border border-slate-300 px-2 py-1 text-xs" value={u.role} onChange={(e) => changeRole(u, e.target.value as Role)}>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {t(r)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-slate-400">{t('deniedByRole')}</span>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title={t('demoAccounts')}>
        <div className="flex flex-wrap gap-2 text-xs">
          {DEMO.map(([email, role]) => (
            <span key={email} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono">
              {email} — <span className="font-bold text-emerald-800">{t(role as never)}</span>
            </span>
          ))}
        </div>
      </Card>

      <Card title={t('auditLog')}>
        {audit.length === 0 ? (
          <Empty text={t('deniedByRole')} />
        ) : (
          <Table head={['#', t('date'), t('systemUser'), t('action'), t('entity'), t('details')]}>
            {audit.map((a) => (
              <tr key={a.id}>
                <td className="px-3 py-2 font-mono text-[10px] text-slate-400">{a.id}</td>
                <td className="px-3 py-2 text-xs">{new Date(a.created_at).toISOString().slice(0, 16).replace('T', ' ')}</td>
                <td className="px-3 py-2 text-xs font-mono">{a.user_email || '—'}</td>
                <td className="px-3 py-2 text-xs font-bold text-emerald-800">{a.action}</td>
                <td className="px-3 py-2 text-xs">
                  {a.entity}
                  {a.entity_id ? ` · ${a.entity_id}` : ''}
                </td>
                <td className="px-3 py-2 font-mono text-[10px] text-slate-500">{JSON.stringify(a.details)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}
