-- Drop all existing problematic RLS policies
DROP POLICY IF EXISTS "admin_can_view_admin_roles" ON admin_roles;
DROP POLICY IF EXISTS "super_admin_can_manage_roles" ON admin_roles;
DROP POLICY IF EXISTS "super_admin_can_insert_roles" ON admin_roles;
DROP POLICY IF EXISTS "super_admin_can_delete_roles" ON admin_roles;
DROP POLICY IF EXISTS "only_super_admin_can_manage_roles" ON admin_roles;

DROP POLICY IF EXISTS "admin_can_view_admin_roles" ON admin_roles;

DROP POLICY IF EXISTS "anyone_can_view_service_status" ON service_status;
DROP POLICY IF EXISTS "admin_can_modify_service_status" ON service_status;

DROP POLICY IF EXISTS "admin_can_view_audit_logs" ON admin_audit_logs;
DROP POLICY IF EXISTS "system_can_insert_audit_logs" ON admin_audit_logs;

-- Recreate with simple, non-recursive policies
-- Admin roles - allow users to see their own role
CREATE POLICY "users_view_own_admin_role" ON admin_roles
  FOR SELECT USING (auth.uid() = user_id);

-- Service status - anyone can view (it's just status information)
CREATE POLICY "anyone_view_service_status" ON service_status
  FOR SELECT USING (true);

-- Audit logs - anyone can view for now (can be restricted later)
CREATE POLICY "anyone_view_audit_logs" ON admin_audit_logs
  FOR SELECT USING (true);
