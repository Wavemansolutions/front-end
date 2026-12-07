import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getMfaStatus } from '@/lib/supabase/mfa'
import DashboardShell from './dashboard-shell'
export const dynamic='force-dynamic'
export default async function DashboardLayout({children}:{children:React.ReactNode}){
 const client=await createClient()
 let allowed=false
 try {const {data:{user},error}=await client.auth.getUser();allowed=!!user&&!error&&(await getMfaStatus(client)).allowed}catch{}
 if(!allowed)redirect('/login')
 return <DashboardShell>{children}</DashboardShell>
}
