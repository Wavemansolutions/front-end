# Paystack Payment Integration Setup Guide

## Overview
This project uses **Paystack** for all payment processing. All Monnify references have been removed and replaced with Paystack.

## Setup Instructions

### 1. Get Your Paystack Keys

1. Sign up at [Paystack.com](https://paystack.com)
2. Go to **Settings → API Keys & Webhooks**
3. Copy your **Secret Key** and **Public Key**

### 2. Backend Setup (.env)

Create or update `backend/.env`:

```bash
# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_KEY=your_service_role_key

# Server Configuration
PORT=5000
NODE_ENV=development
APP_URL=http://localhost:3000
FRONTEND_URL=http://localhost:3000

# Paystack Configuration (REQUIRED)
PAYSTACK_SECRET_KEY=sk_test_your_secret_key
PAYSTACK_PUBLIC_KEY=pk_test_your_public_key

# Database Logging
LOG_LEVEL=info
LOG_FILE=combined.log
```

### 3. Frontend Setup (.env.local)

Create or update `frontend/.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_test_your_public_key
```

### 4. Database Setup

Run the Paystack migration SQL in Supabase SQL Editor:

```bash
# Located at: scripts/02-paystack-migration.sql
```

This creates:
- `paystack_transactions` table - All Paystack transactions
- `paystack_webhooks` table - Webhook logs
- Enhanced `wallet_transactions` with Paystack references

### 5. Backend Startup

```bash
cd backend
npm install
npm run dev
```

The backend will start on http://localhost:5000 with these endpoints:
- `POST /api/paystack/initialize` - Initialize payment
- `POST /api/paystack/webhook` - Handle Paystack webhooks
- `GET /api/paystack/verify/:reference` - Verify payment status

### 6. Frontend Startup

```bash
cd frontend
npm install
npm run dev
```

The frontend will start on http://localhost:3000

## Payment Flow

1. **User clicks "Add Funds"** on wallet page
2. **Frontend calls** `/api/paystack/initialize` with amount
3. **Backend** creates Paystack transaction and returns authorization URL
4. **User redirected** to Paystack checkout
5. **After payment**, Paystack webhook calls `/api/paystack/webhook`
6. **Backend verifies** payment and credits user wallet
7. **User sees** updated balance instantly

## Database Tables

### paystack_transactions
- `id` - Unique transaction ID
- `user_id` - User who made the payment
- `reference` - Paystack transaction reference
- `amount` - Amount in Naira
- `status` - pending | success | failed | cancelled
- `authorization_url` - Checkout link
- `created_at` - When transaction was created
- `webhook_received_at` - When webhook was processed

### paystack_webhooks
- `id` - Webhook event ID
- `event` - Event type
- `reference` - Transaction reference
- `payload` - Full webhook data
- `processed` - Whether webhook was processed
- `error_message` - Any errors processing webhook

## API Endpoints

### Initialize Payment
```
POST /api/paystack/initialize
{
  "userId": "user-uuid",
  "customerEmail": "user@example.com",
  "amount": 5000,
  "customerName": "John Doe"
}

Response:
{
  "success": true,
  "data": {
    "authorization_url": "https://checkout.paystack.com/...",
    "access_code": "...",
    "reference": "..."
  }
}
```

### Webhook Handler
```
POST /api/paystack/webhook
Automatically processes payment and credits wallet
```

### Verify Payment
```
GET /api/paystack/verify/:reference

Response:
{
  "success": true|false,
  "data": { ... }
}
```

## Removed Files

The following Monnify-related files have been completely removed:
- ❌ `lib/monnify/types.ts`
- ❌ `lib/monnify/server.ts`
- ❌ `lib/monnify/client.ts`
- ❌ `scripts/002_create_monnify_accounts.sql`
- ❌ `app/api/monnify/webhook/route.ts`
- ❌ `MONNIFY_ENV_SETUP.md`

## Testing

### Test Payment Flow
1. Start backend: `npm run dev` (from backend folder)
2. Start frontend: `npm run dev` (from frontend folder)
3. Go to http://localhost:3000/dashboard/wallet
4. Click "Add Funds"
5. Enter test amount (minimum ₦100)
6. Use Paystack test card: `4111 1111 1111 1111` with any future date

### Check Transaction Logs
Run in Supabase SQL Editor:
```sql
SELECT * FROM paystack_transactions ORDER BY created_at DESC LIMIT 10;
SELECT * FROM paystack_webhooks ORDER BY created_at DESC LIMIT 10;
```

## Troubleshooting

### Backend not starting?
- Verify `PAYSTACK_SECRET_KEY` and `SUPABASE_SERVICE_KEY` are set
- Check PORT 5000 is not in use
- Run `npm install` to install dependencies

### Payment not creating?
- Verify backend is running on http://localhost:5000
- Check browser console for API errors
- Verify `PAYSTACK_SECRET_KEY` is correct

### Webhook not processing?
- Check Paystack dashboard for webhook delivery logs
- Verify wallet exists for user in database
- Check Supabase for webhook records in `paystack_webhooks` table

## Admin Panel

Admins can view all Paystack transactions in `/admin/transactions` and manually adjust user wallets if needed.

All payment history is tracked and audited automatically.
