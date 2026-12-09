'use client';

import { KocTypeBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import { fmtFollowers, fmtMoney } from '@/lib/format';
import type { KocStats } from '@/lib/types';
import { useApi } from '@/lib/use-api';

const panel = { background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 };
const title = { fontWeight: 700, marginBottom: 14 };

export default function AnalyticsPage() {
  const { campaigns, kocVersion } = useCrm();
  const { data } = useApi<KocStats>('/stats', kocVersion);
  if (!data) return <div className="page-header"><p>⏳ Đang tải...</p></div>;
  // 'Khác' là KOC chưa có khu vực: không đưa vào biểu đồ, chỉ ghi chú số lượng bên dưới.
  const unknownRegion = data.byRegion['Khác'] || 0;
  const top5 = Object.entries(data.byRegion).filter(([r]) => r !== 'Khác').sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = top5[0]?.[1] || 1;

  const stats: [string, React.ReactNode, string?][] = [
    ['Tổng followers (standard)', fmtFollowers(data.standardFollowers)],
    ['KOC có STK ngân hàng', data.withBank],
    ['KOC blacklisted', data.blacklisted, 'var(--red)'],
    ['Foreign KOC (có lịch bay)', data.byType.foreign || 0],
  ];

  return (
    <>
      <div className="page-header"><h1>Analytics</h1></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 16, padding: '0 24px 24px' }}>
        <div style={panel}>
          <div style={title}>KOC theo Khu vực</div>
          {top5.map(([r, n]) => (
            <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <div style={{ width: 70, fontSize: 12, color: 'var(--fg2)', textAlign: 'right' }}>{r}</div>
              <div style={{ flex: 1, height: 20, background: 'var(--bg)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: `${Math.round((n / max) * 100)}%`, height: '100%', background: 'var(--org)', borderRadius: 4, display: 'flex', alignItems: 'center', paddingLeft: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>{n}</span>
                </div>
              </div>
            </div>
          ))}
          {!top5.length && <div style={{ fontSize: 13, color: 'var(--fg3)' }}>Chưa có KOC nào có khu vực.</div>}
          {unknownRegion > 0 && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--fg3)' }}>Chưa có khu vực: {unknownRegion} / {data.total} KOC (không hiển thị trong biểu đồ)</div>}
        </div>
        <div style={panel}>
          <div style={title}>Phân loại KOC</div>
          {Object.entries(data.byType).map(([t, n]) => (
            <div key={t} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <KocTypeBadge type={t} fallback /><span style={{ fontWeight: 700 }}>{n} ({Math.round((n / data.total) * 100)}%)</span>
            </div>
          ))}
          <div style={{ marginTop: 10, fontSize: 12, color: 'var(--fg2)' }}>Tổng: {data.total} KOC</div>
        </div>
        <div style={panel}>
          <div style={title}>Top campaigns theo ngân sách</div>
          {campaigns.filter((c) => c.total_budget).sort((a, b) => (b.total_budget || 0) - (a.total_budget || 0)).slice(0, 6).map((c) => (
            <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, fontWeight: 600 }}>{c.name}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--blue)' }}>{fmtMoney(c.total_budget)}</div>
            </div>
          ))}
        </div>
        <div style={panel}>
          <div style={title}>Thống kê nhanh</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {stats.map(([label, value, color]) => (
              <div key={label} style={{ background: 'var(--bg)', borderRadius: 8, padding: 12, display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, color: 'var(--fg2)' }}>{label}</span>
                <strong style={{ color }}>{value}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
