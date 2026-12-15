'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import ModelFormModal from '@/components/models/ModelFormModal';
import ModelImportModal from '@/components/models/ModelImportModal';
import Pagination from '@/components/Pagination';
import ProfileLink from '@/components/ProfileLink';
import { KOC_PER_PAGE } from '@/lib/constants';
import { fmtFollowers, fmtNum, initials, safeUrl } from '@/lib/format';
import { fmtRate, MODEL_STATUS, type Model } from '@/lib/models';
import { useApi } from '@/lib/use-api';

export default function ModelsPage() {
  const { openModal } = useCrm();
  const [version, setVersion] = useState(0);
  const [filter, setFilter] = useState({ search: '', status: '', currency: '' });
  const [page, setPage] = useState(1);
  const list = useApi<{ rows: Model[]; total: number }>(`/models?${new URLSearchParams({ ...filter, page: String(page) })}`, version);
  const reload = () => setVersion((v) => v + 1);
  const set = (patch: Partial<typeof filter>) => { setFilter((f) => ({ ...f, ...patch })); setPage(1); };

  return (
    <>
      <div className="page-header"><h1>Booking Model</h1><p>{fmtNum(list.data?.total)} model</p></div>
      <div className="filter-bar">
        <input type="text" placeholder="🔍 Tìm tên, lĩnh vực, khu vực..." style={{ width: 240 }} value={filter.search} onChange={(e) => set({ search: e.target.value })} />
        <select value={filter.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="">Tất cả trạng thái</option>
          {Object.entries(MODEL_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={filter.currency} onChange={(e) => set({ currency: e.target.value })}>
          <option value="">Mọi thị trường</option>
          <option value="VND">Giá VND</option>
          <option value="USD">Giá USD</option>
        </select>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => openModal(<ModelImportModal key="import" onSaved={reload} />)}>⬆️ Nhập CSV</button>
          <button className="btn btn-primary btn-sm" onClick={() => openModal(<ModelFormModal key="new" onSaved={reload} />)}>+ Thêm model</button>
        </div>
      </div>
      <div className="table-wrap" style={{ padding: '0 24px' }}>
        {list.error && <p style={{ color: 'var(--red)' }}>{list.error}</p>}
        {list.data && !list.data.rows.length ? <p style={{ color: 'var(--fg3)' }}>Chưa có model nào phù hợp.</p> : (
          <table>
            <thead><tr><th>Model</th><th>Kênh</th><th>Followers</th><th>Lĩnh vực</th><th>Giá</th><th>Khu vực</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {list.data?.rows.map((m) => (
                <tr key={m.id}>
                  <td>
                    <Link href={`/models/${m.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'inherit', textDecoration: 'none', fontWeight: 600 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {m.photo_url ? <img src={safeUrl(m.photo_url)} alt="" referrerPolicy="no-referrer" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
                        : <span style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--org)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>{initials(m.name)}</span>}
                      {m.name}
                    </Link>
                  </td>
                  <td style={{ fontSize: 12 }}><ProfileLink url={m.channel_url} /></td>
                  <td className="mono">{fmtFollowers(m.followers) || '—'}</td>
                  <td>{m.niche || '—'}</td>
                  <td className="mono">{fmtRate(m) || '—'}</td>
                  <td>{m.location || '—'}</td>
                  <td>{MODEL_STATUS[m.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Pagination current={page} total={Math.ceil((list.data?.total || 0) / KOC_PER_PAGE)} onChange={setPage} />
    </>
  );
}
