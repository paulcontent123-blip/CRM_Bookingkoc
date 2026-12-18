// Dữ liệu mẫu để chạy thử, mọi bản ghi đều bắt đầu bằng "[MẪU]".
//   node --env-file=.env scripts/sample-data.mjs           tạo (xóa mẫu cũ trước)
//   node --env-file=.env scripts/sample-data.mjs --remove  xóa hết dữ liệu mẫu
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const make = (schema) => createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false }, db: { schema } });
const TAG = '[MẪU]';
const day = (n) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const must = async (p) => { const { data, error } = await p; if (error) throw new Error(error.message); return data; };

async function remove(db) {
  const docs = await must(db.from('documents').select('id,storage_path').like('name', `${TAG}%`));
  const paths = docs.map((d) => d.storage_path).filter(Boolean);
  if (paths.length) await db.storage.from('documents').remove(paths);
  await must(db.from('documents').delete().like('name', `${TAG}%`));
  await must(db.from('showcases').delete().like('title', `${TAG}%`));
  await must(db.from('jobs').delete().like('title', `${TAG}%`));
  await must(db.from('campaigns').delete().like('name', `${TAG}%`));
  await must(db.from('koc').delete().like('name', `${TAG}%`));
}

/** PDF một trang, chỉ có dòng chữ "SAMPLE". */
function pdf() {
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>'];
  const text = 'BT /F1 24 Tf 40 100 Td (SAMPLE - TEST ONLY) Tj ET';
  objs.push(`<</Length ${text.length}>>stream\n${text}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>');
  let out = '%PDF-1.4\n';
  const at = objs.map((o, i) => { const pos = out.length; out += `${i + 1} 0 obj${o}endobj\n`; return pos; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out);
}

async function seed(db, owner, m) {
  const link = (s) => `https://example.com/mau-${m.key}-${s}`;
  const kocRow = (n, name, extra) => ({
    name: `${TAG} ${name}`, koc_type: 'influencer', status: 'active', platform_type: 'tiktok', platform_link: link(n),
    channels: [{ platform: 'tiktok', link: link(n), followers: extra.followers, cast_tt: extra.cast_tt ?? null, cast_hd: extra.cast_hd ?? null }],
    region: m.regions[n % 3], category: m.categories[n % 3], ...extra,
  });
  const kocs = await must(db.from('koc').insert([
    kocRow(1, m.names[0], { followers: 1200000, cast_tt: m.money(5), cast_hd: m.money(6) }),
    kocRow(2, m.names[1], { followers: 350000, cast_tt: m.money(2), cast_hd: m.money(2.5) }),
    kocRow(3, m.names[2], { followers: 80000, fee_type: 'free' }),
    kocRow(4, m.names[3], { followers: 45000, fee_type: 'affiliate' }),
    kocRow(5, m.names[4], { followers: 220000, fee_type: 'range', cast_tt: m.money(1), fee_max: m.money(3) }),
    kocRow(6, m.names[5], { followers: 510000, fee_type: 'deal', fee_note: 'Theo số video' }),
    kocRow(7, m.names[6], { followers: 96000, owner_id: owner }),
    kocRow(8, m.names[7], { followers: 61000, quote_status: 'contacted', quote_note: 'Đã nhắn tin, chờ trả lời', owner_id: owner }),
    kocRow(9, m.names[8], { followers: 15000, quote_status: 'declined' }),
  ].map((r) => ({ fee_type: null, fee_max: null, fee_note: null, cast_tt: null, cast_hd: null, quote_status: null, quote_note: null, owner_id: null, ...r }))).select('id,name'));
  const k = (i) => kocs.find((x) => x.name === `${TAG} ${m.names[i]}`).id;

  const camps = await must(db.from('campaigns').insert([
    { name: `${TAG} Ra mắt son mùa hè`, brand_name: `${TAG} Brand Alpha`, status: 'completed', total_budget: m.money(20), start_date: day(-60), end_date: day(-20), owner_id: owner },
    { name: `${TAG} Khai trương cửa hàng`, brand_name: `${TAG} Brand Beta`, status: 'active', total_budget: m.money(5), start_date: day(-10), end_date: day(20), owner_id: owner },
  ]).select('id,name'));
  const done = camps.find((c) => c.name.includes('son')).id;
  const live = camps.find((c) => c.id !== done).id;

  const row = (campaign_id, i, extra) => ({ campaign_id, koc_id: k(i), cast_amount: null, status: 'pending', video_url: null, air_date: null, views: null, likes: null, comments: null, advance: null, paid: null, pay_due: null, rating: null, on_time: null, review: null, ...extra });
  await must(db.from('campaign_koc').insert([
    row(done, 0, { status: 'paid', cast_amount: m.money(5), video_url: link('video-1'), air_date: day(-35), views: 850000, likes: 42000, comments: 1300, advance: m.money(2), paid: m.money(3), rating: 5, on_time: true, review: 'Làm việc đúng hẹn' }),
    row(done, 1, { status: 'posted', cast_amount: m.money(2), video_url: link('video-2'), air_date: day(-30), views: 190000, likes: 8100, comments: 260, advance: m.money(1), pay_due: day(-5), rating: 3, on_time: false, review: 'Trễ 2 ngày' }),
    row(done, 2, { status: 'accepted', video_url: link('video-3'), air_date: day(-28), views: 64000, likes: 3000, comments: 90, rating: 4, on_time: true }),
    row(live, 0, { status: 'agreed', cast_amount: m.money(5), advance: m.money(2), pay_due: day(15) }),
    row(live, 4, { status: 'contacted', cast_amount: m.money(2) }),
  ]));

  await must(db.from('campaign_finance').insert([
    { campaign_id: done, revenue: m.money(15), expenses: [{ label: 'Sản phẩm mẫu', amount: m.money(1) }, { label: 'Vận chuyển', amount: m.money(0.3) }] },
    { campaign_id: live, revenue: m.money(8), expenses: [{ label: 'Quảng cáo', amount: m.money(1) }] },
  ]));

  const jobs = await must(db.from('jobs').insert([
    { title: `${TAG} Review son mới, 1 video`, campaign_id: live, description: 'Video 30–60 giây, gắn link sản phẩm.', fee: m.money(1), slots: 3, deadline: day(10), status: 'open', owner_id: owner },
    { title: `${TAG} Check-in cửa hàng`, campaign_id: null, description: 'Đến quay tại cửa hàng cuối tuần.', fee: m.money(0.5), slots: 5, deadline: day(5), status: 'open', owner_id: null },
  ]).select('id,title'));
  await must(db.from('job_koc').insert([
    { job_id: jobs[0].id, koc_id: k(1), status: 'invited' },
    { job_id: jobs[0].id, koc_id: k(3), status: 'accepted' },
    { job_id: jobs[0].id, koc_id: k(5), status: 'declined' },
  ]));

  const file = pdf();
  for (const [kind, name, extra] of [['contract', 'Hợp đồng KOC', { koc_id: k(0), campaign_id: done }], ['bbnt', 'Biên bản nghiệm thu', { campaign_id: done }], ['template', 'Mẫu hợp đồng', {}]]) {
    const path = `${kind}/${randomUUID()}.pdf`;
    await must(db.storage.from('documents').upload(path, file, { contentType: 'application/pdf' }));
    await must(db.from('documents').insert({ kind, name: `${TAG} ${name}`, storage_path: path, file_name: `mau-${kind}.pdf`, mime: 'application/pdf', size: file.length, ...extra }));
  }

  await must(db.from('showcases').insert({
    campaign_id: done, slug: `mau-${m.key}-son-mua-he`, title: `${TAG} Ra mắt son mùa hè`, brand: `${TAG} Brand Alpha`,
    summary: 'Bài mẫu để chạy thử, số liệu không có thật.\nBa KOC đăng video giới thiệu dòng son mới.', published: true, published_at: new Date().toISOString(),
    items: [[0, 1, 850000, 42000, 1300], [1, 2, 190000, 8100, 260], [2, 3, 64000, 3000, 90]].map(([i, n, views, likes, comments]) => ({ name: `${TAG} ${m.names[i]}`, profile_url: link(i + 1), video_url: link(`video-${n}`), views, likes, comments })),
  }));
}

const MARKETS = [
  { key: 'vn', schema: 'public', money: (x) => x * 1e6, regions: ['Hà Nội', 'TP.HCM', 'Đà Nẵng'], categories: ['Mỹ phẩm', 'Ẩm thực', 'Thời trang'], names: ['An Nhiên', 'Bảo Châu', 'Cát Tường', 'Duy Khang', 'Gia Hân', 'Hải Đăng', 'Khánh Vy', 'Minh Thư', 'Ngọc Lam'] },
  { key: 'global', schema: 'global', money: (x) => x * 100, regions: ['USA', 'Korea', 'Thailand'], categories: ['Beauty', 'Food', 'Fashion'], names: ['Emma Test', 'Liam Test', 'Mia Test', 'Noah Test', 'Olivia Test', 'Ethan Test', 'Sofia Test', 'Lucas Test', 'Chloe Test'] },
];

const admin = (await must(make('public').from('users').select('id').eq('role', 'admin').eq('active', true).order('created_at').limit(1)))[0];
for (const m of MARKETS) {
  const db = make(m.schema);
  await remove(db);
  if (!process.argv.includes('--remove')) await seed(db, admin?.id ?? null, m);
  const count = async (t, col) => (await db.from(t).select('id', { count: 'exact', head: true }).like(col, `${TAG}%`)).count;
  console.log(m.key, JSON.stringify({ koc: await count('koc', 'name'), campaigns: await count('campaigns', 'name'), jobs: await count('jobs', 'title'), documents: await count('documents', 'name'), showcases: await count('showcases', 'title') }));
}
