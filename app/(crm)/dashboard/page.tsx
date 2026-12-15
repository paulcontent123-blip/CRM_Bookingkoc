'use client';

import { CampaignStatusBadge, KocTypeBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import FinanceSummary from '@/components/FinanceSummary';
import Reminders from '@/components/Reminders';
import { INFLUENCER_TYPES, SPECIAL_TYPES } from '@/lib/constants';
import { fmtMoney, fmtNum } from '@/lib/format';
import type { KocStats } from '@/lib/types';
import { useApi } from '@/lib/use-api';

const panel = { background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 };
const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)' };

export default function DashboardPage() {
  const { campaigns, kocVersion } = useCrm();
  const { data: stats, error } = useApi<KocStats>('/stats', kocVersion);
  const total = stats?.total || 0;
  const active = stats?.active || 0;
  const budget = campaigns.reduce((s, c) => s + (c.total_budget || 0), 0);
  const byType = stats?.byType || {};

  // Gộp influencer/booking/standard/historical thành một nhóm.
  const influencer = INFLUENCER_TYPES.reduce((s, t) => s + (byType[t] || 0), 0);
  const groups: [string, number][] = [
    ...(influencer ? [['influencer', influencer] as [string, number]] : []),
    ...SPECIAL_TYPES.filter((t) => byType[t]).map((t) => [t, byType[t]] as [string, number]),
    ...Object.entries(byType).filter(([t]) => !INFLUENCER_TYPES.includes(t) && !SPECIAL_TYPES.includes(t)),
  ];

  return (
    <>
      <div className="page-header">
        <h1>Dashboard</h1>
        {error && <p style={{ color: 'var(--red)' }}>{error}</p>}
        <p suppressHydrationWarning>{new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>
      <FinanceSummary />
      <Reminders />
      <div className="stats-row">
        <div className="stat-card"><div className="label">Tổng KOC</div><div className="value" style={{ color: 'var(--org)' }}>{fmtNum(total)}</div><div className="sub">+{byType.booking || 0} booking mới</div></div>
        <div className="stat-card"><div className="label">Đang active</div><div className="value" style={{ color: 'var(--green)' }}>{fmtNum(active)}</div><div className="sub">{total ? Math.round((active / total) * 100) : 0}% tổng số</div></div>
        <div className="stat-card"><div className="label">Campaigns</div><div className="value">{campaigns.length}</div><div className="sub">{campaigns.filter((c) => c.status === 'active').length} đang triển khai</div></div>
        {budget > 0 && <div className="stat-card"><div className="label">Tổng ngân sách</div><div className="value" style={{ color: 'var(--blue)', fontSize: 18 }}>{fmtMoney(budget)}</div><div className="sub">tất cả campaigns</div></div>}
      </div>
      <div style={{ padding: '0 24px 20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 16 }}>
        <div style={panel}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>Phân loại KOC</div>
          {groups.map(([t, n]) => (
            <div key={t} style={row}>
              <span style={{ fontSize: 13 }}>{t === 'influencer' ? <span style={{ color: 'var(--fg2)' }}>⭐ Influencer</span> : <KocTypeBadge type={t} />}</span>
              <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{n}</span>
            </div>
          ))}
        </div>
        <div style={panel}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>Campaigns gần đây</div>
          {campaigns.slice(0, 6).map((c) => (
            <div key={c.id} style={{ ...row, fontSize: 12 }}>
              <div>
                <div style={{ fontWeight: 600 }}>{c.name}</div>
                {c.brand_name && <div style={{ color: 'var(--fg3)' }}>{c.brand_name}</div>}
              </div>
              <div style={{ textAlign: 'right' }}>
                <CampaignStatusBadge status={c.status} />
                <div style={{ fontSize: 11, color: 'var(--fg3)', marginTop: 2 }}>{c.koc_count || 0} KOC</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
