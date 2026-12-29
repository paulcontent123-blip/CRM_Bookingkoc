'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { RatingTag, useRatings } from '@/components/koc/Rating';
import ProfileLink from '@/components/ProfileLink';
import { api, errorText } from '@/lib/api-client';
import { fmtFollowers, fmtMoney } from '@/lib/format';

interface Item { id: string; name: string; platform_link: string | null; followers: number | null; cast_tt: number | null; cast_hd: number | null; fee_type: string | null; region: string | null; category: string | null }

/** Gợi ý KOC theo ngân sách, followers, khu vực, lĩnh vực; KOC đánh giá tốt xếp trước. */
export default function SuggestKoc({ campaignId, busy, onAdd }: { campaignId: string; busy: boolean; onAdd: (k: { id: string; name: string }, cast: number | null) => void }) {
  const { toast } = useCrm();
  const ratings = useRatings();
  const [f, setF] = useState({ maxCast: '', minFollowers: '', region: '', category: '' });
  const [list, setList] = useState<Item[] | null>(null);
  const [added, setAdded] = useState<string[]>([]);

  async function run() {
    try {
      setList(await api<Item[]>(`/campaigns/${campaignId}/suggest?${new URLSearchParams(f)}`));
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  const field = (k: keyof typeof f, placeholder: string, type = 'text') => (
    <input type={type} min={0} placeholder={placeholder} aria-label={placeholder} value={f[k]} style={{ flex: 1, minWidth: 110 }} onChange={(e) => setF((s) => ({ ...s, [k]: e.target.value }))} />
  );

  return (
    <details style={{ marginTop: 10 }}>
      <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 700 }}>💡 Gợi ý KOC</summary>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '8px 0' }}>
        {field('maxCast', 'Cast tối đa / KOC', 'number')}
        {field('minFollowers', 'Followers từ', 'number')}
        {field('region', 'Khu vực')}
        {field('category', 'Lĩnh vực')}
        <button className="btn btn-ghost btn-sm" onClick={run}>Gợi ý</button>
      </div>
      {list?.length === 0 && <div style={{ color: 'var(--fg3)', fontSize: 13 }}>Không có KOC phù hợp. Thử nới điều kiện.</div>}
      {list?.map((k) => (
        <div key={k.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600 }}>{k.name}<RatingTag rating={ratings.get(k.id)} /></div>
            <div style={{ fontSize: 11, color: 'var(--fg3)', overflowWrap: 'anywhere' }}><ProfileLink url={k.platform_link} /> · {fmtFollowers(k.followers) || '—'}{k.region && ` · ${k.region}`}</div>
          </div>
          <span style={{ color: 'var(--green)' }}>{k.fee_type === 'free' ? 'Free' : k.fee_type === 'affiliate' ? 'Mẫu + Affiliate' : fmtMoney(k.cast_tt || k.cast_hd) || '—'}</span>
          <button className="btn btn-primary btn-xs" disabled={busy || added.includes(k.id)} onClick={() => { onAdd(k, k.fee_type ? null : k.cast_tt || k.cast_hd); setAdded((a) => [...a, k.id]); }}>{added.includes(k.id) ? 'Đã thêm' : 'Thêm'}</button>
        </div>
      ))}
    </details>
  );
}
