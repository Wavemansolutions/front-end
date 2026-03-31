-- Admin Panel Database Migrations
-- Run these SQL commands in Supabase SQL Editor

-- ============================================
-- 1. Create admin_roles Table
-- ============================================
CREATE TABLE admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'moderator')),
  permissions JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id)
);

-- Index for faster lookups
CREATE INDEX idx_admin_roles_user_id ON admin_roles(user_id);
CREATE INDEX idx_admin_roles_role ON admin_roles(role);

-- RLS Policies for admin_roles
ALTER TABLE admin_roles ENABLE ROW LEVEL SECURITY;

-- Admins can view admin roles (check auth metadata instead of subquery to avoid recursion)
CREATE POLICY "admin_can_view_admin_roles" ON admin_roles
  FOR SELECT USING (
    auth.uid() = user_id  -- Users can see their own role
  );

-- Super admin can manage roles
CREATE POLICY "super_admin_can_manage_roles" ON admin_roles
  FOR UPDATE USING (
    auth.uid() = user_id OR
    (SELECT role FROM admin_roles WHERE user_id = auth.uid()) = 'super_admin'
  );

CREATE POLICY "super_admin_can_insert_roles" ON admin_roles
  FOR INSERT WITH CHECK (
    (SELECT role FROM admin_roles WHERE user_id = auth.uid()) = 'super_admin'
  );

CREATE POLICY "super_admin_can_delete_roles" ON admin_roles
  FOR DELETE USING (
    (SELECT role FROM admin_roles WHERE user_id = auth.uid()) = 'super_admin'
  );

-- ============================================
-- 2. Create service_status Table
-- ============================================
CREATE TABLE service_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_name TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'maintenance', 'disabled')),
  api_endpoint TEXT,
  reason TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_service_status_service_name ON service_status(service_name);

-- RLS Policies for service_status
ALTER TABLE service_status ENABLE ROW LEVEL SECURITY;

-- Anyone can view service status
CREATE POLICY "anyone_can_view_service_status" ON service_status
  FOR SELECT USING (true);

-- Only admins can modify service status
CREATE POLICY "admin_can_modify_service_status" ON service_status
  FOR ALL USING (
    (SELECT role FROM admin_roles WHERE user_id = auth.uid() AND role IN ('super_admin', 'admin')) IS NOT NULL
  );

-- ============================================
-- 3. Create admin_audit_logs Table
-- ============================================
CREATE TABLE admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  old_value JSONB,
  new_value JSONB,
  reason TEXT,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_admin_id ON admin_audit_logs(admin_id);
CREATE INDEX idx_audit_logs_action ON admin_audit_logs(action);
CREATE INDEX idx_audit_logs_target_user ON admin_audit_logs(target_user_id);
CREATE INDEX idx_audit_logs_created_at ON admin_audit_logs(created_at);

-- RLS Policies for admin_audit_logs
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit logs
CREATE POLICY "admin_can_view_audit_logs" ON admin_audit_logs
  FOR SELECT USING (
    (SELECT role FROM admin_roles WHERE user_id = auth.uid() AND role IN ('super_admin', 'admin')) IS NOT NULL
  );

-- System can insert audit logs (via backend with service key)
CREATE POLICY "system_can_insert_audit_logs" ON admin_audit_logs
  FOR INSERT WITH CHECK (true);

-- ============================================
-- 4. Modify wallets Table
-- ============================================
ALTER TABLE wallets
ADD COLUMN manually_adjusted_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
ADD COLUMN adjustment_reason TEXT;

CREATE INDEX idx_wallets_manually_adjusted_by ON wallets(manually_adjusted_by);

-- ============================================
-- 5. Modify wallet_transactions Table
-- ============================================
ALTER TABLE wallet_transactions
ADD COLUMN edited_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
ADD COLUMN edited_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN edited_reason TEXT;

CREATE INDEX idx_transactions_edited_by ON wallet_transactions(edited_by);

-- ============================================
-- 6. Insert Default Services
-- ============================================
INSERT INTO service_status (service_name, status, reason) VALUES
  ('monnify', 'active', 'Virtual account creation and payment processing'),
  ('supabase', 'active', 'Database and authentication'),
  ('sms', 'active', 'SMS sending service'),
  ('voip', 'active', 'VoIP calling service')
ON CONFLICT (service_name) DO NOTHING;
