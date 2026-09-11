-- ============================================================
-- Waqf Sustainable Development Bank — schema, RLS, guard triggers
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- enums (as text + checks for easy evolution) ----------
-- roles: admin | executive | accountant | operations | shariah | auditor

-- ---------- helper: current user's role (bodies reference tables created below) ----------
create or replace function public.current_role()
returns text language plpgsql stable security definer set search_path = public as $$
declare r text;
begin
  select p.role into r from public.profiles p where p.user_id = auth.uid();
  return r;
end $$;

create or replace function public.is_role(roles text[])
returns boolean language plpgsql stable security definer set search_path = public as $$
declare ok boolean;
begin
  select public.current_role() = any(roles) into ok;
  return coalesce(ok, false);
end $$;

-- ---------- tables ----------

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  full_name_en text not null default '',
  role text not null check (role in ('admin','executive','accountant','operations','shariah','auditor')),
  lang text not null default 'ar',
  created_at timestamptz not null default now()
);

create table if not exists public.endowments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text not null default '',
  waqif_name text not null,
  kind text not null check (kind in ('cash','inkind')),
  asset_kind text,                       -- for inkind: real_estate | land | other
  asset_desc text,
  value numeric not null check (value >= 0),
  status text not null check (status in ('perpetual','temporary','quarter')),
  dev_pct numeric not null default 25 check (dev_pct between 0 and 100),
  projects_pct numeric not null default 60 check (projects_pct between 0 and 100),
  waqif_pct numeric not null default 15 check (waqif_pct between 0 and 100),
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  check (dev_pct + projects_pct + waqif_pct = 100)
);

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  account_no text not null unique,
  holder_name text not null,
  holder_kind text not null check (holder_kind in ('waqif','depositor','beneficiary')),
  national_id text,
  biometric_ref text,                    -- biometric fingerprint reference
  phone text,
  balance numeric not null default 0 check (balance >= 0),
  status text not null default 'active' check (status in ('active','frozen')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  name_en text not null default '',
  sector text not null check (sector in ('agriculture','health','education','water','energy','sme')),
  sdg_goal int not null check (sdg_goal between 1 and 17),
  budget numeric not null check (budget >= 0),
  spent numeric not null default 0 check (spent >= 0),
  beneficiaries int not null default 0,
  status text not null default 'planned' check (status in ('planned','active','completed')),
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.financings (
  id uuid primary key default gen_random_uuid(),
  ref_no text not null unique,
  kind text not null check (kind in ('murabaha','musharaka','mudaraba','istisnaa','qard_hasan')),
  project_id uuid references public.projects(id),
  client_name text not null,
  principal numeric not null check (principal > 0),
  profit_rate numeric not null default 0 check (profit_rate >= 0),  -- % annual (murabaha/istisnaa) or profit-share % (musharaka/mudaraba)
  term_months int not null default 12 check (term_months between 1 and 240),
  status text not null default 'draft' check (status in ('draft','pending','approved','rejected','active','completed')),
  shariah_justification text not null default '',
  decision_note text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create table if not exists public.shariah_reviews (
  id uuid primary key default gen_random_uuid(),
  financing_id uuid not null references public.financings(id) on delete cascade,
  decision text not null check (decision in ('approved','rejected')),
  notes text not null default '',
  reviewer uuid references auth.users(id),
  reviewer_name text not null default '',
  decided_at timestamptz not null default now()
);

-- append-only double-entry ledger
create table if not exists public.ledger_entries (
  id bigint generated always as identity primary key,
  entry_date date not null default current_date,
  description text not null,
  category text not null check (category in ('waqf_in','deposit','return','disbursement','repayment','reversal','allocation','adjustment')),
  account_ref text not null default '',
  debit numeric not null default 0 check (debit >= 0),
  credit numeric not null default 0 check (credit >= 0),
  ref_type text,
  ref_id uuid,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  check (debit = 0 or credit = 0)
);

-- tamper-evident audit log
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id),
  user_email text not null default '',
  action text not null,
  entity text not null default '',
  entity_id text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------- guard triggers ----------

-- financing lifecycle: cannot approve/activate without prior shariah approval
create or replace function public.financing_guard()
returns trigger language plpgsql as $$
begin
  if new.status in ('approved','active') and (old.status is null or old.status not in ('approved','active','completed')) then
    if not exists (
      select 1 from public.shariah_reviews r
      where r.financing_id = new.id and r.decision = 'approved'
    ) then
      raise exception 'SHARIAH_GATE: financing % cannot be approved/activated without a prior approved shariah review', new.ref_no;
    end if;
  end if;
  if new.status = 'active' then
    new.approved_at = coalesce(old.approved_at, now());
  end if;
  return new;
end $$;

drop trigger if exists trg_financing_guard on public.financings;
create trigger trg_financing_guard before update on public.financings
for each row execute function public.financing_guard();

-- ledger is append-only: block update/delete at engine level too
create or replace function public.ledger_immutable()
returns trigger language plpgsql as $$
begin
  raise exception 'LEDGER_IMMUTABLE: ledger entries cannot be modified or deleted (append-only)';
end $$;

drop trigger if exists trg_ledger_immutable on public.ledger_entries;
create trigger trg_ledger_immutable before update or delete on public.ledger_entries
for each row execute function public.ledger_immutable();

-- shariah review role check (defense in depth on top of RLS)
create or replace function public.shariah_review_guard()
returns trigger language plpgsql as $$
begin
  -- allow server-side administration path (no interactive session), RLS still governs normal users
  if auth.uid() is null then
    return new;
  end if;
  if not public.is_role(array['shariah','admin']) then
    raise exception 'SHARIAH_ONLY: only the shariah board may record review decisions';
  end if;
  return new;
end $$;

drop trigger if exists trg_shariah_guard on public.shariah_reviews;
create trigger trg_shariah_guard before insert on public.shariah_reviews
for each row execute function public.shariah_review_guard();

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.endowments enable row level security;
alter table public.accounts enable row level security;
alter table public.projects enable row level security;
alter table public.financings enable row level security;
alter table public.shariah_reviews enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.audit_log enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (true);
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
  using (user_id = auth.uid() or public.is_role(array['admin']))
  with check (user_id = auth.uid() or public.is_role(array['admin']));

-- read-shared tables
drop policy if exists endowments_select on public.endowments;
create policy endowments_select on public.endowments for select to authenticated using (true);
drop policy if exists endowments_write on public.endowments;
create policy endowments_write on public.endowments for all to authenticated
  using (public.is_role(array['admin','operations','accountant']))
  with check (public.is_role(array['admin','operations','accountant']));

drop policy if exists accounts_select on public.accounts;
create policy accounts_select on public.accounts for select to authenticated using (true);
drop policy if exists accounts_write on public.accounts;
create policy accounts_write on public.accounts for all to authenticated
  using (public.is_role(array['admin','operations','accountant']))
  with check (public.is_role(array['admin','operations','accountant']));

drop policy if exists projects_select on public.projects;
create policy projects_select on public.projects for select to authenticated using (true);
drop policy if exists projects_write on public.projects;
create policy projects_write on public.projects for all to authenticated
  using (public.is_role(array['admin','operations','accountant']))
  with check (public.is_role(array['admin','operations','accountant']));

drop policy if exists financings_select on public.financings;
create policy financings_select on public.financings for select to authenticated using (true);
drop policy if exists financings_write on public.financings;
create policy financings_write on public.financings for all to authenticated
  using (public.is_role(array['admin','operations','accountant']))
  with check (public.is_role(array['admin','operations','accountant']));

-- shariah board may flip the status of a reviewed financing (guard trigger validates transitions)
drop policy if exists financings_shariah_update on public.financings;
create policy financings_shariah_update on public.financings for update to authenticated
  using (public.is_role(array['shariah']))
  with check (public.is_role(array['shariah']));

drop policy if exists reviews_select on public.shariah_reviews;
create policy reviews_select on public.shariah_reviews for select to authenticated using (true);
drop policy if exists reviews_insert on public.shariah_reviews;
create policy reviews_insert on public.shariah_reviews for insert to authenticated
  with check (public.is_role(array['shariah','admin']));
-- no update/delete policies: reviews are immutable once recorded

drop policy if exists ledger_select on public.ledger_entries;
create policy ledger_select on public.ledger_entries for select to authenticated using (true);
drop policy if exists ledger_insert on public.ledger_entries;
create policy ledger_insert on public.ledger_entries for insert to authenticated
  with check (public.is_role(array['admin','accountant','operations']));
-- no update/delete policies + engine trigger: append-only enforced

drop policy if exists audit_select on public.audit_log;
create policy audit_select on public.audit_log for select to authenticated
  using (public.is_role(array['admin','auditor']));
drop policy if exists audit_insert on public.audit_log;
create policy audit_insert on public.audit_log for insert to authenticated with check (true);
-- no update/delete: audit trail is immutable
