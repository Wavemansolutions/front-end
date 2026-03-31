-- ============================================
-- Fix Admin RLS Infinite Recursion Issue
-- ============================================

-- Drop existing policies that cause recursion
DROP POLICY IF EXISTS "admin_can_view_admin_roles" ON admin_roles;
DROP POLICY IF EXISTS "only_super_admin_can_manage_roles" ON admin_roles;
DROP POLICY IF EXISTS "super_admin_can_manage_roles" ON admin_roles;
DROP POLICY IF EXISTS "super_admin_can_insert_roles" ON admin_roles;
DROP POLICY IF EXISTS "super_admin_can_delete_roles" ON admin_roles;
DROP POLICY IF EXISTS "admin_can_modify_service_status" ON service_status;
DROP POLICY IF EXISTS "admin_can_view_audit_logs" ON admin_audit_logs;

-- Recreate admin_roles policies without recursion
CREATE POLICY "admin_can_view_own_admin_role" ON admin_roles
  FOR SELECT USING (
    auth.uid() = user_id
  );

CREATE POLICY "super_admin_can_manage_all_roles" ON admin_roles
  FOR ALL USING (
    (SELECT role FROM admin_roles WHERE user_id = auth.uid() LIMIT 1) = 'super_admin'
  )
  WITH CHECK (
    (SELECT role FROM admin_roles WHERE user_id = auth.uid() LIMIT 1) = 'super_admin'
  );

-- Recreate service_status policies
CREATE POLICY "anyone_can_view_service_status" ON service_status
  FOR SELECT USING (true);

CREATE POLICY "admin_can_modify_service_status" ON service_status
  FOR ALL USING (
    (SELECT role FROM admin_roles WHERE user_id = auth.uid() AND role IN ('super_admin', 'admin') LIMIT 1) IS NOT NULL
  )
  WITH CHECK (
    (SELECT role FROM admin_roles WHERE user_id = auth.uid() AND role IN ('super_admin', 'admin') LIMIT 1) IS NOT NULL
  );

-- Recreate audit_logs policies
CREATE POLICY "admin_can_view_audit_logs" ON admin_audit_logs
  FOR SELECT USING (
    (SELECT role FROM admin_roles WHERE user_id = auth.uid() AND role IN ('super_admin', 'admin') LIMIT 1) IS NOT NULL
  );

CREATE POLICY "system_can_insert_audit_logs" ON admin_audit_logs
  FOR INSERT WITH CHECK (true);
