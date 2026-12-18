'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import { errorText, send } from '@/lib/api-client';
import { fmtFollowers, shortLink } from '@/lib/format';
import type { Showcase } from '@/lib/showcase';

export default function ShowcaseEditModal({ post, onSaved }: { post: Showcase; onSaved: () => void }) {
  const { closeModal, toast } = useCrm();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: post.title, brand: post.brand || '', summary: post.summary || '', cover_url: post.cover_url || '' });
  const [items, setItems] = useState(post.items);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save(extra: Record<string, unknown> = {}, message = '✅ Đã lưu') {
    if (!form.title.trim()) return toast('⚠️ Nhập tiêu đề', 'red');
    const cover = form.cover_url.trim();
    if (cover && !/^https?:\/\//i.test(cover)) return toast('⚠️ Link ảnh bìa cần bắt đầu bằng https://', 'red');
    setBusy(true);
    try {
      await send('PATCH', `/showcases/${post.id}`, {
        title: form.title.trim(), brand: form.brand.trim() || null, summary: form.summary.trim() || null, cover_url: cover || null,
        ...(extra.refresh ? {} : { items }), ...extra,
      });
      toast(message, 'green');
      onSaved();
      closeModal();
    } catch (e) {
      toast(errorText(e), 'red');
      setBusy(false);
    }
  }

  return (
    <Modal title={'🌟 ' + post.title} footer={<>
      <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => save()}>💾 Lưu</button>
      {post.published
        ? <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => save({ published: false }, 'Đã gỡ bài khỏi web')}>Gỡ bài</button>
        : <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => save({ published: true }, '✅ Đã đăng lên web')}>Đăng lên web</button>}
    </>}>
      <div className="form-grid">
        <div className="form-group form-full"><label>Tiêu đề *</label><input value={form.title} onChange={set('title')} /></div>
        <div className="form-group"><label>Brand</label><input value={form.brand} onChange={set('brand')} /></div>
        <div className="form-group"><label>Link ảnh bìa</label><input value={form.cover_url} onChange={set('cover_url')} placeholder="https://..." /></div>
        <div className="form-group form-full"><label>Nội dung giới thiệu</label><textarea rows={5} value={form.summary} onChange={set('summary')} placeholder="Mục tiêu, cách triển khai, kết quả..." /></div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '14px 0 6px', fontWeight: 700, fontSize: 13 }}>
        <span>Video trong bài ({items.length})</span>
        <button className="btn btn-ghost btn-xs" disabled={busy} title="Lấy lại KOC, link và số liệu từ campaign" onClick={() => save({ refresh: true }, '✅ Đã lấy lại số liệu')}>↻ Lấy lại số liệu</button>
      </div>
      {!items.length && <div style={{ color: 'var(--fg3)', fontSize: 13 }}>Chưa có video. Vào campaign, bấm 📊 ở từng KOC, nhập link video rồi bấm &quot;Lấy lại số liệu&quot;.</div>}
      {items.map((i, n) => (
        <div key={n} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
          <div style={{ flex: 1, minWidth: 0 }}><strong>{i.name}</strong><div style={{ fontSize: 11, color: 'var(--fg3)', overflowWrap: 'anywhere' }}>{shortLink(i.video_url)}</div></div>
          <span>{fmtFollowers(i.views) || '—'} view</span>
          <button className="btn btn-ghost btn-xs" title="Bỏ khỏi bài" onClick={() => setItems((l) => l.filter((_, x) => x !== n))}>✕</button>
        </div>
      ))}
    </Modal>
  );
}
