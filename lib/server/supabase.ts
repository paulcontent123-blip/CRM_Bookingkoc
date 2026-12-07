import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { config } from './config';

let client: SupabaseClient | null = null;

export function getSupabase() {
  if (!config.supabaseUrl || !config.supabaseServiceKey) throw new Error('Chưa cấu hình SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY.');
  client ??= createClient(config.supabaseUrl, config.supabaseServiceKey, { auth: { persistSession: false } });
  return client;
}

export const TABLES = { users: 'users', koc: 'koc', brands: 'brands', campaigns: 'campaigns', campaignKoc: 'campaign_koc', documents: 'documents' } as const;
