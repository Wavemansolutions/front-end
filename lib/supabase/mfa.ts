import type { SupabaseClient } from '@supabase/supabase-js'
export async function getMfaStatus(client: SupabaseClient) {
 const {data,error}=await client.rpc('mtopup_mfa_status')
 if(error || typeof data?.allowed !== 'boolean') throw new Error('Unable to verify authentication status. Please retry.')
 return data as {allowed:boolean;custom_required:boolean;native_required:boolean}
}
