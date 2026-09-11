import { supabase } from './supabase';

export async function logAudit(action: string, entity: string, entity_id = '', details: Record<string, unknown> = {}) {
  const { data } = await supabase.auth.getUser();
  await supabase.from('audit_log').insert({
    user_id: data.user?.id ?? null,
    user_email: data.user?.email ?? '',
    action,
    entity,
    entity_id,
    details,
  });
}

export function errText(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes('SHARIAH_GATE'))
    return 'SHARIAH_GATE: لا يمكن اعتماد أو تفعيل التمويل دون قرار شرعي معتمد | financing cannot be approved without an approved Shariah review';
  if (msg.includes('LEDGER_IMMUTABLE'))
    return 'LEDGER_IMMUTABLE: قيود الدفتر غير قابلة للتعديل أو الحذف | ledger entries are immutable';
  if (msg.includes('SHARIAH_ONLY'))
    return 'SHARIAH_ONLY: الهيئة الشرعية وحدها تسجل قراراتها | only the shariah board may record decisions';
  return msg;
}
