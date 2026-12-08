'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send } from '@/lib/api-client';
import { CATEGORIES, REGIONS } from '@/lib/constants';

const OPTIONS = {
  region: REGIONS.map((r) => [r, r]),
  category: CATEGORIES.map((c) => [c, c]),
  status: [['active', 'Active'], ['pending', 'Pending'], ['data_only', 'Data only'], ['blacklisted', 'Blacklist']],
};

/** Thanh thao tác cho các KOC đã tick. */
export default function KocBulkBar({ ids, onClear }: { ids: string[]; onClear: () => void }) {
  const { campaigns, kocChanged, reloadCampaigns, toast } = useCrm();
  const [busy, setBusy] = useState(false);

  async function run(body: object, question: string, done: (n: number) => string) {
    if (ids.length > 500) return toast('⚠️ Mỗi lần tối đa 500 KOC', 'red');
    if (!window.confirm(question)) return;
    setBusy(true);
    try {
      const { changed } = await send<{ changed: number }>('POST', '/koc/bulk', { ids, ...body });
      toast(done(changed), 'green');
      kocChanged();
      await reloadCampaigns();
      onClear();
    } catch (e) {
      toast(errorText(e), 'red');
    }
    setBusy(false);
  }

  const set = (field: keyof typeof OPTIONS, label: string) => (
    <select value="" disabled={busy} onChange={(e) => {
      const value = e.target.value;
      run({ type: 'set', field, value }, `Đổi ${label} của ${ids.length} KOC thành "${e.target.selectedOptions[0].text}"?`, (n) => `✅ Đã cập nhật ${n} KOC`);
    }}>
      <option value="">Đổi {label}…</option>
      {OPTIONS[field].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <div className="filter-bar" style={{ background: 'var(--bg-alt)', border: '1px solid var(--org)', borderRadius: 10, margin: '0 24px 10px', padding: 10, position: 'sticky', top: 0, zIndex: 5 }}>
      <strong style={{ fontSize: 13 }}>Đã chọn {ids.length} KOC</strong>
      <select value="" disabled={busy} onChange={(e) => {
        const id = e.target.value;
        const name = campaigns.find((c) => c.id === id)?.name;
        run({ type: 'campaign', campaign_id: id }, `Thêm ${ids.length} KOC vào campaign "${name}"?`, (n) => `✅ Đã thêm ${n} KOC vào ${name}${n < ids.length ? ` (${ids.length - n} đã có sẵn)` : ''}`);
      }}>
        <option value="">➕ Thêm vào campaign…</option>
        {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      {set('region', 'khu vực')}
      {set('category', 'nhãn')}
      {set('status', 'trạng thái')}
      <button className="btn btn-ghost btn-sm" onClick={onClear}>Bỏ chọn</button>
    </div>
  );
}
