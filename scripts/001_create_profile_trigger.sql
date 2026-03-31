-- Create a trigger function that automatically creates a profile for new users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    company_name,
    email,
    phone,
    avatar_url,
    created_at,
    updated_at
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'company_name', ''),
    new.email,
    '',
    null,
    now(),
    now()
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Drop the trigger if it already exists
drop trigger if exists on_auth_user_created on auth.users;

-- Create the trigger that fires when a new user is created
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
