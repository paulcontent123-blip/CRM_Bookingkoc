import 'server-only';
import { HttpError } from '../api';
import { getSupabase } from '../supabase';
import { normLink } from './koc-duplicates';

/** Website của công ty; bài viết thuộc dữ liệu Việt Nam. */
const SITE = 'https://bookingkoc.com.vn';
const db = () => getSupabase('vn');
const table = () => db().from('articles');
const COLS = 'id,title,link,excerpt,cover_url,published_at,koc_keys';

type DbError = { message: string; code?: string } | null;
const check = (error: DbError) => {
  if (error && (error.code === '42P01' || error.code === 'PGRST205')) throw new HttpError(503, 'Database chưa có bảng bài viết. Chạy "npm run db:migrate" rồi thử lại.');
  if (error) throw new Error(error.message);
};

export interface WpPost {
  id: number;
  date_gmt: string;
  link: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content: { rendered: string };
  _embedded?: { 'wp:featuredmedia'?: { source_url?: string }[] };
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', hellip: '…' };
const plain = (html: string) => html.replace(/<[^>]+>/g, ' ')
  .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, e: string) => {
    if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? all;
    const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : all;
  })
  .replace(/\s+/g, ' ').trim();

export function toArticle(p: WpPost) {
  const html = p.content.rendered;
  const links = html.match(/tiktok\.com\/@[A-Za-z0-9_.]+/gi) || [];
  const cover = p._embedded?.['wp:featuredmedia']?.[0]?.source_url;
  return {
    wp_id: p.id,
    title: plain(p.title.rendered).slice(0, 300),
    link: p.link,
    excerpt: plain(p.excerpt.rendered).slice(0, 500),
    content_html: html.slice(0, 200_000),
    cover_url: cover?.startsWith('https://') ? cover : null,
    published_at: `${p.date_gmt}Z`,
    // Bỏ dấu chấm cuối câu dính vào tên tài khoản.
    koc_keys: [...new Set(links.map((l) => normLink(l.replace(/\.+$/, ''))).filter(Boolean))],
  };
}

async function fetchPosts() {
  const posts: WpPost[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await fetch(`${SITE}/wp-json/wp/v2/posts?per_page=50&page=${page}&_embed=wp:featuredmedia`, { cache: 'no-store', signal: AbortSignal.timeout(20000) })
      .catch(() => { throw new HttpError(502, 'Không kết nối được bookingkoc.com.vn, hãy thử lại.'); });
    if (!res.ok) throw new HttpError(502, `bookingkoc.com.vn báo lỗi ${res.status}.`);
    posts.push(...((await res.json()) as WpPost[]));
    if (page >= Number(res.headers.get('x-wp-totalpages') || 1)) break;
  }
  return posts;
}

/** Thêm bài mới và cập nhật bài đã sửa; bài đã gỡ trên web vẫn giữ lại trong CRM. */
export async function syncArticles() {
  const rows = (await fetchPosts()).map(toArticle);
  const before = await table().select('wp_id');
  check(before.error);
  const had = new Set((before.data || []).map((r) => Number(r.wp_id)));
  if (rows.length) check((await table().upsert(rows.map((r) => ({ ...r, synced_at: new Date().toISOString() })), { onConflict: 'wp_id' })).error);
  return { total: rows.length, added: rows.filter((r) => !had.has(r.wp_id)).length };
}

/** kocId: chỉ các bài có nhắc link kênh của KOC đó. */
export async function listArticles(kocId?: string) {
  let q = table().select(COLS).order('published_at', { ascending: false }).limit(500);
  if (kocId) {
    const koc = await getSupabase().from('koc').select('platform_link,channels').eq('id', kocId).maybeSingle();
    check(koc.error);
    const keys = [koc.data?.platform_link, ...(koc.data?.channels || []).map((c: { link?: string }) => c.link)].map(normLink).filter(Boolean);
    if (!keys.length) return [];
    q = q.overlaps('koc_keys', keys);
  }
  const { data, error } = await q;
  check(error);
  return data!;
}

export async function getArticle(id: string) {
  const { data, error } = await table().select(`${COLS},content_html`).eq('id', id).maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Không tìm thấy bài viết.');
  return data;
}
