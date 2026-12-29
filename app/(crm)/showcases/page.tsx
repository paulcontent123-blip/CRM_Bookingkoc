'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { ArticleLibrary } from '@/components/showcase/Articles';
import ShowcaseEditModal from '@/components/showcase/ShowcaseEditModal';
import { errorText, send } from '@/lib/api-client';
import type { Showcase } from '@/lib/showcase';
import { useApi } from '@/lib/use-api';

export default function ShowcasesPage() {
  const { openModal, toast, campaigns } = useCrm();
  const [version, setVersion] = useState(0);
  const [campaignId, setCampaignId] = useState('');
  const list = useApi<Showcase[]>('/showcases', version);
  const reload = () => setVersion((v) => v + 1);
  const edit = (p: Showcase) => openModal(<ShowcaseEditModal key={`${p.id}-${version}`} post={p} onSaved={reload} />);

  async function create() {
    if (!campaignId) return toast('⚠️ Chọn campaign', 'red');
    try {
      const { existed } = await send<{ existed: boolean }>('POST', '/showcases', { campaign_id: campaignId });
      toast(existed ? 'Campaign này đã có bài' : '✅ Đã tạo bản nháp', 'green');
      reload();
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  async function remove(p: Showcase) {
    if (!window.confirm(`Xóa bài "${p.title}"? Bài cũng biến mất khỏi web.`)) return;
    try {
      await send('DELETE', `/showcases/${p.id}`);
      toast('🗑️ Đã xóa bài', 'green');
      reload();
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  return (
    <>
      <div className="page-header"><h1>Showcase</h1><p>Bài giới thiệu campaign trên <a href="/showcase" target="_blank" rel="noreferrer">website công khai ↗</a></p></div>
      <div className="filter-bar">
        <select aria-label="Campaign" style={{ maxWidth: 320 }} value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
          <option value="">— Chọn campaign</option>
          {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="btn btn-primary btn-sm" onClick={create}>+ Tạo bài</button>
      </div>
      <div className="table-wrap" style={{ padding: '0 24px' }}>
        {list.error && <p style={{ color: 'var(--red)' }}>{list.error}</p>}
        {list.data && !list.data.length && <p style={{ color: 'var(--fg3)' }}>Chưa có bài nào.</p>}
        {!!list.data?.length && (
          <table>
            <thead><tr><th>Tiêu đề</th><th>Brand</th><th>Video</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {list.data.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.title}</td>
                  <td>{p.brand || '—'}</td>
                  <td>{p.items.length}</td>
                  <td>{p.published ? <a href={`/showcase/${p.slug}`} target="_blank" rel="noreferrer">✅ Đã đăng ↗</a> : '📝 Bản nháp'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn btn-ghost btn-xs" onClick={() => edit(p)}>✏️ Sửa</button>{' '}
                    <button className="btn btn-ghost btn-xs" title="Xóa bài" onClick={() => remove(p)}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <ArticleLibrary />
    </>
  );
}
