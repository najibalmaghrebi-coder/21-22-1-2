-- ============================================================
-- Waqf Bank — development upgrade (P1..P4)
-- ============================================================

-- ---------- P1: return distributions ----------
create table if not exists public.distributions (
  id uuid primary key default gen_random_uuid(),
  endowment_id uuid not null references public.endowments(id) on delete cascade,
  total_return numeric not null check (total_return >= 0),
  dev_amount numeric not null default 0 check (dev_amount >= 0),
  projects_amount numeric not null default 0 check (projects_amount >= 0),
  waqif_amount numeric not null default 0 check (waqif_amount >= 0),
  entry_date date not null default current_date,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.endowments add column if not exists end_date date;

-- ---------- P1: waqf sukuk ----------
create table if not exists public.sukuk (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text not null default '',
  unit_price numeric not null check (unit_price > 0),
  units int not null check (units > 0),
  subscribed int not null default 0 check (subscribed >= 0),
  return_rate numeric not null default 0 check (return_rate >= 0),
  status text not null default 'open' check (status in ('open','closed','redeemed')),
  notes text,
  created_at timestamptz not null default now()
);

-- ---------- P1/P2: social funds (zakat / donations / qard pool) ----------
create table if not exists public.social_funds (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('zakat','donation','qard_pool')),
  name text not null,
  balance numeric not null default 0 check (balance >= 0),
  created_at timestamptz not null default now()
);

-- ---------- P2: impact metrics ----------
create table if not exists public.impact_metrics (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  value numeric not null default 0,
  unit text not null default '',
  recorded_at timestamptz not null default now()
);

-- ---------- P4: branches ----------
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  is_mobile boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.accounts add column if not exists branch_id uuid references public.branches(id);
alter table public.financings add column if not exists branch_id uuid references public.branches(id);

-- ---------- P3: shariah board minutes ----------
create table if not exists public.shariah_minutes (
  id uuid primary key default gen_random_uuid(),
  session_date date not null default current_date,
  attendees text not null default '',
  summary text not null default '',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- ---------- P4: in-kind asset leases ----------
create table if not exists public.asset_leases (
  id uuid primary key default gen_random_uuid(),
  endowment_id uuid not null references public.endowments(id) on delete cascade,
  tenant text not null,
  annual_rent numeric not null default 0 check (annual_rent >= 0),
  start_date date,
  end_date date,
  status text not null default 'active' check (status in ('active','expired','terminated')),
  created_at timestamptz not null default now()
);

-- ---------- P3: ledger hash chain ----------
alter table public.ledger_entries add column if not exists prev_hash text;
alter table public.ledger_entries add column if not exists hash text;

-- id must be settable inside BEFORE INSERT trigger to build the chain
-- (dropping identity also drops its owned sequence, so recreate it)
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='ledger_entries'
               and column_name='id' and is_identity='YES') then
    execute 'alter table public.ledger_entries alter column id drop identity';
  end if;
end $$;
create sequence if not exists public.ledger_entries_id_seq owned by public.ledger_entries.id;
alter table public.ledger_entries alter column id set default nextval('public.ledger_entries_id_seq'::regclass);

create or replace function public.ledger_link_hash()
returns trigger language plpgsql as $$
declare prev text;
begin
  if new.id is null then
    new.id := nextval('public.ledger_entries_id_seq'::regclass);
  end if;
  select hash into prev from public.ledger_entries order by id desc limit 1;
  new.prev_hash := prev;
  new.hash := encode(
    extensions.digest(
      coalesce(prev,'GENESIS') || ':' || new.id || ':' || new.entry_date::text || ':' ||
      new.category || ':' || new.account_ref || ':' || new.debit::text || ':' || new.credit::text,
      'sha256'),
    'hex');
  return new;
end $$;

drop trigger if exists trg_ledger_hash on public.ledger_entries;
create trigger trg_ledger_hash before insert on public.ledger_entries
for each row execute function public.ledger_link_hash();

-- backfill the chain for existing rows (temporarily lifting the immutability guard)
alter table public.ledger_entries disable trigger trg_ledger_immutable;
do $$
declare r record; prev text := 'GENESIS'; calc text;
begin
  for r in select * from public.ledger_entries order by id loop
    calc := encode(
      extensions.digest(
        coalesce(prev,'GENESIS') || ':' || r.id || ':' || r.entry_date::text || ':' ||
        r.category || ':' || r.account_ref || ':' || r.debit::text || ':' || r.credit::text,
        'sha256'),
      'hex');
    update public.ledger_entries set prev_hash = prev, hash = calc where id = r.id;
    prev := calc;
  end loop;
end $$;
alter table public.ledger_entries enable trigger trg_ledger_immutable;

-- tamper-evidence verification (server-side; client reads the verdict only)
create or replace function public.verify_ledger_chain()
returns jsonb language plpgsql stable security definer set search_path = public, extensions as $$
declare r record; prev text := 'GENESIS'; calc text;
begin
  for r in select * from public.ledger_entries order by id loop
    calc := encode(
      extensions.digest(
        coalesce(prev,'GENESIS') || ':' || r.id || ':' || r.entry_date::text || ':' ||
        r.category || ':' || r.account_ref || ':' || r.debit::text || ':' || r.credit::text,
        'sha256'),
      'hex');
    if calc is distinct from r.hash then
      return jsonb_build_object('valid', false, 'broken_at', r.id);
    end if;
    prev := r.hash;
  end loop;
  return jsonb_build_object('valid', true, 'entries', (select count(*) from public.ledger_entries));
end $$;

-- ---------- RLS for new tables ----------
alter table public.distributions enable row level security;
alter table public.sukuk enable row level security;
alter table public.social_funds enable row level security;
alter table public.impact_metrics enable row level security;
alter table public.branches enable row level security;
alter table public.shariah_minutes enable row level security;
alter table public.asset_leases enable row level security;

drop policy if exists newtables_select on public.distributions;
create policy distributions_select on public.distributions for select to authenticated using (true);
create policy distributions_write on public.distributions for all to authenticated
  using (public.is_role(array['admin','operations','accountant']))
  with check (public.is_role(array['admin','operations','accountant']));

create policy sukuk_select on public.sukuk for select to authenticated using (true);
create policy sukuk_write on public.sukuk for all to authenticated
  using (public.is_role(array['admin','operations','accountant']))
  with check (public.is_role(array['admin','operations','accountant']));

create policy funds_select on public.social_funds for select to authenticated using (true);
create policy funds_write on public.social_funds for all to authenticated
  using (public.is_role(array['admin','operations','accountant']))
  with check (public.is_role(array['admin','operations','accountant']));

create policy impact_select on public.impact_metrics for select to authenticated using (true);
create policy impact_write on public.impact_metrics for all to authenticated
  using (public.is_role(array['admin','operations','accountant']))
  with check (public.is_role(array['admin','operations','accountant']));

create policy branches_select on public.branches for select to authenticated using (true);
create policy branches_write on public.branches for all to authenticated
  using (public.is_role(array['admin']))
  with check (public.is_role(array['admin']));

create policy minutes_select on public.shariah_minutes for select to authenticated using (true);
create policy minutes_insert on public.shariah_minutes for insert to authenticated
  with check (public.is_role(array['shariah','admin']));

create policy leases_select on public.asset_leases for select to authenticated using (true);
create policy leases_write on public.asset_leases for all to authenticated
  using (public.is_role(array['admin','operations','accountant']))
  with check (public.is_role(array['admin','operations','accountant']));
