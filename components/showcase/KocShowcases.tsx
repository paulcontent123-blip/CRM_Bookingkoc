'use client';

import { useApi } from '@/lib/use-api';

interface Post { id: string; slug: string; title: string; brand: string | null; published_at: string | null }

/** Bài showcase đã đăng của các campaign KOC này tham gia; không có thì không hiện gì. */
export default function KocShowcases({ id }: { id: string }) {
  const { data } = useApi<Post[]>(`/koc/${id}/showcases`);
  if (!data?.length) return null;
  return (
    <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '6px 12px', marginBottom: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--fg3)', padding: '4px 0 6px' }}>🌟 Bài showcase ({data.length})</div>
      {data.map((p) => (
        <div key={p.id} className="info-row">
          <a href={`/showcase/${p.slug}`} target="_blank" rel="noreferrer" style={{ color: 'var(--org)' }}>{p.title} ↗</a>
          <span style={{ fontSize: 11, color: 'var(--fg3)' }}>{p.published_at ? new Date(p.published_at).toLocaleDateString('vi-VN') : ''}</span>
        </div>
      ))}
    </div>
  );
}
