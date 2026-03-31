-- Temporarily disable RLS on admin_roles to fix infinite recursion
ALTER TABLE admin_roles DISABLE ROW LEVEL SECURITY;

-- Keep service_status and admin_audit_logs with RLS enabled for security
