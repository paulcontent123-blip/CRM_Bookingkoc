import { route } from '@/lib/server/api';
import { exportKoc } from '@/lib/server/repos/koc';

const cell = (v: unknown) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // chặn Excel hiểu thành công thức
  return `"${s.replace(/"/g, '""')}"`;
};

export const GET = route(async ({ req }) => {
  const p = new URL(req.url).searchParams;
  const rows = await exportKoc({ search: p.get('search') || '', platform: p.get('platform') || '', status: p.get('status') || '', type: p.get('type') || '', category: p.get('category') || '' });
  const head = ['Tên', 'Link', 'Loại', 'Trạng thái', 'Followers', 'Cast TT', 'Cast HĐ', 'Khu vực', 'Nhãn', 'SĐT', 'Email', 'Số campaign'];
  const lines = rows.map((k) => [k.name, k.platform_link, k.koc_type, k.status, k.followers, k.cast_tt, k.cast_hd, k.region, k.category, k.phone, k.email, k.total_campaigns].map(cell).join(','));
  return new Response('﻿' + [head.map(cell).join(','), ...lines].join('\r\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="koc-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' },
  });
}, 'admin');
