export type Role = 'admin' | 'executive' | 'accountant' | 'operations' | 'shariah' | 'auditor';

export type Lang = 'ar' | 'en';

export interface Profile {
  user_id: string;
  full_name: string;
  full_name_en: string;
  role: Role;
  lang: string;
}

export interface Endowment {
  id: string;
  name: string;
  name_en: string;
  waqif_name: string;
  kind: 'cash' | 'inkind';
  asset_kind: string | null;
  asset_desc: string | null;
  value: number;
  status: 'perpetual' | 'temporary' | 'quarter';
  end_date?: string | null;
  dev_pct: number;
  projects_pct: number;
  waqif_pct: number;
  notes: string | null;
  created_at: string;
}

export interface Distribution {
  id: string;
  endowment_id: string;
  total_return: number;
  dev_amount: number;
  projects_amount: number;
  waqif_amount: number;
  entry_date: string;
  created_at: string;
}

export interface Sukuk {
  id: string;
  name: string;
  name_en: string;
  unit_price: number;
  units: number;
  subscribed: number;
  return_rate: number;
  status: 'open' | 'closed' | 'redeemed';
  notes: string | null;
  created_at: string;
}

export interface SocialFund {
  id: string;
  kind: 'zakat' | 'donation' | 'qard_pool';
  name: string;
  balance: number;
  created_at: string;
}

export interface ImpactMetric {
  id: string;
  project_id: string;
  name: string;
  value: number;
  unit: string;
  recorded_at: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  is_mobile: boolean;
  created_at: string;
}

export interface ShariaMinute {
  id: string;
  session_date: string;
  attendees: string;
  summary: string;
  created_at: string;
}

export interface AssetLease {
  id: string;
  endowment_id: string;
  tenant: string;
  annual_rent: number;
  start_date: string | null;
  end_date: string | null;
  status: 'active' | 'expired' | 'terminated';
  created_at: string;
}

export interface Account {
  id: string;
  account_no: string;
  holder_name: string;
  holder_kind: 'waqif' | 'depositor' | 'beneficiary';
  national_id: string | null;
  biometric_ref: string | null;
  phone: string | null;
  balance: number;
  status: 'active' | 'frozen';
  branch_id?: string | null;
  created_at: string;
}

export type Sector = 'agriculture' | 'health' | 'education' | 'water' | 'energy' | 'sme';

export interface Project {
  id: string;
  code: string;
  name: string;
  name_en: string;
  sector: Sector;
  sdg_goal: number;
  budget: number;
  spent: number;
  beneficiaries: number;
  status: 'planned' | 'active' | 'completed';
  description: string | null;
  created_at: string;
}

export type FinancingKind = 'murabaha' | 'musharaka' | 'mudaraba' | 'istisnaa' | 'qard_hasan';
export type FinancingStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'active' | 'completed';

export interface Financing {
  id: string;
  ref_no: string;
  kind: FinancingKind;
  project_id: string | null;
  client_name: string;
  principal: number;
  profit_rate: number;
  term_months: number;
  status: FinancingStatus;
  shariah_justification: string;
  decision_note: string | null;
  branch_id?: string | null;
  created_at: string;
  approved_at: string | null;
}

export interface ShariahReview {
  id: string;
  financing_id: string;
  decision: 'approved' | 'rejected';
  notes: string;
  reviewer: string | null;
  reviewer_name: string;
  decided_at: string;
}

export type LedgerCategory =
  | 'waqf_in'
  | 'deposit'
  | 'return'
  | 'disbursement'
  | 'repayment'
  | 'reversal'
  | 'allocation'
  | 'adjustment';

export interface LedgerEntry {
  id: number;
  entry_date: string;
  description: string;
  category: LedgerCategory;
  account_ref: string;
  debit: number;
  credit: number;
  ref_type: string | null;
  ref_id: string | null;
  prev_hash?: string | null;
  hash?: string | null;
  created_at: string;
}

export interface AuditEntry {
  id: number;
  user_id: string | null;
  user_email: string;
  action: string;
  entity: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
}
