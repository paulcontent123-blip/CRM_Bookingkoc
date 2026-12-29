'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CAMPAIGN_STATUS, CampaignStatusBadge } from '@/components/badges';
import CampaignFormModal from '@/components/campaigns/CampaignFormModal';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send } from '@/lib/api-client';
import { fmtMoney } from '@/lib/format';

export default function CampaignsPage() {
  const { campaigns, openModal, reloadCampaigns, kocChanged, toast, user } = useCrm();
  const admin = user?.role === 'admin';
  const [saving, setSaving] = useState('');
  async function markList(id: string, is_list: boolean) {
    setSaving(id);
    try {
      await send('PATCH', `/campaigns/${id}`, { is_list });
      await reloadCampaigns();
      kocChanged();
    } catch (e) {
      toast(errorText(e), 'red');
    }
    setSaving('');
  }
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [brand, setBrand] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const brands = [...new Set(campaigns.map((c) => c.brand_name).filter(Boolean))].sort() as string[];
  const q = search.toLowerCase();
  const list = campaigns.filter((c) => (!q || c.name?.toLowerCase().includes(q) || c.brand_name?.toLowerCase().includes(q)) && (!status || c.status === status) && (!brand || c.brand_name === brand) && (!from || (c.start_date || '') >= from) && (!to || (!!c.start_date && c.start_date <= to)));
  const budget = campaigns.reduce((s, c) => s + (c.total_budget || 0), 0);
  const showBrand = campaigns.some((c) => c.brand_name);
  const showBudget = budget > 0;
  const showDate = campaigns.some((c) => c.start_date);

  return (
    <>
      <div className="page-header">
        <h1>Campaigns &amp; Brands</h1>
        <p>{campaigns.length} campaigns{showBudget && ` · Tổng ngân sách: ${fmtMoney(budget)}`}</p>
      </div>
      <div className="filter-bar">
        <input type="text" placeholder="🔍 Tìm campaign..." style={{ width: 220 }} value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {['active', 'completed', 'cancelled'].map((s) => <option key={s} value={s}>{CAMPAIGN_STATUS[s][1]}</option>)}
        </select>
        {brands.length > 0 && (
          <select aria-label="Brand" style={{ maxWidth: 200 }} value={brand} onChange={(e) => setBrand(e.target.value)}>
            <option value="">Mọi brand</option>
            {brands.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        )}
        <input type="date" aria-label="Bắt đầu từ ngày" title="Bắt đầu từ ngày" style={{ width: 145 }} value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" aria-label="Bắt đầu đến ngày" title="Bắt đầu đến ngày" style={{ width: 145 }} value={to} onChange={(e) => setTo(e.target.value)} />
        <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={() => openModal(<CampaignFormModal key="new" />)}>+ Campaign mới</button>
      </div>
      <div className="table-wrap" style={{ padding: '0 24px 24px' }}>
        <table>
          <thead><tr><th>#</th><th>Campaign</th>{showBrand && <th>Brand</th>}<th>Trạng thái</th><th>KOC</th>{admin && <th title="Chỉ là list hoặc báo phí: không tính vào số campaign của KOC">Chỉ là list</th>}{showBudget && <th>Ngân sách</th>}{showDate && <th>Ngày</th>}<th style={{ width: 80 }}>Thao tác</th></tr></thead>
          <tbody>
            {list.map((c, index) => (
              <tr key={c.id}>
                <td style={{ color: 'var(--fg3)' }}>{index + 1}</td>
                <td><Link href={`/campaigns/${c.id}`} style={{ fontWeight: 600, color: 'inherit' }}>{c.name}</Link></td>
                {showBrand && <td>{c.brand_name || '—'}</td>}
                <td><CampaignStatusBadge status={c.status} /></td>
                <td className="mono" style={{ textAlign: 'center' }}>{c.koc_count || 0}</td>
                {admin && <td style={{ textAlign: 'center' }}><input type="checkbox" aria-label={`${c.name} chỉ là list`} style={{ width: 'auto' }} checked={!!c.is_list} disabled={!!saving} onChange={(e) => markList(c.id, e.target.checked)} /></td>}
                {showBudget && <td className="mono">{fmtMoney(c.total_budget) || '—'}</td>}
                {showDate && <td style={{ fontSize: 12, color: 'var(--fg3)' }}>{c.start_date || '—'}</td>}
                <td><button className="btn btn-ghost btn-sm" style={{ padding: '4px 8px' }} onClick={() => openModal(<CampaignFormModal key={c.id} id={c.id} />)}>✏️</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
