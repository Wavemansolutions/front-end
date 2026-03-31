# Backend Server Setup Guide

## Issue: "Unexpected token '<', "<!DOCTYPE"... is not valid JSON"

This error occurs when the backend server is not running. The frontend is trying to call `/api/paystack/initialize` but the backend server (on port 5000) is not responding.

## Quick Start

### 1. Setup Backend Environment Variables

Create or update `/backend/.env` with:

```
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_KEY=your_supabase_service_role_key
PAYSTACK_SECRET_KEY=your_paystack_secret_key
PAYSTACK_PUBLIC_KEY=your_paystack_public_key
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
APP_URL=http://localhost:3000
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Start the Backend Server

```bash
npm run dev
```

You should see:
```
✅ Paystack Backend server running on http://localhost:5000
📡 Supabase connected: your_supabase_url
```

### 4. In Another Terminal, Start the Frontend

```bash
npm run dev
```

The frontend runs on `http://localhost:3000`

## How It Works

1. **User clicks "Add Funds"** → Enters amount
2. **Frontend calls** `/api/paystack/initialize` → Backend initializes Paystack payment
3. **User redirected** → Paystack checkout page
4. **Payment completes** → Paystack sends webhook to backend
5. **Wallet auto-credits** → Backend receives webhook, updates wallet balance
6. **User redirected back** → Frontend shows updated balance

## Backend Endpoints

- `POST /api/paystack/initialize` - Start payment checkout
- `POST /api/paystack/webhook` - Receive payment success webhooks
- `GET /api/paystack/verify/:reference` - Verify payment status

## Troubleshooting

**Error: "Cannot find module 'supabase'"**
```bash
cd backend
npm install @supabase/supabase-js express cors dotenv
```

**Error: "SUPABASE_URL is not set"**
- Check your `/backend/.env` file has all required variables
- Restart backend: `npm run dev`

**Error: "Failed to initialize payment"**
- Check PAYSTACK keys are correct
- Check backend logs for error details

**Frontend shows "Backend not responding"**
- Make sure backend is running: `npm run dev` in `/backend` folder
- Check backend is on port 5000 (not 3000)
- Clear browser cache and refresh

## Database Setup

The SQL migrations are already created:

1. `scripts/01-admin-panel-migration.sql` - Admin tables
2. `scripts/02-paystack-migration.sql` - Paystack tables
3. `scripts/04-drop-and-recreate-rls.sql` - Fixed RLS policies
4. `scripts/05-disable-admin-rls.sql` - Disabled admin_roles RLS

All have been executed. No additional setup needed.

## Testing Payment Flow

1. Start backend: `cd backend && npm run dev`
2. Start frontend: `npm run dev`
3. Login: `admin@telecom.com` / your password
4. Go to Dashboard → Wallet
5. Click "+ Add Funds"
6. Enter amount (e.g., 1000)
7. Click "Pay with Paystack"
8. You'll be redirected to Paystack test checkout
9. Use Paystack test card: 4084084084084081, expiry: any future date, CVV: 123
10. Complete payment
11. Wallet should auto-update with funds

## Production Deployment

When deploying to production:

1. Update `FRONTEND_URL` and `APP_URL` to your production URLs
2. Set `NODE_ENV=production`
3. Use real Paystack live keys (not test keys)
4. Configure proper CORS headers for your domain
5. Use environment variables for sensitive data

