-- Create two_factor_auth table for storing 2FA configuration
create table if not exists public.two_factor_auth (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  secret text,
  is_enabled boolean default false,
  backup_codes text[] default array[]::text[],
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.two_factor_auth enable row level security;

-- Create policies
create policy "Users can view their own 2FA config" on public.two_factor_auth
  for select using (auth.uid() = user_id);

create policy "Users cannot insert 2FA directly" on public.two_factor_auth
  for insert with check (false);

create policy "Users cannot update 2FA directly" on public.two_factor_auth
  for update using (false);

create policy "Users cannot delete 2FA config" on public.two_factor_auth
  for delete using (false);

-- Create function to handle new 2FA entry on user creation
create or replace function public.handle_new_2fa()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.two_factor_auth (user_id, is_enabled)
  values (new.id, false)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- Create trigger for new 2FA setup
drop trigger if exists on_auth_user_created_2fa on auth.users;
create trigger on_auth_user_created_2fa
  after insert on auth.users
  for each row
  execute function public.handle_new_2fa();
