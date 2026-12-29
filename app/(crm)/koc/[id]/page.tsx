'use client';

import { RatingTag, useRatings } from '@/components/koc/Rating';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CampaignStatusBadge, KocStatusBadge, KocTypeBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import DocumentsPanel from '@/components/documents/DocumentsPanel';
import IdentityPanel from '@/components/koc/IdentityPanel';
import KocShowcases from '@/components/showcase/KocShowcases';
import { KocArticles } from '@/components/showcase/Articles';
import KocFormModal from '@/components/koc/KocFormModal';
import PlatformIcon from '@/components/PlatformIcon';
import { fmtQuote } from '@/lib/fee';
import { fmtFollowers, fmtMoney, fmtNum, initials, safeUrl, shortLink } from '@/lib/format';
import type { Koc, KocCampaignList } from '@/lib/types';
import BankRows from '@/components/koc/BankRows';
import { workLabel } from '@/lib/work';
import { useApi } from '@/lib/use-api';

interface Yt { configured: boolean; title?: string; subscribers?: number; views?: number; videos?: { id: string; title: string; published: string; views: number }[] }

const panel = { background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 };
const title = { fontWeight: 700, marginBottom: 12 };
const row = { display: 'flex', justifyContent: 'space-between', gap: 10, padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 13 };

export default function KocProfilePage() {
  const { id } = useParams<{ id: string }>();
  const ratings = useRatings();
  const { openModal, kocVersion } = useCrm();
  const { data: k, error } = useApi<Koc>(`/koc/${id}`, kocVersion);
  const camps = useApi<KocCampaignList>(`/koc/${id}/campaigns`, kocVersion).data;
  const yt = useApi<Yt | null>(`/koc/${id}/youtube`, kocVersion);
  if (!k) return <div className="page-header"><p>{error || '⏳ Đang tải...'}</p></div>;

  const channels = k.channels?.length ? k.channels : [{ platform: k.platform_type || 'tiktok', link: k.platform_link, followers: k.followers }];
  const stats: [string, string][] = [
    ['Followers', fmtFollowers(k.followers) || '—'],
    ['Cast báo giá', fmtQuote(k) || '—'],
    ['Phí hợp đồng', fmtMoney(k.cast_hd) || '—'],
    ['Campaigns', String(k.total_campaigns || 0)],
  ];
  const info: [string, string | null | undefined][] = [['Khu vực', k.region || k.tinh_thanh], ['Nhãn', k.category], ['SĐT', k.phone || k.contact], ['Email', k.email], ['Ghi chú', k.notes]];

  return (
    <>
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--org)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 800 }}>{initials(k.name)}</div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1>{k.name}</h1>
          <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}><KocStatusBadge status={k.status} /><KocTypeBadge type={k.koc_type} fallback /></div>
        </div>
        <Link className="btn btn-ghost btn-sm" href="/koc" style={{ textDecoration: 'none' }}>← Database KOC</Link>
        <button className="btn btn-primary btn-sm" onClick={() => openModal(<KocFormModal key={`edit-${id}`} koc={k} />)}>✏️ Sửa</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12, padding: '0 24px 16px' }}>
        {stats.map(([label, value]) => (
          <div key={label} style={{ ...panel, textAlign: 'center' }}><div style={{ fontSize: 20, fontWeight: 800, color: 'var(--org)' }}>{value}</div><div style={{ fontSize: 11, color: 'var(--fg3)' }}>{label}</div></div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 16, padding: '0 24px 24px', alignItems: 'start' }}>
        <div style={panel}>
          <div style={title}>📡 Kênh ({channels.length})</div>
          {channels.map((c, i) => (
            <div key={i} style={row}>
              <a href={safeUrl(c.link)} target="_blank" rel="noreferrer" style={{ color: 'var(--org)', overflowWrap: 'anywhere' }}><PlatformIcon platform={c.platform} /> {shortLink(c.link) || '—'}</a>
              <span style={{ whiteSpace: 'nowrap' }}>👥 {fmtFollowers(c.followers) || '—'}</span>
            </div>
          ))}
        </div>
        <div style={panel}>
          <div style={title}>ℹ️ Thông tin</div>
          {info.filter(([, v]) => v).map(([label, v]) => <div key={label} style={row}><span style={{ color: 'var(--fg3)' }}>{label}</span><strong style={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{v}</strong></div>)}
          <BankRows koc={k} />
          {!info.some(([, v]) => v) && !k.bank_info && !k.bank_account && <div style={{ color: 'var(--fg3)', fontSize: 13 }}>Chưa có thông tin.</div>}
        </div>
        <IdentityPanel id={id} />
        <KocShowcases id={id} />
        <KocArticles id={id} />
        <div style={panel}>
          <div style={title}>📋 Lịch sử campaign<RatingTag rating={ratings.get(id)} /></div>
          {camps?.items.map(({ name, videos, rounds, camp }) => <div key={name} style={row}><span>{name}{videos !== null && <small style={{ color: 'var(--fg3)', marginLeft: 8 }}>{workLabel(videos, rounds)}</small>}</span>{camp ? <CampaignStatusBadge status={camp.status} /> : <span style={{ fontSize: 11, color: 'var(--fg3)' }}>— chưa có</span>}</div>)}
          {camps && !camps.items.length && <div style={{ color: 'var(--fg3)', fontSize: 13 }}>Chưa có campaign nào.</div>}
        </div>
        {(yt.data || yt.error) && (
          <div style={panel}>
            <div style={title}>▶ YouTube</div>
            {yt.error && <div style={{ fontSize: 13, color: 'var(--red)' }}>{yt.error}</div>}
            {yt.data && !yt.data.configured && <div style={{ fontSize: 13, color: 'var(--fg3)' }}>Chưa cấu hình YOUTUBE_API_KEY nên chưa lấy được số liệu.</div>}
            {yt.data?.configured && (
              <>
                <div style={{ fontSize: 13, marginBottom: 8 }}>{yt.data.title}: <strong>{fmtFollowers(yt.data.subscribers)}</strong> đăng ký · {fmtNum(yt.data.views)} lượt xem</div>
                {yt.data.videos?.map((v) => <div key={v.id} style={row}><a href={`https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`} target="_blank" rel="noreferrer" style={{ color: 'var(--org)' }}>{v.title}</a><span style={{ whiteSpace: 'nowrap', fontSize: 11 }}>{fmtNum(v.views)} · {v.published}</span></div>)}
              </>
            )}
          </div>
        )}
        <div style={{ ...panel, gridColumn: '1 / -1' }}>
          <div style={title}>📄 Hợp đồng &amp; BBNT</div>
          <DocumentsPanel kocId={id} />
        </div>
      </div>
    </>
  );
}
