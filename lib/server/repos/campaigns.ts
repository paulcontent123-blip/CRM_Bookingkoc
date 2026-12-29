import 'server-only';
import type { Campaign, CampaignMember } from '@/lib/types';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';

const table = () => getSupabase().from(TABLES.campaigns);
const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

export async function listCampaigns(): Promise<Campaign[]> {
  const { data, error } = await table().select('*').order('created_at', { ascending: false }).order('name');
  check(error);
  return data as Campaign[];
}

export async function getCampaign(id: string): Promise<Campaign> {
  const { data, error } = await table().select('*').eq('id', id).maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Không tìm thấy campaign.');
  return data as Campaign;
}

export async function createCampaign(values: Record<string, unknown>): Promise<Campaign> {
  const { data, error } = await table().insert({ status: 'active', ...values }).select('*').single();
  check(error);
  return data as Campaign;
}

export async function updateCampaign(id: string, patch: Record<string, unknown>): Promise<Campaign> {
  const { data, error } = await table().update(patch).eq('id', id).select('*').maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Không tìm thấy campaign.');
  return data as Campaign;
}

export async function listCampaignKoc(campaignId: string): Promise<CampaignMember[]> {
  const { data, error } = await getSupabase()
    .from(TABLES.campaignKoc)
    .select('cast_amount, videos, rounds, status, video_url, air_date, views, likes, comments, advance, paid, pay_due, rating, on_time, review, koc:koc_id (id, name, platform_link, koc_type, status)')
    .eq('campaign_id', campaignId)
    .order('created_at', { ascending: false });
  check(error);
  return (data || []) as unknown as CampaignMember[];
}

export async function assignKoc(campaignId: string, kocId: string, castAmount: number | null) {
  const { error } = await getSupabase().from(TABLES.campaignKoc).insert({ campaign_id: campaignId, koc_id: kocId, cast_amount: castAmount });
  if (error?.code === '23505') throw new HttpError(409, 'KOC này đã có trong campaign.');
  if (error?.code === '23503') throw new HttpError(404, 'Không tìm thấy KOC hoặc campaign.');
  check(error);
}

export async function removeKoc(campaignId: string, kocId: string) {
  const { data, error } = await getSupabase().from(TABLES.campaignKoc).delete().eq('campaign_id', campaignId).eq('koc_id', kocId).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'KOC không có trong campaign.');
}

export async function deleteCampaign(id: string) {
  const { data, error } = await table().delete().eq('id', id).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy campaign.');
}

export async function setStage(campaignId: string, kocId: string, status: string) {
  const { data, error } = await getSupabase().from(TABLES.campaignKoc).update({ status }).eq('campaign_id', campaignId).eq('koc_id', kocId).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'KOC không có trong campaign.');
}
