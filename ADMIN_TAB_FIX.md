# Admin tab fix

## Cause

The dashboard sidebar checked the `admin_roles` table, while the protected `/admin` layout and backend admin APIs use `admin_users`. Supabase Row Level Security could also prevent the browser from reading the role directly, causing the tab to stay hidden.

## Updated files

- `app/api/admin/me/route.ts` — protected current-admin lookup using `admin_users`
- `components/dashboard/sidebar.tsx` — loads the admin role from `/api/admin/me`
- `app/admin/layout.tsx` — verifies access from `admin_users` with the server-only Supabase client
- `app/dashboard/admin/page.tsx` — forwards the legacy URL to `/admin`

## Required Vercel environment variable

At least one of these server-only variables must be configured in Vercel:

- `SUPABASE_SECRET_KEY` (preferred), or
- `SUPABASE_SERVICE_ROLE_KEY` (legacy fallback)

Do not prefix this secret with `NEXT_PUBLIC_`.

## Verify the admin record

Run in Supabase SQL Editor, replacing the email:

```sql
select
  u.id,
  u.email,
  a.role,
  a.is_active
from auth.users u
left join public.admin_users a on a.user_id = u.id
where lower(u.email) = lower('YOUR-ADMIN-EMAIL@example.com');
```

If no active row exists, create/update it:

```sql
insert into public.admin_users (user_id, role, is_active)
select id, 'super_admin', true
from auth.users
where lower(email) = lower('YOUR-ADMIN-EMAIL@example.com')
on conflict (user_id)
do update set role = excluded.role, is_active = true;
```
