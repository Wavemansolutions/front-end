-- Create profiles table for user data
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  company_name text,
  phone text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create wallet table for wallet balance and transactions
create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  balance decimal(15,2) default 0.00,
  currency text default 'USD',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create wallet transactions table
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount decimal(15,2) not null,
  type text not null check (type in ('credit', 'debit')),
  description text,
  transaction_type text not null check (transaction_type in ('topup', 'payment', 'refund', 'transfer', 'service')),
  status text default 'completed' check (status in ('pending', 'completed', 'failed')),
  reference_id text unique,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security on tables
alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_transactions enable row level security;

-- Create policies for profiles table
create policy "Users can view their own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);

create policy "Users can update their own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Users can delete their own profile" on public.profiles
  for delete using (auth.uid() = id);

-- Create policies for wallets table
create policy "Users can view their own wallet" on public.wallets
  for select using (auth.uid() = user_id);

create policy "Users cannot insert wallets directly" on public.wallets
  for insert with check (false);

create policy "Users cannot update their wallet balance directly" on public.wallets
  for update using (false);

create policy "Users cannot delete their wallet" on public.wallets
  for delete using (false);

-- Create policies for wallet_transactions table
create policy "Users can view their own transactions" on public.wallet_transactions
  for select using (auth.uid() = user_id);

create policy "Users cannot insert transactions directly" on public.wallet_transactions
  for insert with check (false);

create policy "Users cannot update transactions" on public.wallet_transactions
  for update using (false);

create policy "Users cannot delete transactions" on public.wallet_transactions
  for delete using (false);

-- Create function to handle new user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email)
  )
  on conflict (id) do nothing;

  insert into public.wallets (user_id, balance, currency)
  values (new.id, 0.00, 'USD')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- Create trigger for new user signup
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
