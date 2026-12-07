'use client';

import { useState } from 'react';
import { CampaignProgressBadge } from '@/components/badges';
import CampaignDetailModal from '@/components/campaigns/CampaignDetailModal';
import CampaignFormModal from '@/components/campaigns/CampaignFormModal';
import { useCrm } from '@/components/CrmProvider';
import { fmtMoney } from '@/lib/format';

export default function CampaignsPage() {
  const { campaigns, openModal } = useCrm();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const q = search.toLowerCase();
  const list = campaigns.filter((c) => (!q || c.name?.toLowerCase().includes(q) || c.brand_name?.toLowerCase().includes(q)) && (!status || c.status === status));
  const budget = campaigns.reduce((s, c) => s + (c.total_budget || 0), 0);

  return (
    <>
      <div className="page-header">
        <h1>Campaigns &amp; Brands</h1>
        <p>{campaigns.length} campaigns · Tổng ngân sách: {fmtMoney(budget)}</p>
      </div>
      <div className="filter-bar">
        <input type="text" placeholder="🔍 Tìm campaign..." style={{ width: 220 }} value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          <option value="active">🟡 Đang triển khai</option>
          <option value="completed">✅ Đã hoàn tất</option>
          <option value="cancelled">❌ Cancel</option>
        </select>
        <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={() => openModal(<CampaignFormModal key="new" />)}>+ Campaign mới</button>
      </div>
      <div className="table-wrap" style={{ padding: '0 24px 24px' }}>
        <table>
          <thead><tr><th>#</th><th>Campaign</th><th>Brand</th><th>Trạng thái</th><th>KOC</th><th>Ngân sách</th><th>Ngày</th><th style={{ width: 80 }}>Thao tác</th></tr></thead>
          <tbody>
            {list.map((c, index) => (
              <tr key={c.id}>
                <td style={{ color: 'var(--fg3)' }}>{index + 1}</td>
                <td style={{ cursor: 'pointer' }} onClick={() => openModal(<CampaignDetailModal id={c.id} />)}><div style={{ fontWeight: 600 }}>{c.name}</div></td>
                <td>{c.brand_name || '—'}</td>
                <td><CampaignProgressBadge status={c.status} /></td>
                <td className="mono" style={{ textAlign: 'center' }}>{c.koc_count || 0}</td>
                <td className="mono">{fmtMoney(c.total_budget) || '—'}</td>
                <td style={{ fontSize: 12, color: 'var(--fg3)' }}>{c.start_date || '—'}</td>
                <td><button className="btn btn-ghost btn-sm" style={{ padding: '4px 8px' }} onClick={() => openModal(<CampaignFormModal key={c.id} id={c.id} />)}>✏️</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
