-- StockTax Pro - Supabase schema (run in Supabase SQL editor)

create extension if not exists "pgcrypto";

-- Profiles (optional, but handy for future)
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Trades uploaded/parsed by the user.
-- Note: `id` is a text id so we can reuse parser-generated ids (e.g. "parsed-123").
create table if not exists public.trades (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,

  symbol text not null,
  exchange text not null check (exchange in ('NSE', 'BSE')),
  trade_type text not null check (trade_type in ('DELIVERY', 'INTRADAY', 'FNO')),

  buy_date timestamptz not null,
  sell_date timestamptz,

  buy_price numeric not null,
  sell_price numeric,
  quantity integer not null,
  brokerage numeric not null default 0,
  holding_period integer,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trades_user_id_idx on public.trades (user_id);
create index if not exists trades_user_sell_date_idx on public.trades (user_id, sell_date);

create table if not exists public.carry_forward_losses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  fy text not null,
  stcl numeric not null default 0,
  ltcl numeric not null default 0,
  speculative_loss numeric not null default 0,
  non_speculative_loss numeric not null default 0,
  expiry_fy text not null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (user_id, fy)
);

create index if not exists carry_forward_losses_user_id_idx on public.carry_forward_losses (user_id);

-- RLS
alter table public.profiles enable row level security;
alter table public.trades enable row level security;
alter table public.carry_forward_losses enable row level security;

-- Policies: only the authenticated user can access their rows.
do $$ begin
  create policy "profiles_select_own" on public.profiles
    for select to authenticated
    using (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "profiles_upsert_own" on public.profiles
    for insert to authenticated
    with check (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "profiles_update_own" on public.profiles
    for update to authenticated
    using (user_id = auth.uid())
    with check (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "trades_select_own" on public.trades
    for select to authenticated
    using (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "trades_insert_own" on public.trades
    for insert to authenticated
    with check (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "trades_update_own" on public.trades
    for update to authenticated
    using (user_id = auth.uid())
    with check (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "trades_delete_own" on public.trades
    for delete to authenticated
    using (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "cfl_select_own" on public.carry_forward_losses
    for select to authenticated
    using (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "cfl_insert_own" on public.carry_forward_losses
    for insert to authenticated
    with check (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "cfl_update_own" on public.carry_forward_losses
    for update to authenticated
    using (user_id = auth.uid())
    with check (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "cfl_delete_own" on public.carry_forward_losses
    for delete to authenticated
    using (user_id = auth.uid());
exception when duplicate_object then null; end $$;

