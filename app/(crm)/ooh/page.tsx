'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import PressFormModal from '@/components/press/PressFormModal';
import { fmtMoney } from '@/lib/format';
import { OOH_FIELDS, type OohAd } from '@/lib/ooh';
import { useApi } from '@/lib/use-api';

export default function OohPage() {
  const { openModal } = useCrm();
  const [version, setVersion] = useState(0);
  const [search, setSearch] = useState('');
  const [format, setFormat] = useState('');
  const { data, error } = useApi<OohAd[]>('/ooh', version);
  const q = search.trim().toLowerCase();
  const formats = [...new Set((data || []).map((a) => String(a.format || '')).filter(Boolean))].sort();
  const rows = (data || []).filter((a) => (!format || a.format === format) && (!q || [a.name, a.address, a.city, a.vendor].some((v) => String(v ?? '').toLowerCase().includes(q))));

  return (
    <>
      <div className="page-header">
        <h1>Quảng cáo OOH</h1>
        <p>Poster, banner, billboard: thông tin, giá và mẫu thiết kế</p>
      </div>
      <div className="filter-bar">
        <input type="text" placeholder="🔍 Tìm tên, địa chỉ, đơn vị..." style={{ width: 240 }} value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={format} onChange={(e) => setFormat(e.target.value)}>
          <option value="">Tất cả loại</option>
          {formats.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
        <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={() => openModal(<PressFormModal key="new-ooh" title="➕ Thêm trang quảng cáo" fields={OOH_FIELDS} method="POST" path="/ooh" onSaved={() => setVersion((v) => v + 1)} />)}>+ Thêm trang quảng cáo</button>
      </div>
      <div style={{ padding: '0 24px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 12 }}>
        {error && <p style={{ color: 'var(--red)' }}>{error}</p>}
        {!data && !error && <p>⏳ Đang tải...</p>}
        {data && !rows.length && <p style={{ color: 'var(--fg3)' }}>{data.length ? 'Không có mục nào khớp.' : 'Chưa có trang quảng cáo nào.'}</p>}
        {rows.map((a) => (
          <Link key={a.id} href={`/ooh/${a.id}`} style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', textDecoration: 'none', color: 'inherit' }}>
            {a.images[0]
              ? <img src={`/api/ooh/images/${a.images[0].id}`} alt="" style={{ width: '100%', height: 150, objectFit: 'cover', display: 'block' }} />
              : <div style={{ height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', color: 'var(--fg3)', fontSize: 13 }}>Chưa có ảnh</div>}
            <div style={{ padding: 12, fontSize: 12, color: 'var(--fg2)' }}>
              <strong style={{ fontSize: 14, color: 'var(--fg)' }}>{a.name}</strong>
              <div>{[a.format, a.size].filter(Boolean).join(' · ')}</div>
              <div>{[a.address, a.city].filter(Boolean).join(', ')}</div>
              <div>Cast TT: {fmtMoney(a.cast_tt as number) || '—'} · Cast HĐ: {fmtMoney(a.cast_hd as number) || '—'}</div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
