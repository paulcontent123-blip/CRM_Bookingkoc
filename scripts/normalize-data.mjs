// Chuẩn hoá khu vực, nhãn ngành, trạng thái KOC và liệt kê link trùng. Chỉ cập nhật.
//   npm run normalize              chạy thử, không ghi
//   npm run normalize -- --apply   sao lưu rồi ghi
import { mkdirSync, writeFileSync } from 'node:fs';
import pg from 'pg';

const apply = process.argv.includes('--apply');
const client = new pg.Client({ connectionString: process.env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } });
await client.connect();
const q = (sql, params) => client.query(sql, params);

const REGIONS = { HCM: ['TP.HCM', 'Tp Hcm', '3 TPHCM'], HN: ['Hà Nội'], 'Huế': ['HUE'], 'ĐN': ['DANANG', 'Đà Nẵng'], 'Thái Nguyên': ['THAI NGUYEN'], 'Quảng Ngãi': ['QUANGNGAI'], 'Long An': ['LONG AN'], '': ['TỔNG HỢP'] };
const CATEGORIES = { 'Mỹ phẩm/Skincare': ['mỹ phẩm'], 'Ăn uống': ['ăn uống'], 'Du lịch': ['du lịch'] };

const norm = (l) => {
  if (!l || /placeholder/i.test(l)) return '';
  const u = l.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^(www|vt|m)\./, '').split(/[?#]/)[0].replace(/\/+$/, '');
  const m = u.match(/^(tiktok\.com\/@[^/]+)/);
  const out = m ? m[1] : u;
  return out.includes('/') ? out : '';
};

const csv = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = "'" + s; // chặn Excel hiểu thành công thức
  return `"${s.replace(/"/g, '""')}"`;
};

try {
  await q('begin');
  if (apply) {
    const dir = `data/backup-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    mkdirSync(dir, { recursive: true });
    for (const t of ['koc', 'campaigns', 'campaign_koc']) {
      writeFileSync(`${dir}/${t}.json`, JSON.stringify((await q(`select * from ${t}`)).rows));
    }
    console.log('Đã sao lưu vào', dir);
  }

  const report = {};
  for (const [to, from] of Object.entries(REGIONS)) {
    report[`khu vực → ${to || '(trống)'}`] = (await q("update koc set region = nullif($1, '') where btrim(region) = any($2)", [to, from])).rowCount;
  }
  for (const [to, from] of Object.entries(CATEGORIES)) {
    report[`nhãn → ${to}`] = (await q('update koc set category = $1 where btrim(category) = any($2)', [to, from])).rowCount;
  }
  report['tag beauty → Mỹ phẩm/Skincare'] = (await q("update koc set category = 'Mỹ phẩm/Skincare' where coalesce(category, '') = '' and 'beauty' = any(tags)")).rowCount;
  report['trạng thái → active'] = (await q("update koc set status = 'active' where status = '' and total_campaigns > 0")).rowCount;
  report['trạng thái → data_only'] = (await q("update koc set status = 'data_only' where status = ''")).rowCount;

  const rows = (await q('select id, name, koc_type, total_campaigns, platform_link, channels from koc order by name, id')).rows;
  const groups = new Map();
  for (const k of rows) {
    for (const link of new Set([k.platform_link, ...k.channels.map((c) => c.link)].map(norm).filter(Boolean))) {
      groups.set(link, [...(groups.get(link) || []), k]);
    }
  }
  const duplicates = [...groups].filter(([, list]) => list.length > 1);
  report['link bị trùng'] = duplicates.length;
  report['tổng KOC (không đổi)'] = rows.length;
  console.log(report);

  if (apply) {
    const head = ['Link', 'Đánh giá', 'Tên', 'Loại', 'Số campaign', 'ID'];
    const lines = duplicates.flatMap(([link, list]) => {
      const sameName = new Set(list.map((k) => k.name.trim().toLowerCase())).size === 1;
      const sameType = new Set(list.map((k) => k.koc_type)).size === 1;
      const note = sameName && sameType ? 'cùng tên, cùng loại' : [!sameName && 'khác tên', !sameType && 'khác loại'].filter(Boolean).join(', ');
      return list.map((k) => [link, note, k.name, k.koc_type, k.total_campaigns, k.id].map(csv).join(','));
    });
    writeFileSync('data/koc-trung-link.csv', '﻿' + [head.map(csv).join(','), ...lines].join('\r\n'));
    await q('commit');
    console.log('ĐÃ GHI. Danh sách trùng: data/koc-trung-link.csv');
  } else {
    await q('rollback');
    console.log('CHẠY THỬ: không thay đổi gì.');
  }
} catch (e) {
  await q('rollback').catch(() => {});
  throw e;
} finally {
  await client.end();
}
