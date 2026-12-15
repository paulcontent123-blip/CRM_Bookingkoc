'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import ModelFormModal from '@/components/models/ModelFormModal';
import ProfileLink from '@/components/ProfileLink';
import { errorText, send } from '@/lib/api-client';
import { fmtFollowers, initials, safeUrl, shortLink } from '@/lib/format';
import { fmtRate, MODEL_STATUS, type Model } from '@/lib/models';
import { useApi } from '@/lib/use-api';

const panel = { background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 };
const title = { fontWeight: 700, marginBottom: 12 };
const row = { display: 'flex', justifyContent: 'space-between', gap: 10, padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 13 };

export default function ModelProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { openModal, toast, user } = useCrm();
  const [version, setVersion] = useState(0);
  const { data: m, error } = useApi<Model>(`/models/${id}`, version);
  if (!m) return <div className="page-header"><p>{error || '⏳ Đang tải...'}</p></div>;

  async function remove() {
    if (!window.confirm(`XÓA VĨNH VIỄN model "${m!.name}"? Không thể hoàn tác.`)) return;
    try {
      await send('DELETE', `/models/${id}`);
      toast('🗑️ Đã xóa model', 'green');
      router.push('/models');
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  const stats: [string, string][] = [['Followers', fmtFollowers(m.followers) || '—'], ['Tương tác', m.engagement || '—'], ['Giá', fmtRate(m) || '—']];
  const info: [string, string | null][] = [['Lĩnh vực', m.niche], ['Khu vực', m.location], ['SĐT', m.phone], ['Email', m.email], ['Ghi chú nội bộ', m.notes]];

  return (
    <>
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {m.photo_url ? <img src={safeUrl(m.photo_url)} alt={m.name} referrerPolicy="no-referrer" style={{ width: 88, height: 88, borderRadius: 16, objectFit: 'cover' }} />
          : <div style={{ width: 88, height: 88, borderRadius: 16, background: 'var(--org)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 800 }}>{initials(m.name)}</div>}
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1>{m.name}</h1>
          <p>{MODEL_STATUS[m.status]} · <ProfileLink url={m.channel_url} /></p>
        </div>
        <Link className="btn btn-ghost btn-sm" href="/models" style={{ textDecoration: 'none' }}>← Danh sách</Link>
        <button className="btn btn-primary btn-sm" onClick={() => openModal(<ModelFormModal key={`${id}-${version}`} model={m} onSaved={() => setVersion((v) => v + 1)} />)}>✏️ Sửa</button>
        {user?.role === 'admin' && <button className="btn btn-danger btn-sm" onClick={remove}>🗑️ Xóa</button>}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12, padding: '0 24px 16px' }}>
        {stats.map(([label, value]) => <div key={label} style={{ ...panel, textAlign: 'center' }}><div style={{ fontSize: 20, fontWeight: 800, color: 'var(--org)' }}>{value}</div><div style={{ fontSize: 11, color: 'var(--fg3)' }}>{label}</div></div>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 16, padding: '0 24px 24px', alignItems: 'start' }}>
        <div style={panel}>
          <div style={title}>ℹ️ Thông tin</div>
          {info.filter(([, v]) => v).map(([label, v]) => <div key={label} style={row}><span style={{ color: 'var(--fg3)' }}>{label}</span><strong style={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{v}</strong></div>)}
          {!info.some(([, v]) => v) && <div style={{ color: 'var(--fg3)', fontSize: 13 }}>Chưa có thông tin.</div>}
          {m.bio && <p style={{ marginTop: 10, fontSize: 13, whiteSpace: 'pre-wrap' }}>{m.bio}</p>}
        </div>
        <div style={panel}>
          <div style={title}>🖼️ Portfolio ({m.portfolio.length})</div>
          {m.portfolio.map((url) => <div key={url} style={row}><a href={safeUrl(url)} target="_blank" rel="noreferrer" style={{ color: 'var(--org)', overflowWrap: 'anywhere' }}>{shortLink(url)} ↗</a></div>)}
          {!m.portfolio.length && <div style={{ color: 'var(--fg3)', fontSize: 13 }}>Chưa có portfolio.</div>}
        </div>
      </div>
    </>
  );
}
