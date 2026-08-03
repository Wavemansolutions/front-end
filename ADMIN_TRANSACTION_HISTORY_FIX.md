# Admin transaction history fix

This update fixes `/admin/transactions` not showing wallet activity for newly registered users.

## Root cause

The admin page queried `wallet_transactions` directly from the browser. Supabase Row Level Security only permits users to read their own transaction rows, so the admin browser session could not reliably see other users' records.

## Changes

- Added `GET /api/admin/transactions`, which authenticates the admin and reads the ledger with the server-only Supabase secret key.
- Changed the admin transaction page to use that protected API.
- Added user name/email information to transaction rows.
- Fixed the edit route to use `admin_users` instead of the obsolete `admin_roles` table.
- Fixed the edit payload mismatch (`newDescription`/`newStatus`).
- Standardized successful status to `completed`.
- Added wallet rollback when an admin balance adjustment cannot be written to transaction history.
- Added `transaction_type` to manual wallet ledger rows.

## Required Vercel variables

Set one server-only secret:

- `SUPABASE_SECRET_KEY`, or
- `SUPABASE_SERVICE_ROLE_KEY`

Also set `NEXT_PUBLIC_SUPABASE_URL` and the frontend publishable/anonymous key.
