import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { currentMarket, type Market } from '@/lib/market';
import { config } from './config';

const make = (schema: string) => createClient(config.supabaseUrl, config.supabaseServiceKey, { auth: { persistSession: false }, db: { schema } });
const clients = new Map<Market, ReturnType<typeof make>>();

/** Dữ liệu Việt Nam ở schema public, dữ liệu global ở schema global. Tài khoản đăng nhập luôn ở public. */
export function getSupabase(market: Market = currentMarket()) {
  if (!config.supabaseUrl || !config.supabaseServiceKey) throw new Error('Chưa cấu hình SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY.');
  let client = clients.get(market);
  if (!client) clients.set(market, (client = make(market === 'global' ? 'global' : 'public')));
  return client;
}

export const TABLES = { users: 'users', koc: 'koc', brands: 'brands', campaigns: 'campaigns', campaignKoc: 'campaign_koc', documents: 'documents' } as const;
