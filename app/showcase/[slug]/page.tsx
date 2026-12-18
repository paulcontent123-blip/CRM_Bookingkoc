import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fmtFollowers, shortLink } from '@/lib/format';
import { publishedShowcase } from '@/lib/server/repos/showcases';
import { totalOf } from '@/lib/showcase';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await publishedShowcase((await params).slug);
  if (!p) return {};
  return { title: `${p.title} — VEA Group Showcase`, description: p.summary?.slice(0, 160), openGraph: p.cover_url ? { images: [p.cover_url] } : undefined };
}

const card = { background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 };

export default async function ShowcasePost({ params }: Props) {
  const p = await publishedShowcase((await params).slug);
  if (!p) notFound();
  const stats = ([['Video', p.items.length], ['Lượt xem', totalOf(p.items, 'views')], ['Lượt thích', totalOf(p.items, 'likes')], ['Bình luận', totalOf(p.items, 'comments')]] as const).filter(([, v]) => v > 0);
  return (
    <article>
      {p.brand && <div style={{ color: 'var(--org)', fontWeight: 700, textTransform: 'uppercase', fontSize: 12 }}>{p.brand}</div>}
      <h1 style={{ fontSize: 30, margin: '6px 0 16px' }}>{p.title}</h1>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {p.cover_url && <img src={p.cover_url} alt={p.title} referrerPolicy="no-referrer" style={{ width: '100%', maxHeight: 420, objectFit: 'cover', borderRadius: 14, marginBottom: 18 }} />}
      {p.summary && <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, fontSize: 15, marginBottom: 20 }}>{p.summary}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12, marginBottom: 24 }}>
        {stats.map(([label, v]) => <div key={label} style={{ ...card, textAlign: 'center' }}><div style={{ fontSize: 24, fontWeight: 800, color: 'var(--org)' }}>{fmtFollowers(v)}</div><div style={{ fontSize: 12, color: 'var(--fg3)' }}>{label}</div></div>)}
      </div>
      <h2 style={{ fontSize: 18, marginBottom: 12 }}>Video đã lên sóng</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 12 }}>
        {p.items.map((i, n) => (
          <div key={n} style={card}>
            <div style={{ fontWeight: 700 }}>{i.profile_url ? <a href={i.profile_url} target="_blank" rel="noreferrer nofollow">{i.name} ↗</a> : i.name}</div>
            <a href={i.video_url} target="_blank" rel="noreferrer nofollow" style={{ display: 'block', fontSize: 13, margin: '8px 0', overflowWrap: 'anywhere' }}>▶ {shortLink(i.video_url)}</a>
            <div style={{ fontSize: 12, color: 'var(--fg3)' }}>{[i.views && `${fmtFollowers(i.views)} view`, i.likes && `${fmtFollowers(i.likes)} thích`, i.comments && `${fmtFollowers(i.comments)} bình luận`].filter(Boolean).join(' · ')}</div>
          </div>
        ))}
      </div>
    </article>
  );
}
