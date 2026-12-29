'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { api, errorText, send } from '@/lib/api-client';
import { useApi } from '@/lib/use-api';
import SyncAllSheets from './SyncAllSheets';

interface Sheet { id: string; url: string; label: string; last_checked: string | null; last_result: { add?: number; update?: number; error?: string } | null }

/** Sheet đã lưu: máy chủ kiểm tra mỗi sáng và chỉ báo số thay đổi để bạn duyệt. */
export default function SavedSheets({ url }: { url: string }) {
  const { toast } = useCrm();
  const [version, setVersion] = useState(0);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const { data } = useApi<Sheet[]>('/import/saved', version);

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try { await fn(); toast(ok, 'green'); setVersion((v) => v + 1); setLabel(''); } catch (e) { toast(errorText(e), 'red'); }
    setBusy(false);
  }

  return (
    <div style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
      <div style={{ fontWeight: 700, marginBottom: 4 }}>⏰ Sheet theo dõi hằng ngày</div>
      <p style={{ fontSize: 12, color: 'var(--fg2)', marginBottom: 10 }}>Mỗi sáng (khoảng 7 giờ) hệ thống đọc lại và báo ở Dashboard nếu có thay đổi. Không tự ghi vào KOC: bạn bấm "Xem trước tất cả" rồi đồng bộ.</p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Tên gợi nhớ cho link đang dán ở trên" style={{ flex: 1 }} />
        <button className="btn btn-ghost btn-sm" disabled={busy || !url || !label.trim()} onClick={() => run(() => send('POST', '/import/saved', { url, label: label.trim() }), '✅ Đã lưu sheet')}>💾 Lưu để theo dõi</button>
      </div>
      {!!data?.length && <SyncAllSheets sheets={data} />}
      {data?.map((s) => (
        <div key={s.id} className="info-row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <span style={{ flex: 1, minWidth: 180 }}>
            <a href={s.url} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>{s.label}</a><br />
            <small style={{ color: s.last_result?.error ? 'var(--red)' : 'var(--fg3)' }}>
              {s.last_result?.error || `${s.last_result?.add ?? 0} KOC mới, ${s.last_result?.update ?? 0} cần cập nhật`}
              {s.last_checked && ` · ${new Date(s.last_checked).toLocaleString('vi-VN')}`}
            </small>
          </span>
          <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => window.confirm(`Ngừng theo dõi "${s.label}"?`) && run(() => api(`/import/saved/${s.id}`, { method: 'DELETE' }), 'Đã bỏ theo dõi')}>✕</button>
        </div>
      ))}
    </div>
  );
}
