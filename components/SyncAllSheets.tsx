'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send } from '@/lib/api-client';

interface Result {
  add: number; update: number; conflicts: { name: string }[]; publicSheet: boolean;
  changes: { id: string; name: string; fields: { label: string; old: string | number | null; new: string | number }[] }[];
  preview: { name: string; platform_link: string }[];
}
interface Row { id: string; label: string; result?: Result; error?: string }

const show = (v: string | number | null) => (v === null || v === '' ? '—' : typeof v === 'number' ? v.toLocaleString('vi-VN') : v);

/** Chạy lần lượt từng sheet đã lưu: mỗi sheet một yêu cầu nên không bị quá giờ máy chủ. */
export default function SyncAllSheets({ sheets }: { sheets: { id: string; url: string; label: string }[] }) {
  const { kocChanged, toast } = useCrm();
  const [rows, setRows] = useState<Row[]>([]);
  const [applied, setApplied] = useState(false);
  const [busy, setBusy] = useState('');

  async function run(apply: boolean) {
    if (apply && !window.confirm(`Đồng bộ ${sheets.length} sheet vào database? KOC mới được thêm, KOC đã có được cập nhật theo sheet.`)) return;
    setRows([]);
    setApplied(apply);
    const done: Row[] = [];
    for (const [i, s] of sheets.entries()) {
      setBusy(`⏳ ${i + 1}/${sheets.length}: ${s.label}`);
      try {
        done.push({ id: s.id, label: s.label, result: await send<Result>('POST', '/import/sheet', { url: s.url, apply, update_existing: true }) });
      } catch (e) {
        done.push({ id: s.id, label: s.label, error: errorText(e) });
      }
      setRows([...done]);
    }
    setBusy('');
    if (apply) {
      kocChanged();
      toast(done.some((r) => r.error) ? '⚠️ Một số sheet bị lỗi, xem danh sách bên dưới' : '✅ Đã đồng bộ tất cả sheet', done.some((r) => r.error) ? 'red' : 'green');
    }
  }

  const changed = !applied && rows.some((r) => r.result && (r.result.add || r.result.update));
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
        <button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => run(false)}>🔍 Xem trước tất cả ({sheets.length})</button>
        {changed && <button className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => run(true)}>✅ Đồng bộ tất cả</button>}
        {busy && <span style={{ fontSize: 12, color: 'var(--fg2)' }}>{busy}</span>}
      </div>
      {rows.length > 1 && !applied && <p style={{ fontSize: 12, color: 'var(--fg3)', marginBottom: 8 }}>Sheet được ghi theo thứ tự trong danh sách, sheet sau đè sheet trước. KOC có ở nhiều sheet có thể được đếm nhiều lần ở bản xem trước, khi ghi vẫn chỉ tạo một.</p>}
      {rows.map(({ id, label, result: r, error }) => (
        <details key={id} style={{ fontSize: 12, marginBottom: 6 }}>
          <summary style={{ cursor: 'pointer', color: error ? 'var(--red)' : undefined }}>
            <strong>{label}</strong>: {error || `${r!.add} KOC mới, ${r!.update} ${applied ? 'đã cập nhật' : 'sẽ cập nhật'}${r!.conflicts.length ? `, ${r!.conflicts.length} link trùng không ghi` : ''}${r!.publicSheet ? ' · chỉ đọc một tab công khai' : ''}`}
          </summary>
          {r && (
            <div style={{ maxHeight: 260, overflow: 'auto', padding: '6px 12px', color: 'var(--fg2)', overflowWrap: 'anywhere' }}>
              {r.preview.map((k) => <div key={k.platform_link}>Mới: <strong>{k.name}</strong> · {k.platform_link}</div>)}
              {r.changes.map((c) => (
                <div key={c.id} style={{ marginTop: 6 }}>
                  <strong>{c.name}</strong>
                  {c.fields.map((f, i) => <div key={i}>{f.label}: {show(f.old)} → {show(f.new)}</div>)}
                </div>
              ))}
              {r.conflicts.length > 0 && <div style={{ color: 'var(--red)', marginTop: 6 }}>Trùng link: {r.conflicts.map((c) => c.name).join(', ')}</div>}
            </div>
          )}
        </details>
      ))}
    </div>
  );
}
