-- ============================================
-- Paystack Integration Migration
-- ============================================

-- ============================================
-- 1. Create paystack_transactions Table
-- ============================================
CREATE TABLE paystack_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reference TEXT UNIQUE NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  amount_received DECIMAL(12,2),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed', 'cancelled')),
  payment_method TEXT,
  customer_code TEXT,
  authorization_code TEXT,
  authorization_url TEXT,
  access_code TEXT,
  authorization_extra JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  webhook_received_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_paystack_transactions_user_id ON paystack_transactions(user_id);
CREATE INDEX idx_paystack_transactions_reference ON paystack_transactions(reference);
CREATE INDEX idx_paystack_transactions_status ON paystack_transactions(status);
CREATE INDEX idx_paystack_transactions_created_at ON paystack_transactions(created_at);

ALTER TABLE paystack_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_can_view_own_paystack_transactions" ON paystack_transactions
  FOR SELECT USING (auth.uid() = user_id OR auth.uid() IN (
    SELECT user_id FROM admin_roles WHERE role IN ('super_admin', 'admin')
  ));

-- ============================================
-- 2. Create paystack_webhooks Table
-- ============================================
CREATE TABLE paystack_webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event TEXT NOT NULL,
  reference TEXT NOT NULL,
  transaction_id UUID REFERENCES paystack_transactions(id) ON DELETE SET NULL,
  payload JSONB,
  processed BOOLEAN DEFAULT FALSE,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_paystack_webhooks_reference ON paystack_webhooks(reference);
CREATE INDEX idx_paystack_webhooks_event ON paystack_webhooks(event);
CREATE INDEX idx_paystack_webhooks_processed ON paystack_webhooks(processed);

-- ============================================
-- 3. Update wallet_transactions Table
-- ============================================
ALTER TABLE wallet_transactions
ADD COLUMN paystack_transaction_id UUID REFERENCES paystack_transactions(id) ON DELETE SET NULL;

CREATE INDEX idx_wallet_transactions_paystack ON wallet_transactions(paystack_transaction_id);

-- ============================================
-- 4. Drop old Monnify-related tables (optional)
-- ============================================
-- DROP TABLE IF EXISTS virtual_accounts CASCADE;
