'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { api, errorText, send } from '@/lib/api-client';
import type { Koc } from '@/lib/types';

interface Found { id: string; name: string; link: string | null }
interface Item { key: number; file: File; found: Found[]; koc: Found | null; state: 'wait' | 'done' | 'error'; error?: string }

const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', pdf: 'application/pdf' };

/** Chọn nhiều ảnh CCCD một lượt; hệ thống ghép theo tên file, admin kiểm tra rồi mới tải lên. */
export default function CccdUpload() {
  const { kocChanged, toast } = useCrm();
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState('');
  const patch = (key: number, p: Partial<Item>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)));
  const ready = items.filter((i) => i.koc && i.state !== 'done');

  async function choose(list: File[]) {
    setItems([]);
    if (!list.length) return;
    if (list.length > 500) return toast('⚠️ Mỗi lần tối đa 500 ảnh', 'red');
    setBusy('Đang ghép ảnh với KOC...');
    try {
      const matched = await send<{ found: Found[] }[]>('POST', '/identity-files/match', { files: list.map((f) => f.name) });
      setItems(list.map((file, key) => ({ key, file, found: matched[key].found, koc: matched[key].found.length === 1 ? matched[key].found[0] : null, state: 'wait' })));
    } catch (e) {
      toast(errorText(e), 'red');
    }
    setBusy('');
  }

  async function upload() {
    if (!window.confirm(`Tải ${ready.length} ảnh CCCD lên đúng KOC như đang hiển thị?`)) return;
    let ok = 0;
    for (const [n, item] of ready.entries()) {
      setBusy(`Đang tải lên ${n + 1}/${ready.length}`);
      try {
        const type = MIME[item.file.name.split('.').pop()?.toLowerCase() || ''] || item.file.type;
        const sign = await send<{ path: string; signedUrl: string }>('POST', '/identity-files/sign', { file_name: item.file.name });
        const body = new FormData();
        body.append('cacheControl', '0');
        body.append('', new File([item.file], 'file', { type }));
        const up = await fetch(sign.signedUrl, { method: 'PUT', body });
        if (!up.ok) throw new Error('Tải file thất bại (ảnh tối đa 10 MB).');
        await send('POST', '/identity-files', { koc_id: item.koc!.id, storage_path: sign.path, file_name: item.file.name });
        patch(item.key, { state: 'done' });
        ok++;
      } catch (e) {
        patch(item.key, { state: 'error', error: errorText(e) });
      }
    }
    setBusy('');
    kocChanged();
    toast(`Đã tải lên ${ok}/${ready.length} ảnh`, ok === ready.length ? 'green' : 'red');
  }

  return (
    <div style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18, marginTop: 16 }}>
      <div style={{ fontWeight: 700, marginBottom: 4 }}>🪪 Đẩy ảnh CCCD hàng loạt</div>
      <p style={{ fontSize: 12, color: 'var(--fg2)', marginBottom: 10 }}>
        Đặt tên file theo số CCCD, SĐT, tài khoản TikTok hoặc họ tên, có thể thêm &quot;_truoc&quot;, &quot;_sau&quot;. Ảnh được lưu riêng, chỉ admin xem được.
      </p>
      <input type="file" multiple accept=".jpg,.jpeg,.png,.heic,.heif,.pdf" disabled={!!busy} onChange={(e) => choose([...(e.target.files || [])])} />
      {busy && <p style={{ fontSize: 13, marginTop: 8 }}>⏳ {busy}</p>}
      {items.length > 0 && (
        <>
          <p style={{ fontSize: 13, margin: '10px 0 6px' }}>
            {items.length} ảnh: <strong style={{ color: 'var(--green)' }}>{items.filter((i) => i.koc).length} đã ghép</strong>, {items.filter((i) => !i.koc).length} cần chọn KOC (ảnh chưa chọn sẽ không tải lên).
          </p>
          <div style={{ maxHeight: 360, overflow: 'auto', marginBottom: 10 }}>
            {items.map((i) => <Line key={i.key} item={i} onPick={(koc) => patch(i.key, { koc })} locked={!!busy || i.state === 'done'} />)}
          </div>
          <button className="btn btn-primary btn-sm" disabled={!!busy || !ready.length} onClick={upload}>⬆️ Tải lên {ready.length} ảnh</button>
        </>
      )}
    </div>
  );
}

function Line({ item, onPick, locked }: { item: Item; onPick: (k: Found | null) => void; locked: boolean }) {
  const [search, setSearch] = useState('');
  const [found, setFound] = useState<Found[]>(item.found);

  async function find(q: string) {
    setSearch(q);
    if (q.trim().length < 2) return setFound(item.found);
    const r = await api<{ rows: Koc[] }>(`/koc?search=${encodeURIComponent(q.trim())}`).catch(() => ({ rows: [] as Koc[] }));
    setFound(r.rows.slice(0, 6).map((k) => ({ id: k.id, name: k.name, link: k.platform_link ?? null })));
  }

  return (
    <div style={{ padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ flex: 1, minWidth: 140, overflowWrap: 'anywhere' }}>{item.state === 'done' ? '✅ ' : item.state === 'error' ? '❌ ' : ''}{item.file.name}</span>
        {item.koc ? (
          <>
            <span>→ <strong>{item.koc.name}</strong> <small style={{ color: 'var(--fg3)' }}>{item.koc.link}</small></span>
            {!locked && <button className="btn btn-ghost btn-xs" onClick={() => onPick(null)}>Đổi</button>}
          </>
        ) : (
          <input value={search} disabled={locked} onChange={(e) => find(e.target.value)} placeholder="Tìm KOC..." style={{ width: 200 }} />
        )}
      </div>
      {!item.koc && found.map((k) => <div key={k.id} className="info-row" style={{ cursor: 'pointer' }} onClick={() => onPick(k)}><span>{k.name}</span><small style={{ color: 'var(--fg3)' }}>{k.link}</small></div>)}
      {item.error && <div style={{ color: 'var(--red)' }}>{item.error}</div>}
    </div>
  );
}
