import 'server-only';
import type { Market } from '@/lib/market';
import type { Showcase, ShowcaseItem } from '@/lib/showcase';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';

const table = () => getSupabase().from('showcases');
const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };
const http = (u: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);

/** Chỉ lấy KOC đã có link video, và chỉ những trường được phép công khai. */
async function itemsOf(campaignId: string): Promise<ShowcaseItem[]> {
  const { data, error } = await getSupabase().from(TABLES.campaignKoc)
    .select('video_url,views,likes,comments,koc:koc_id(name,platform_link)')
    .eq('campaign_id', campaignId).not('video_url', 'is', null).order('views', { ascending: false, nullsFirst: false });
  check(error);
  const rows = data as unknown as { video_url: string; views: number | null; likes: number | null; comments: number | null; koc: { name: string; platform_link: string | null } }[];
  return rows.filter((r) => http(r.video_url)).map((r) => ({ name: r.koc.name, profile_url: http(r.koc.platform_link), video_url: r.video_url, views: r.views, likes: r.likes, comments: r.comments }));
}

export async function listShowcases(): Promise<Showcase[]> {
  const { data, error } = await table().select('*').order('created_at', { ascending: false }).limit(500);
  check(error);
  return data as Showcase[];
}

export async function kocShowcases(kocId: string) {
  const links = await getSupabase().from(TABLES.campaignKoc).select('campaign_id').eq('koc_id', kocId);
  check(links.error);
  if (!links.data!.length) return [];
  const { data, error } = await table().select('id,slug,title,brand,published_at').eq('published', true)
    .in('campaign_id', links.data!.map((l) => l.campaign_id)).order('published_at', { ascending: false });
  check(error);
  return data!;
}

/** Tạo bản nháp từ campaign; đã có bài thì trả về bài cũ. */
export async function createShowcase(campaignId: string) {
  const old = await table().select('id').eq('campaign_id', campaignId).maybeSingle();
  check(old.error);
  if (old.data) return { id: old.data.id as string, existed: true };
  const c = await getSupabase().from(TABLES.campaigns).select('name,brand_name').eq('id', campaignId).maybeSingle();
  check(c.error);
  if (!c.data) throw new HttpError(404, 'Không tìm thấy campaign.');
  const base = c.data.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  const { data, error } = await table().insert({
    campaign_id: campaignId, slug: `${base || 'campaign'}-${crypto.randomUUID().slice(0, 6)}`,
    title: c.data.name, brand: c.data.brand_name || null, items: await itemsOf(campaignId),
  }).select('id').single();
  check(error);
  return { id: data!.id as string, existed: false };
}

export async function updateShowcase(id: string, { refresh, ...patch }: Record<string, unknown> & { refresh?: boolean }) {
  const cur = await table().select('campaign_id,items,published_at').eq('id', id).maybeSingle();
  check(cur.error);
  if (!cur.data) throw new HttpError(404, 'Không tìm thấy bài.');
  if (refresh) {
    if (!cur.data.campaign_id) throw new HttpError(400, 'Campaign gốc đã bị xóa.');
    patch.items = await itemsOf(cur.data.campaign_id);
  }
  if (patch.published) {
    const items = (patch.items ?? cur.data.items) as unknown[];
    if (!items.length) throw new HttpError(400, 'Chưa có video nào. Nhập link video trong campaign rồi bấm "Lấy lại số liệu".');
    patch.published_at = cur.data.published_at || new Date().toISOString();
  }
  if (Object.keys(patch).length) check((await table().update(patch).eq('id', id)).error);
}

export async function deleteShowcase(id: string) {
  const { data, error } = await table().delete().eq('id', id).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy bài.');
}

/** Website công khai gộp bài của cả hai thị trường; Global chưa bật thì bỏ qua. */
async function published(market: Market, slug?: string): Promise<Showcase[]> {
  let q = getSupabase(market).from('showcases').select('*').eq('published', true);
  if (slug) q = q.eq('slug', slug.slice(0, 100));
  const { data, error } = await q.order('published_at', { ascending: false }).limit(200);
  if (error && market === 'vn') throw new Error(error.message);
  return (data || []) as Showcase[];
}

export async function publishedShowcases(): Promise<Showcase[]> {
  const all = (await Promise.all([published('vn'), published('global')])).flat();
  return all.sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''));
}

export async function publishedShowcase(slug: string): Promise<Showcase | null> {
  return (await published('vn', slug))[0] || (await published('global', slug))[0] || null;
}
