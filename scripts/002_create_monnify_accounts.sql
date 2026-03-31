-- Create monnify_accounts table to track virtual bank accounts
CREATE TABLE IF NOT EXISTS public.monnify_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_number TEXT NOT NULL UNIQUE,
  account_name TEXT NOT NULL,
  bank_code TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  reservation_reference TEXT UNIQUE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'closed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.monnify_accounts ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view only their own virtual accounts
CREATE POLICY "Users can view their own virtual accounts" ON public.monnify_accounts
  FOR SELECT USING (auth.uid() = user_id);

-- RLS Policy: Users cannot insert virtual accounts directly (only via API)
CREATE POLICY "Users cannot insert virtual accounts directly" ON public.monnify_accounts
  FOR INSERT WITH CHECK (FALSE);

-- RLS Policy: Users cannot update virtual accounts directly
CREATE POLICY "Users cannot update virtual accounts directly" ON public.monnify_accounts
  FOR UPDATE USING (FALSE);

-- RLS Policy: Users cannot delete virtual accounts
CREATE POLICY "Users cannot delete virtual accounts" ON public.monnify_accounts
  FOR DELETE USING (FALSE);

-- Create index for fast lookups
CREATE INDEX idx_monnify_accounts_user_id ON public.monnify_accounts(user_id);
CREATE INDEX idx_monnify_accounts_account_number ON public.monnify_accounts(account_number);
