import { ok, route } from '@/lib/server/api';
import { getSupabase } from '@/lib/server/supabase';

export const GET = route(async () => {
  const { data, error } = await getSupabase().from('activity_log').select('id,user_name,action,target,created_at').order('id', { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return ok(data);
}, 'admin');
