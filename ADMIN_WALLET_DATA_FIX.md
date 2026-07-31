# Admin Wallet and Data Package Fix

This patch fixes two production issues:

1. **Wallet Management: `supabaseKey is required`**
   - The wallet API routes now use the shared server-only Supabase admin client.
   - It accepts `SUPABASE_SECRET_KEY` or the legacy `SUPABASE_SERVICE_ROLE_KEY`.

2. **Data Packages: `No data plans found`**
   - The VTPass backend returns operator identifiers as `id`.
   - The frontend previously expected only `operatorId`, causing requests such as `/api/data/plans/undefined`.
   - The frontend now normalizes either `id` or `operatorId`.

## Required Vercel environment variables

Set these on the remaining production project for Production, Preview, and Development as appropriate:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_BACKEND_URL`

Redeploy after changing environment variables.
