'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { CampaignStatusBadge } from '@/components/badges';
import BulkAdd from '@/components/campaigns/BulkAdd';
import CampaignCosts, { type Finance } from '@/components/campaigns/CampaignCosts';
import CampaignFormModal from '@/components/campaigns/CampaignFormModal';
import CampaignMembers from '@/components/campaigns/CampaignMembers';
import MemberTable from '@/components/campaigns/MemberTable';
import { useCrm } from '@/components/CrmProvider';
import DocumentsPanel from '@/components/documents/DocumentsPanel';
import { errorText, send } from '@/lib/api-client';
import { downloadCsv } from '@/lib/csv';
import { fmtFollowers, fmtMoney, fmtNum, zeroMoney } from '@/lib/format';
import { STAGES } from '@/lib/stages';
import { debtOf } from '@/lib/tracking';
import type { CampaignMember } from '@/lib/types';
import { useApi } from '@/lib/use-api';

const panel = { background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 };
type Tab = 'overview' | 'koc' | 'costs' | 'docs';

export default function CampaignPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { campaigns, openModal, reloadCampaigns, kocVersion, kocChanged, user, toast } = useCrm();
  const admin = user?.role === 'admin';
  const members = useApi<CampaignMember[]>(`/campaigns/${id}/koc`, kocVersion);
  const finance = useApi<Finance>(admin ? `/campaigns/${id}/finance` : '', kocVersion);
  const [tab, setTab] = useState<Tab>('overview');
  const c = campaigns.find((x) => x.id === id);
  if (!c) return <div className="page-header"><p>{campaigns.length ? 'Không tìm thấy campaign.' : '⏳ Đang tải...'}</p><Link href="/campaigns">← Danh sách campaign</Link></div>;

  const list = members.data || [];
  const sum = (f: (m: CampaignMember) => number) => list.reduce((s, m) => s + f(m), 0);
  const cast = sum((m) => m.cast_amount || 0);
  const views = sum((m) => m.views || 0);
  const measured = sum((m) => (m.views && m.cast_amount ? m.views : 0));
  const cpm = measured ? Math.round((sum((m) => (m.views && m.cast_amount ? m.cast_amount : 0)) / measured) * 1000) : 0;
  const other = finance.data?.expenses.reduce((s, e) => s + e.amount, 0) || 0;
  const revenue = finance.data?.revenue || 0;
  const profit = revenue - cast - other;
  const money = (n: number) => fmtMoney(n) || zeroMoney();

  const stats: [string, string][] = [
    ['KOC', fmtNum(list.length)], ['Video đã air', fmtNum(list.filter((m) => m.video_url).length)], ['View', fmtFollowers(views) || '0'],
    ['Cast', money(cast)], ['Còn nợ', money(sum(debtOf))], ['Chi phí / 1.000 view', cpm ? money(cpm) : '—'],
  ];
  if (admin) stats.push(['Chi phí khác', money(other)], ['Lãi / lỗ', revenue ? `${profit < 0 ? '−' : ''}${money(Math.abs(profit))}` : '—']);
  const top = list.filter((m) => m.views).sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);

  async function remove() {
    const warn = list.length ? `\nĐang có ${list.length} KOC trong campaign, các liên kết và số liệu cũng bị xóa (KOC vẫn giữ nguyên).` : '';
    if (!window.confirm(`XÓA VĨNH VIỄN campaign "${c!.name}"?${warn}\nKhông thể hoàn tác.`)) return;
    try {
      await send('DELETE', '/campaigns/' + id);
      toast('🗑️ Đã xóa ' + c!.name, 'green');
      await reloadCampaigns();
      router.push('/campaigns');
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  function exportExcel() {
    downloadCsv(c!.name, [
      ['KOC', 'Link kênh', 'Tiến độ', 'Cast', 'Đã trả', 'Còn nợ', 'Hạn trả', 'Link video', 'Ngày air', 'View', 'Like', 'Bình luận'],
      ...list.map((m) => [m.koc.name, m.koc.platform_link, STAGES.find(([k]) => k === m.status)?.[1] || m.status, m.cast_amount, (m.advance || 0) + (m.paid || 0), debtOf(m), m.pay_due, m.video_url, m.air_date, m.views, m.likes, m.comments]),
    ]);
  }

  const tabs: [Tab, string][] = [['overview', 'Tổng quan'], ['koc', `KOC (${list.length})`], ...(admin ? ([['costs', 'Doanh thu & chi phí']] as [Tab, string][]) : []), ['docs', 'Tài liệu']];

  return (
    <>
      <div className="page-header" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <h1>{c.name}</h1>
          <p><CampaignStatusBadge status={c.status} /> {[c.brand_name, c.start_date && `${c.start_date}${c.end_date ? ` → ${c.end_date}` : ''}`].filter(Boolean).join(' · ')}</p>
        </div>
        <Link className="btn btn-ghost btn-sm" href="/campaigns">← Danh sách</Link>
        <button className="btn btn-ghost btn-sm" onClick={exportExcel} disabled={!list.length}>⬇️ Xuất Excel</button>
        <button className="btn btn-primary btn-sm" onClick={() => openModal(<CampaignFormModal key={id} id={id} />)}>✏️ Sửa</button>
        {admin && <button className="btn btn-danger btn-sm" onClick={remove}>🗑️ Xóa</button>}
      </div>
      <div style={{ display: 'flex', gap: 6, padding: '0 24px 14px', flexWrap: 'wrap' }}>
        {tabs.map(([key, label]) => <button key={key} className={`btn btn-sm ${tab === key ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      <div style={{ padding: '0 24px 24px' }}>
        {members.error && <p style={{ color: 'var(--red)' }}>{members.error}</p>}
        {tab === 'overview' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, marginBottom: 14 }}>
              {stats.map(([label, value]) => <div key={label} style={panel}><div style={{ fontSize: 11, color: 'var(--fg3)' }}>{label}</div><strong style={{ fontSize: 19 }}>{value}</strong></div>)}
            </div>
            {!!c.total_budget && <p style={{ fontSize: 13, color: cast + other > c.total_budget ? 'var(--red)' : 'var(--fg2)', marginBottom: 14 }}>Ngân sách {money(c.total_budget)} · đã dùng {money(cast + other)}{cast + other > c.total_budget && ` · ⚠️ vượt ${money(cast + other - c.total_budget)}`}</p>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 14, alignItems: 'start' }}>
              <div style={panel}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>🏆 Top KOC theo view</div>
                {top.map((m) => <div key={m.koc.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '5px 0' }}><span>{m.koc.name}</span><strong>{fmtFollowers(m.views)}</strong></div>)}
                {!top.length && <div style={{ color: 'var(--fg3)', fontSize: 13 }}>Chưa có số view.</div>}
              </div>
              <div style={panel}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>📊 Tiến độ</div>
                {STAGES.map(([k, l]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}><span>{l}</span><strong>{list.filter((m) => (m.status || 'pending') === k).length}</strong></div>)}
              </div>
              {c.notes && <div style={panel}><div style={{ fontWeight: 700, marginBottom: 8 }}>📝 Ghi chú</div><p style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>{c.notes}</p></div>}
            </div>
          </>
        )}
        {tab === 'koc' && (
          <>
            {members.data && <MemberTable campaignId={id} members={members.data} />}
            <div style={{ maxWidth: 720, marginTop: 16 }}>
              <BulkAdd campaignId={id} onDone={() => { kocChanged(); reloadCampaigns(); }} />
              <CampaignMembers campaignId={id} addOnly />
            </div>
          </>
        )}
        {tab === 'costs' && admin && (finance.data ? <CampaignCosts campaignId={id} data={finance.data} cast={cast} /> : <p>{finance.error || '⏳ Đang tải...'}</p>)}
        {tab === 'docs' && <DocumentsPanel campaignId={id} />}
      </div>
    </>
  );
}
