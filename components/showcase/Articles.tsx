'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import { errorText, send } from '@/lib/api-client';
import { useApi } from '@/lib/use-api';

interface Article { id: string; title: string; link: string; excerpt: string | null; cover_url: string | null; published_at: string | null; koc_keys: string[] }

const day = (d: string | null) => (d ? new Date(d).toLocaleDateString('vi-VN') : '');

function ArticleModal({ id }: { id: string }) {
  const { data, error } = useApi<Article & { content_html: string }>(`/articles/${id}`);
  return (
    <Modal title={data?.title || 'Bài viết'} footer={data && <a className="btn btn-ghost btn-sm" href={data.link} target="_blank" rel="noreferrer">Mở bài gốc ↗</a>}>
      {!data ? error || '⏳ Đang tải...' : (
        // sandbox không có allow-scripts: nội dung lấy từ web ngoài không chạy được mã trong CRM.
        <iframe
          title={data.title}
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          style={{ width: '100%', height: '65vh', border: 0, borderRadius: 8, background: '#fff' }}
          srcDoc={`<!doctype html><meta charset="utf-8"><base target="_blank"><style>body{font:15px/1.7 system-ui,sans-serif;color:#1f2937;margin:16px}img,video,table{max-width:100%;height:auto}</style>${data.content_html}`}
        />
      )}
    </Modal>
  );
}

function List({ articles }: { articles: Article[] }) {
  const { openModal } = useCrm();
  return (
    <>
      {articles.map((a) => (
        <div key={a.id} className="info-row" style={{ gap: 10, cursor: 'pointer', alignItems: 'center' }} onClick={() => openModal(<ArticleModal key={a.id} id={a.id} />)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {a.cover_url && <img src={a.cover_url} alt="" loading="lazy" style={{ width: 72, height: 48, objectFit: 'cover', borderRadius: 6 }} />}
          <span style={{ flex: 1, minWidth: 0 }}>
            <strong>{a.title}</strong><br />
            <small style={{ color: 'var(--fg3)' }}>{day(a.published_at)}{a.koc_keys.length ? ` · nhắc ${a.koc_keys.length} kênh TikTok` : ''}</small>
          </span>
        </div>
      ))}
    </>
  );
}

/** Kho bài viết ở trang Showcase (admin). */
export function ArticleLibrary() {
  const { toast } = useCrm();
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const { data, error } = useApi<Article[]>('/articles', version);

  async function sync() {
    setBusy(true);
    try {
      const r = await send<{ total: number; added: number }>('POST', '/articles', {});
      toast(`✅ Đã lấy ${r.total} bài, ${r.added} bài mới`, 'green');
      setVersion((v) => v + 1);
    } catch (e) {
      toast(errorText(e), 'red');
    }
    setBusy(false);
  }

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
        <h2 style={{ fontSize: 16 }}>📰 Bài viết từ bookingkoc.com.vn{data ? ` (${data.length})` : ''}</h2>
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={sync}>{busy ? '⏳ Đang lấy...' : '⬇️ Lấy bài mới'}</button>
      </div>
      {error && <p style={{ color: 'var(--red)', fontSize: 13 }}>{error}</p>}
      {data && !data.length && <p style={{ color: 'var(--fg3)', fontSize: 13 }}>Chưa có bài nào, bấm &quot;Lấy bài mới&quot;.</p>}
      {data && <List articles={data} />}
    </div>
  );
}

/** Bài viết có nhắc tới KOC; không có bài thì không hiện gì. */
export function KocArticles({ id }: { id: string }) {
  const { data } = useApi<Article[]>(`/articles?koc_id=${id}`);
  if (!data?.length) return null;
  return (
    <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '6px 12px', marginBottom: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--fg3)', padding: '4px 0 6px' }}>📰 Bài viết có nhắc tới ({data.length})</div>
      <List articles={data} />
    </div>
  );
}
