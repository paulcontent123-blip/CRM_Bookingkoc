'use client';

import { useCrm } from '@/components/CrmProvider';
import { fmtFollowers, fmtMoney, zeroMoney } from '@/lib/format';
import { useApi } from '@/lib/use-api';

interface Summary { cast: number; paid: number; debt: number; views: number; overdueCount: number; overdueTotal: number; overdue: { koc?: string; campaign?: string; debt: number; due: string }[] }

/** Tiền và hiệu quả toàn hệ thống (chỉ admin). */
export default function FinanceSummary() {
  const { user, kocVersion } = useCrm();
  const { data } = useApi<Summary>(user?.role === 'admin' ? '/finance' : '', kocVersion);
  if (!data) return null;
  const items: [string, string, string?][] = [
    ['Cast đã chốt', fmtMoney(data.cast) || zeroMoney()],
    ['Đã trả (gồm tạm ứng)', fmtMoney(data.paid) || zeroMoney(), 'var(--green)'],
    ['Còn nợ', fmtMoney(data.debt) || zeroMoney(), data.debt ? 'var(--amber)' : undefined],
    ['Tổng view', fmtFollowers(data.views) || '0'],
  ];
  return (
    <div style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18, margin: '0 24px 16px' }}>
      <div style={{ fontWeight: 700, marginBottom: 10 }}>💰 Chi phí &amp; thanh toán</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 10 }}>
        {items.map(([label, value, color]) => (
          <div key={label} style={{ background: 'var(--bg)', borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 11, color: 'var(--fg3)' }}>{label}</div>
            <strong style={{ fontSize: 18, color }}>{value}</strong>
          </div>
        ))}
      </div>
      {data.overdueCount > 0 && (
        <details style={{ marginTop: 10, fontSize: 13 }} open>
          <summary style={{ cursor: 'pointer', color: 'var(--red)' }}>Quá hạn thanh toán: <strong>{data.overdueCount}</strong> khoản, {fmtMoney(data.overdueTotal)}</summary>
          {data.overdue.map((o, n) => <div key={n} style={{ paddingLeft: 18, color: 'var(--fg2)' }}>• {o.koc} · {o.campaign} · {fmtMoney(o.debt)} (hạn {o.due})</div>)}
        </details>
      )}
    </div>
  );
}
