'use client';

import { KocStatusBadge, KocTypeBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import PlatformIcon from '@/components/PlatformIcon';
import { fmtFollowers, fmtMoney, shortLink } from '@/lib/format';
import type { Koc } from '@/lib/types';
import KocCampaignsModal from './KocCampaignsModal';
import KocDetailModal from './KocDetailModal';

export default function KocTable({ rows, start }: { rows: Koc[]; start: number }) {
  const { openModal } = useCrm();
  return (
    <div className="table-wrap" style={{ padding: '0 24px' }}>
      <table>
        <thead>
          <tr><th>#</th><th>Tên KOC</th><th>Platform</th><th>Loại</th><th>Followers</th><th>Cast TT</th><th>Khu vực</th><th>Trạng thái</th><th>Campaigns</th></tr>
        </thead>
        <tbody>
          {rows.map((k, index) => (
            <tr key={k.id} onClick={() => openModal(<KocDetailModal key={k.id} id={k.id} />)}>
              <td style={{ color: 'var(--fg3)' }}>{start + index + 1}</td>
              <td>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{k.name}</div>
                <div style={{ fontSize: 11, color: 'var(--fg3)' }}>{shortLink(k.platform_link)}</div>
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
              <td className="mono">{k.koc_type === 'freecast' ? <span className="badge badge-freecast">Mẫu+Affiliate</span> : fmtMoney(k.cast_tt) || '—'}</td>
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
