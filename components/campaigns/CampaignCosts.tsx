'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send } from '@/lib/api-client';
import { fmtMoney, zeroMoney } from '@/lib/format';
import { currencyCode } from '@/lib/market';

export interface Finance { revenue: number | null; expenses: { label: string; amount: number }[] }

/** Doanh thu và chi phí khác (chỉ admin). */
export default function CampaignCosts({ campaignId, data, cast }: { campaignId: string; data: Finance; cast: number }) {
  const { toast, kocChanged } = useCrm();
  const [revenue, setRevenue] = useState(String(data.revenue ?? ''));
  const [items, setItems] = useState(data.expenses.map((e) => ({ label: e.label, amount: String(e.amount) })));
  const [busy, setBusy] = useState(false);
  const other = items.reduce((s, i) => s + (parseInt(i.amount) || 0), 0);
  const income = parseInt(revenue) || 0;
  const profit = income - cast - other;
  const set = (n: number, k: 'label' | 'amount', v: string) => setItems((l) => l.map((i, x) => (x === n ? { ...i, [k]: v } : i)));

  async function save() {
    setBusy(true);
    try {
      await send('PATCH', `/campaigns/${campaignId}/finance`, {
        revenue: revenue ? Math.max(0, parseInt(revenue)) : null,
        expenses: items.filter((i) => i.label.trim() || i.amount).map((i) => ({ label: i.label.trim() || 'Khác', amount: Math.max(0, parseInt(i.amount) || 0) })),
      });
      toast('✅ Đã lưu', 'green');
      kocChanged();
    } catch (e) {
      toast(errorText(e), 'red');
    }
    setBusy(false);
  }

  const line = { display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13 };
  return (
    <div style={{ maxWidth: 560 }}>
      <div className="form-group"><label>Giá trị thu từ brand ({currencyCode()})</label><input type="number" min={0} value={revenue} onChange={(e) => setRevenue(e.target.value)} /></div>
      <div style={{ fontWeight: 700, fontSize: 13, margin: '14px 0 6px' }}>Chi phí khác</div>
      {items.map((i, n) => (
        <div key={n} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
          <input placeholder="Mẫu, ship, quảng cáo..." value={i.label} onChange={(e) => set(n, 'label', e.target.value)} />
          <input type="number" min={0} placeholder="Số tiền" style={{ width: 160 }} value={i.amount} onChange={(e) => set(n, 'amount', e.target.value)} />
          <button className="btn btn-ghost btn-xs" title="Bỏ dòng" onClick={() => setItems((l) => l.filter((_, x) => x !== n))}>✕</button>
        </div>
      ))}
      <button className="btn btn-ghost btn-sm" onClick={() => setItems((l) => [...l, { label: '', amount: '' }])}>+ Thêm khoản chi</button>
      <div style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 10, padding: 14, margin: '14px 0' }}>
        <div style={line}><span>Doanh thu</span><strong>{fmtMoney(income) || zeroMoney()}</strong></div>
        <div style={line}><span>Cast KOC</span><strong>{fmtMoney(cast) || zeroMoney()}</strong></div>
        <div style={line}><span>Chi phí khác</span><strong>{fmtMoney(other) || zeroMoney()}</strong></div>
        <div style={{ ...line, borderTop: '1px solid var(--border)', fontSize: 15 }}>
          <span>Lãi / lỗ</span>
          {income ? <strong style={{ color: profit < 0 ? 'var(--red)' : 'var(--green)' }}>{profit < 0 ? '−' : ''}{fmtMoney(Math.abs(profit)) || zeroMoney()}</strong> : <span style={{ color: 'var(--fg3)' }}>chưa nhập doanh thu</span>}
        </div>
      </div>
      <button className="btn btn-primary btn-sm" disabled={busy} onClick={save}>💾 Lưu</button>
    </div>
  );
}
