-- Drop existing table if it exists with issues
drop table if exists public.wallet_transactions cascade;

-- Create wallet_transactions table to track all balance changes
create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  amount numeric(15, 2) not null,
  type text not null check (type in ('credit', 'debit')),
  status text not null default 'completed' check (status in ('completed', 'pending', 'failed')),
  description text,
  monnify_reference text unique,
  created_at timestamp with time zone default now()
);

-- Enable RLS
alter table public.wallet_transactions enable row level security;

-- RLS Policies
create policy "users_view_own_transactions" on public.wallet_transactions
  for select using (auth.uid() = user_id);

create policy "system_can_insert" on public.wallet_transactions
  for insert with check (true);

-- Indexes for performance
create index idx_wallet_transactions_user_id on public.wallet_transactions(user_id);
create index idx_wallet_transactions_monnify_ref on public.wallet_transactions(monnify_reference);
create index idx_wallet_transactions_created_at on public.wallet_transactions(created_at desc);
