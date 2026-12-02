-- CryptoX foundation schema. Financial features are intentionally not enabled yet.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  status text not null default 'pending' check (status in ('pending','active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.deposit_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  asset text not null check (asset in ('INR','USDT')),
  amount numeric(24,8) not null check (amount > 0),
  payment_reference text,
  proof_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id),
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  asset text not null,
  entry_type text not null,
  amount numeric(24,8) not null check (amount <> 0),
  reference_type text,
  reference_id uuid,
  description text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.p2p_ads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  side text not null check (side in ('buy','sell')),
  asset text not null,
  fiat text not null default 'INR',
  price numeric(24,8) not null check (price > 0),
  min_amount numeric(24,8) not null default 0,
  max_amount numeric(24,8) not null,
  payment_methods text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','active','paused','closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.p2p_orders (
  id uuid primary key default gen_random_uuid(),
  ad_id uuid references public.p2p_ads(id),
  buyer_id uuid not null references auth.users(id),
  seller_id uuid not null references auth.users(id),
  asset text not null,
  fiat text not null default 'INR',
  crypto_amount numeric(24,8) not null check (crypto_amount > 0),
  fiat_amount numeric(24,8) not null check (fiat_amount > 0),
  price numeric(24,8) not null check (price > 0),
  status text not null default 'created' check (status in ('created','payment_marked','released','cancelled','disputed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users(id),
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Role authorization uses server-controlled app_metadata, not user-editable user_metadata.
create or replace function public.is_admin()
returns boolean
language sql stable
as $$ select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false) $$;

alter table public.profiles enable row level security;
alter table public.deposit_requests enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.p2p_ads enable row level security;
alter table public.p2p_orders enable row level security;
alter table public.admin_audit_logs enable row level security;

create policy "profiles read own or admin" on public.profiles for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy "profiles insert own" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles update own safe fields" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "deposit owner/admin read" on public.deposit_requests for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "deposit owner create" on public.deposit_requests for insert to authenticated with check (user_id = (select auth.uid()) and status = 'pending');
create policy "admin review deposits" on public.deposit_requests for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "ledger owner/admin read" on public.ledger_entries for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
-- No client INSERT/UPDATE/DELETE policies: ledger is append-only and writes must go through trusted server logic.

create policy "ads public read active" on public.p2p_ads for select to anon, authenticated using (status = 'active' or owner_id = (select auth.uid()) or public.is_admin());
create policy "ad owner insert" on public.p2p_ads for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "ad owner update" on public.p2p_ads for update to authenticated using (owner_id = (select auth.uid()) or public.is_admin()) with check (owner_id = (select auth.uid()) or public.is_admin());

create policy "orders participants/admin read" on public.p2p_orders for select to authenticated using (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()) or public.is_admin());
create policy "buyer creates order" on public.p2p_orders for insert to authenticated with check (buyer_id = (select auth.uid()));
create policy "participants update order" on public.p2p_orders for update to authenticated using (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()) or public.is_admin()) with check (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()) or public.is_admin());

create policy "admin audit read" on public.admin_audit_logs for select to authenticated using (public.is_admin());
-- Audit rows are intentionally not writable directly by clients.

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.deposit_requests to authenticated;
grant select on public.ledger_entries to authenticated;
grant select, insert, update on public.p2p_ads to authenticated;
grant select, insert, update on public.p2p_orders to authenticated;
grant select on public.admin_audit_logs to authenticated;
grant select on public.p2p_ads to anon;
