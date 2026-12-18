'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { downloadCsv } from '@/lib/csv';
import { fmtFollowers, fmtMoney, fmtNum, zeroMoney } from '@/lib/format';
import { useApi } from '@/lib/use-api';

interface Row { id: string; name: string; brand: string; date: string; koc: number; videos: number; views: number; cast: number; other: number; paid: number; debt: number; revenue: number; profit: number | null }
interface Report { rows: Row[]; brands: string[]; topKoc: { id: string; name: string; campaigns: number; videos: number; views: number; cast: number; cpm: number }[] }

const money = (n: number) => `${n < 0 ? '−' : ''}${fmtMoney(Math.abs(n)) || zeroMoney()}`;
const heading = { fontWeight: 700, margin: '20px 0 8px' };

/** Gộp các campaign theo một khóa (tháng hoặc brand). */
function group(rows: Row[], key: (r: Row) => string) {
  const map = new Map<string, { key: string; campaigns: number; views: number; cost: number; revenue: number; profit: number }>();
  for (const r of rows) {
    const g = map.get(key(r)) || { key: key(r), campaigns: 0, views: 0, cost: 0, revenue: 0, profit: 0 };
    g.campaigns++;
    g.views += r.views;
    g.cost += r.cast + r.other;
    g.revenue += r.revenue;
    g.profit += r.profit || 0;
    map.set(g.key, g);
  }
  return [...map.values()];
}

function GroupTable({ label, rows }: { label: string; rows: ReturnType<typeof group> }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>{label}</th><th>Campaign</th><th>View</th><th>Chi phí</th><th>Doanh thu</th><th>Lãi / lỗ</th></tr></thead>
        <tbody>{rows.map((g) => <tr key={g.key}><td style={{ fontWeight: 600 }}>{g.key}</td><td className="mono">{g.campaigns}</td><td className="mono">{fmtFollowers(g.views) || '0'}</td><td className="mono">{money(g.cost)}</td><td className="mono">{money(g.revenue)}</td><td className="mono">{g.revenue ? money(g.profit) : '—'}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export default function ReportsPage() {
  const { kocVersion } = useCrm();
  const [f, setF] = useState({ from: '', to: '', brand: '' });
  const { data, error } = useApi<Report>(`/reports?${new URLSearchParams(f)}`, kocVersion);
  const rows = data?.rows || [];
  const sum = (fn: (r: Row) => number) => rows.reduce((s, r) => s + fn(r), 0);
  const withRevenue = rows.filter((r) => r.profit !== null);
  const stats: [string, string][] = [
    ['Campaign', fmtNum(rows.length)], ['Video đã air', fmtNum(sum((r) => r.videos))], ['View', fmtFollowers(sum((r) => r.views)) || '0'],
    ['Chi phí (cast + khác)', money(sum((r) => r.cast + r.other))], ['Còn nợ', money(sum((r) => r.debt))], ['Doanh thu', money(sum((r) => r.revenue))],
    [`Lãi / lỗ (${withRevenue.length} campaign có doanh thu)`, withRevenue.length ? money(withRevenue.reduce((s, r) => s + r.profit!, 0)) : '—'],
  ];
  const months = group(rows, (r) => r.date.slice(0, 7)).sort((a, b) => b.key.localeCompare(a.key));
  const brands = group(rows, (r) => r.brand || '(chưa có brand)').sort((a, b) => b.cost - a.cost || b.campaigns - a.campaigns).slice(0, 20);

  function exportExcel() {
    downloadCsv('Bao cao campaign', [
      ['Campaign', 'Brand', 'Ngày', 'KOC', 'Video', 'View', 'Cast', 'Chi phí khác', 'Đã trả', 'Còn nợ', 'Doanh thu', 'Lãi/lỗ'],
      ...rows.map((r) => [r.name, r.brand, r.date, r.koc, r.videos, r.views, r.cast, r.other, r.paid, r.debt, r.revenue, r.profit]),
    ]);
  }

  return (
    <>
      <div className="page-header"><h1>Báo cáo</h1><p>{error || (data ? 'Theo ngày bắt đầu campaign (chưa nhập thì lấy ngày tạo)' : '⏳ Đang tải...')}</p></div>
      <div className="filter-bar">
        <label style={{ fontSize: 12 }}>Từ</label>
        <input type="date" aria-label="Từ ngày" style={{ width: 150 }} value={f.from} onChange={(e) => setF((s) => ({ ...s, from: e.target.value }))} />
        <label style={{ fontSize: 12 }}>đến</label>
        <input type="date" aria-label="Đến ngày" style={{ width: 150 }} value={f.to} onChange={(e) => setF((s) => ({ ...s, to: e.target.value }))} />
        <select aria-label="Brand" style={{ maxWidth: 220 }} value={f.brand} onChange={(e) => setF((s) => ({ ...s, brand: e.target.value }))}>
          <option value="">Mọi brand</option>
          {data?.brands.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} disabled={!rows.length} onClick={exportExcel}>⬇️ Xuất Excel</button>
      </div>
      {data && (
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10 }}>
            {stats.map(([label, value]) => <div key={label} style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 14 }}><div style={{ fontSize: 11, color: 'var(--fg3)' }}>{label}</div><strong style={{ fontSize: 19 }}>{value}</strong></div>)}
          </div>
          <div style={heading}>📅 Theo tháng</div>
          <GroupTable label="Tháng" rows={months} />
          <div style={heading}>🏷️ Theo brand (20 brand chi nhiều nhất)</div>
          <GroupTable label="Brand" rows={brands} />
          <div style={heading}>🏆 KOC nổi bật (xếp theo view, rồi số lần book)</div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>KOC</th><th>Số campaign</th><th>Video</th><th>View</th><th>Cast</th><th>Chi phí / 1.000 view</th></tr></thead>
              <tbody>{data.topKoc.map((k) => <tr key={k.id}><td><Link href={`/koc/${k.id}`}>{k.name}</Link></td><td className="mono">{k.campaigns}</td><td className="mono">{k.videos}</td><td className="mono">{fmtFollowers(k.views) || '—'}</td><td className="mono">{money(k.cast)}</td><td className="mono">{k.cpm ? money(k.cpm) : '—'}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
