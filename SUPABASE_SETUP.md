# Supabase Backend Configuration

Add these environment variables to your `.env.local` file:

```
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Site URL (for email redirects)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## Getting Your Supabase Credentials

1. Go to https://supabase.com and sign in
2. Create a new project
3. In Project Settings > API, copy:
   - **NEXT_PUBLIC_SUPABASE_URL**: The API URL
   - **NEXT_PUBLIC_SUPABASE_ANON_KEY**: The anon (public) API key
   - **SUPABASE_SERVICE_ROLE_KEY**: The service role key (keep this secret!)

## Database Schema

The migration script (`scripts/001_create_users_and_wallet.sql`) creates:

- **profiles table**: User profile information
- **wallets table**: User wallet with balance
- **wallet_transactions table**: Transaction history

All tables have Row Level Security (RLS) enabled to ensure users can only access their own data.

## Features

✅ Secure authentication with Supabase Auth
✅ Wallet management with balance tracking
✅ Transaction history
✅ Row Level Security for data protection
✅ Email verification on signup
✅ Password reset functionality
✅ Profile management

## API Endpoints

- `POST /api/auth/supabase/register` - Register new user
- `POST /api/auth/supabase/login` - Login user
- `GET /api/wallet/manage` - Get wallet balance
- `POST /api/wallet/manage` - Add/deduct from wallet
- `GET /api/wallet/transactions` - Get transaction history
- `GET /auth/callback` - Email verification callback
