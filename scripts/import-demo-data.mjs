// Nạp data/koc.json và data/campaigns.json vào Supabase.  npm run import:data
// Chỉ chạy khi bảng koc và campaigns đang trống.
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const load = (f) => JSON.parse(readFileSync(f, 'utf8'));
const must = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

for (const t of ['koc', 'campaigns']) {
  const { count, error } = await db.from(t).select('id', { count: 'exact', head: true });
  if (error) throw new Error(error.message);
  if (count) throw new Error(`Bảng ${t} đã có ${count} dòng, dừng để không tạo trùng.`);
}

function number(v) {
  if (typeof v === 'number') return Math.round(v);
  const m = typeof v === 'string' && v.trim().match(/^([\d.,]+)\s*([KkMm])?/);
  if (!m) return null;
  const unit = m[2]?.toUpperCase();
  const n = unit ? parseFloat(m[1].replace(',', '.')) : parseInt(m[1].replace(/[.,]/g, ''), 10);
  return Number.isNaN(n) ? null : Math.round(n * (unit === 'M' ? 1e6 : unit === 'K' ? 1e3 : 1));
}
const text = (v) => (v == null || v === '' ? null : String(v));
const list = (v) => [v].flat().filter(Boolean).map(String);

const campaigns = load('data/campaigns.json');
const inserted = must(await db.from('campaigns').insert(campaigns.map((c) => ({
  name: c.name,
  brand_name: text(c.brand_name || c.brand),
  status: c.camp_status || c.status || 'active',
  total_budget: number(c.total_budget),
  koc_count: number(c.koc_count) || 0,
  start_date: text(c.start_date),
  end_date: text(c.end_date),
  notes: text(c.notes),
}))).select('id,name'));
const campByName = new Map(inserted.map((c) => [c.name.toUpperCase(), c.id]));
console.log('campaigns:', inserted.length);

const source = load('data/koc.json');
const rows = source.map((k) => {
  const channels = (k.channels || []).map((c) => ({
    platform: c.platform, link: c.link ?? null, handle: c.handle ?? null,
    followers: number(c.followers), cast_tt: number(c.cast_tt), cast_hd: number(c.cast_hd),
  }));
  const first = channels[0] || {};
  return {
    name: k.name || '(chưa có tên)',
    koc_type: k.koc_type || 'influencer',
    status: k.status || '',
    channels,
    platform_link: text(k.platform_link) || first.link || null,
    platform_type: k.platform_type || first.platform || null,
    followers: number(k.followers) || first.followers || null,
    cast_tt: number(k.cast_tt) || first.cast_tt || null,
    cast_hd: number(k.cast_hd) || first.cast_hd || null,
    category: text(k.category),
    region: text(k.region),
    tinh_thanh: text(k.tinh_thanh),
    flight_schedule: text(k.flight_schedule),
    campaign_name: text(k.campaign_name),
    tags: list(k.tags),
    past_brands: list(k.past_brands),
    source_sheets: list(k.source_sheets),
    campaign_names: list(k.campaigns),
    total_campaigns: number(k.total_campaigns) || 0,
    phone: text(k.phone),
    email: text(k.email),
    bank_info: text(k.bank_info),
    notes: text(k.notes),
  };
});

const links = [];
for (let i = 0; i < rows.length; i += 500) {
  const batch = rows.slice(i, i + 500);
  const saved = must(await db.from('koc').insert(batch).select('id,campaign_names,campaign_name'));
  for (const k of saved) {
    const names = new Set([...k.campaign_names, k.campaign_name].filter(Boolean).map((n) => n.toUpperCase()));
    for (const n of names) if (campByName.has(n)) links.push({ campaign_id: campByName.get(n), koc_id: k.id });
  }
  console.log(`koc: ${i + batch.length}/${rows.length}`);
}
for (let i = 0; i < links.length; i += 500) must(await db.from('campaign_koc').insert(links.slice(i, i + 500)));
console.log('campaign_koc:', links.length);
