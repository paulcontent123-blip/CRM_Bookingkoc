'use client';

import ProfileLink from '@/components/ProfileLink';
import { KocStatusBadge, KocTypeBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import PlatformIcon from '@/components/PlatformIcon';
import { fmtQuote } from '@/lib/fee';
import { fmtFollowers, fmtMoney } from '@/lib/format';
import type { Koc } from '@/lib/types';
import KocCampaignsModal from './KocCampaignsModal';
import KocDetailModal from './KocDetailModal';

export default function KocTable({ rows, start, selected, onSelect }: { rows: Koc[]; start: number; selected: Set<string>; onSelect: (ids: string[], on: boolean) => void }) {
  const { openModal } = useCrm();
  const all = rows.length > 0 && rows.every((k) => selected.has(k.id));
  return (
    <div className="table-wrap" style={{ padding: '0 24px' }}>
      <table>
        <thead>
          <tr><th style={{ width: 32 }}><input type="checkbox" title="Chọn cả trang" style={{ width: 'auto' }} checked={all} onChange={() => onSelect(rows.map((k) => k.id), !all)} /></th><th>#</th><th>Tên KOC</th><th>Platform</th><th>Loại</th><th>Followers</th><th>Cast báo giá</th><th>Phí hợp đồng</th><th>Khu vực</th><th>Trạng thái</th><th>Campaigns</th></tr>
        </thead>
        <tbody>
          {rows.map((k, index) => (
            <tr key={k.id} onClick={() => openModal(<KocDetailModal key={k.id} id={k.id} />)}>
              <td onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={'Chọn ' + k.name} style={{ width: 'auto' }} checked={selected.has(k.id)} onChange={(e) => onSelect([k.id], e.target.checked)} /></td>
              <td style={{ color: 'var(--fg3)' }}>{start + index + 1}</td>
              <td>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{k.name}</div>
                <div style={{ fontSize: 11, color: 'var(--fg3)' }}><ProfileLink url={k.platform_link} /></div>
              </td>
              <td>
                {k.channels?.length ? (
                  <span title={k.channels.map((c) => c.platform).join(' + ')} style={{ display: 'inline-flex', gap: 4 }}>
                    {k.channels.map((c, i) => <PlatformIcon key={i} platform={c.platform} />)}
                  </span>
                ) : <PlatformIcon platform={k.platform_type} />}
              </td>
              <td><KocTypeBadge type={k.koc_type} fallback /></td>
              <td className="mono">{fmtFollowers(k.followers)}</td>
              <td className="mono">{fmtQuote(k) === 'Mẫu+Affiliate' ? <span className="badge badge-freecast">Mẫu+Affiliate</span> : fmtQuote(k) || '—'}</td>
              <td className="mono">{fmtMoney(k.cast_hd) || '—'}</td>
              <td>{k.region || k.tinh_thanh || '—'}</td>
              <td><KocStatusBadge status={k.status} /></td>
              <td className="mono" style={{ textAlign: 'center' }}>
                <span
                  title="Xem danh sách campaigns"
                  style={{ cursor: 'pointer', color: 'var(--org)', fontWeight: 700, textDecoration: 'underline dotted' }}
                  onClick={(e) => { e.stopPropagation(); openModal(<KocCampaignsModal id={k.id} />); }}
                >
                  {k.total_campaigns || 0}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
