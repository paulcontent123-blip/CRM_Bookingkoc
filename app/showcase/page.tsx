import Link from 'next/link';
import { fmtFollowers } from '@/lib/format';
import { publishedShowcases } from '@/lib/server/repos/showcases';
import { totalOf } from '@/lib/showcase';

export const dynamic = 'force-dynamic';

export default async function ShowcaseHome() {
  const posts = await publishedShowcases();
  return (
    <>
      <h1 style={{ fontSize: 28, marginBottom: 20 }}>Chiến dịch đã triển khai</h1>
      {!posts.length && <p style={{ color: 'var(--fg3)' }}>Chưa có bài nào.</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 18 }}>
        {posts.map((p) => (
          <Link key={p.id} href={`/showcase/${p.slug}`} style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', color: 'var(--fg)' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.cover_url ? <img src={p.cover_url} alt="" referrerPolicy="no-referrer" style={{ width: '100%', height: 170, objectFit: 'cover', display: 'block' }} />
              : <div style={{ height: 170, background: 'linear-gradient(135deg,var(--org),var(--org-dark))', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 24, padding: 16, textAlign: 'center' }}>{p.brand || p.title}</div>}
            <div style={{ padding: 14 }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{p.title}</div>
              <div style={{ fontSize: 12, color: 'var(--fg3)', marginTop: 4 }}>{[p.brand, `${p.items.length} video`, totalOf(p.items, 'views') > 0 && `${fmtFollowers(totalOf(p.items, 'views'))} view`].filter(Boolean).join(' · ')}</div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
