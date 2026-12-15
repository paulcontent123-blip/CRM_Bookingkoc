'use client';

import ProfileLink from '@/components/ProfileLink';
import { fmtQuote } from '@/lib/fee';
import { KocStatusBadge, KocTypeBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import PlatformIcon from '@/components/PlatformIcon';
import { avatarColor, fmtFollowers, initials, safeUrl, shortLink } from '@/lib/format';
import type { Koc } from '@/lib/types';
import KocDetailModal from './KocDetailModal';

export default function KocGrid({ rows }: { rows: Koc[] }) {
  const { openModal } = useCrm();
  return (
    <div className="koc-grid">
      {rows.map((k) => (
        <div key={k.id} className="koc-card" onClick={() => openModal(<KocDetailModal key={k.id} id={k.id} />)}>
          <div className="koc-card-header">
            <div className="koc-avatar" style={{ background: avatarColor(k.name) }}>{initials(k.name)}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="koc-card-name">{k.name}</div>
              <div className="koc-card-link">
                {k.channels?.length ? (
                  k.channels.map((c, i) => (
                    <span key={i}>
                      {i > 0 && ' · '}
                      <a href={safeUrl(c.link)} target="_blank" rel="noreferrer" style={{ color: 'inherit' }} onClick={(e) => e.stopPropagation()}>
                        <PlatformIcon platform={c.platform} /> {c.handle || shortLink(c.link)}
                      </a>
                    </span>
                  ))
                ) : (
                  <><PlatformIcon platform={k.platform_type} /> <ProfileLink url={k.platform_link} /></>
                )}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            <KocTypeBadge type={k.koc_type} />
            <KocStatusBadge status={k.status} />
          </div>
          <div className="koc-card-stats">
            <span>👥 {fmtFollowers(k.followers) || '—'}</span>
            <span>💰 {fmtQuote(k) || '—'}</span>
            {(k.region || k.tinh_thanh) && <span>📍 {k.region || k.tinh_thanh}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
