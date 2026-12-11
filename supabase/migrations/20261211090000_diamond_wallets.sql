-- Server-backed diamond wallets and Xsolla purchase ledger.
--
-- Apply this in the project's own Supabase (Lovable Cloud) database: paste it in
-- the SQL editor, or run it through the migration tool that owns the schema.
-- Diamond balances are only ever written by `credit_diamonds`, which the
-- `xsolla-webhook` server route calls with the service role key.

create table if not exists public.wallets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  diamonds integer not null default 0 check (diamonds >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.diamond_transactions (
  id uuid primary key default gen_random_uuid(),
  provider_tx_id text unique not null,
  user_id uuid not null,
  sku text not null,
  diamonds_added integer not null,
  created_at timestamptz not null default now()
);

create index if not exists diamond_transactions_user_id_idx
  on public.diamond_transactions (user_id);

alter table public.wallets enable row level security;
alter table public.diamond_transactions enable row level security;

-- Clients may only read their own rows; no client insert/update/delete at all.
revoke all on public.wallets from anon, authenticated;
revoke all on public.diamond_transactions from anon, authenticated;
grant select on public.wallets to authenticated;
grant select on public.diamond_transactions to authenticated;

drop policy if exists "wallets select own" on public.wallets;
create policy "wallets select own" on public.wallets
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "diamond transactions select own" on public.diamond_transactions;
create policy "diamond transactions select own" on public.diamond_transactions
  for select to authenticated
  using (auth.uid() = user_id);

-- Credits diamonds exactly once per provider transaction id.
-- Records the transaction first: if the provider id is already there the insert
-- conflicts, no diamonds are added, and the current balance is returned.
create or replace function public.credit_diamonds(
  p_provider_tx_id text,
  p_user_id uuid,
  p_sku text,
  p_diamonds integer
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
begin
  if p_provider_tx_id is null or p_provider_tx_id = '' then
    raise exception 'credit_diamonds: provider transaction id is required';
  end if;
  if p_user_id is null then
    raise exception 'credit_diamonds: user id is required';
  end if;
  if p_diamonds is null or p_diamonds <= 0 then
    raise exception 'credit_diamonds: diamonds must be a positive amount';
  end if;

  insert into public.diamond_transactions (provider_tx_id, user_id, sku, diamonds_added)
  values (p_provider_tx_id, p_user_id, p_sku, p_diamonds)
  on conflict (provider_tx_id) do nothing;

  -- FOUND is false when the conflict skipped the insert: already credited.
  if not found then
    select coalesce(w.diamonds, 0) into v_balance
      from public.wallets w where w.user_id = p_user_id;
    return coalesce(v_balance, 0);
  end if;

  insert into public.wallets (user_id, diamonds, updated_at)
  values (p_user_id, p_diamonds, now())
  on conflict (user_id) do update
    set diamonds = public.wallets.diamonds + excluded.diamonds,
        updated_at = now()
  returning diamonds into v_balance;

  return v_balance;
end;
$$;

-- Only the service role may credit diamonds; browsers cannot call this.
revoke all on function public.credit_diamonds(text, uuid, text, integer)
  from public, anon, authenticated;
grant execute on function public.credit_diamonds(text, uuid, text, integer)
  to service_role;
