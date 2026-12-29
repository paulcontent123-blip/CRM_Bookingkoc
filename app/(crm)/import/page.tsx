'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send } from '@/lib/api-client';
import CampaignSync from '@/components/CampaignSync';
import CccdUpload from '@/components/CccdUpload';
import SavedSheets from '@/components/SavedSheets';
import { fmtFollowers, fmtMoney } from '@/lib/format';

interface Change { id: string; name: string; fields: { label: string; old: string | number | null; new: string | number }[] }
interface Result { newColumns: string[]; tabs: string[]; publicSheet: boolean; update: number; changes: Change[]; conflicts: { name: string; link: string }[]; total: number; add: number; already: number; repeated: number; noLink: number; preview: { name: string; platform_link: string; followers: number | null; cast_tt: number | null; cast_hd: number | null }[] }

const show = (v: string | number | null) => (v === null || v === '' ? '—' : typeof v === 'number' ? v.toLocaleString('vi-VN') : v);

export default function ImportPage() {
  const { kocChanged, toast } = useCrm();
  const [url, setUrl] = useState('');
  const [preview, setPreview] = useState<Result | null>(null);
  const [message, setMessage] = useState<{ text: string; color: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [updateOld, setUpdateOld] = useState(true);

  async function run(apply: boolean) {
    if (!url.trim()) return toast('⚠️ Nhập link Google Sheets', 'red');
    if (apply && !window.confirm(`Thêm ${preview!.add} KOC mới${updateOld ? ` và cập nhật ${preview!.update} KOC đã có` : ''}?`)) return;
    setBusy(true);
    setMessage({ text: '⏳ Đang đọc sheet...', color: 'var(--fg2)' });
    try {
      const r = await send<Result>('POST', '/import/sheet', { url: url.trim(), apply, update_existing: updateOld });
      if (apply) {
        kocChanged();
        setPreview(null);
        setMessage({ text: `✅ Đã thêm ${r.add} KOC mới${updateOld ? `, cập nhật ${r.update} KOC` : ''}`, color: 'var(--green)' });
      } else {
        setPreview(r);
        setMessage(null);
      }
    } catch (e) {
      setPreview(null);
      setMessage({ text: `❌ ${errorText(e)}`, color: 'var(--red)' });
    }
    setBusy(false);
  }

  const card = { background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18, marginBottom: 16 };
  const cell = { padding: '6px 10px', borderBottom: '1px solid var(--border)', fontSize: 12, textAlign: 'left' as const };

  return (
    <>
      <div className="page-header">
        <h1>Đồng bộ từ Google Sheets</h1>
        <p>So theo link: KOC mới được thêm, KOC đã có được cập nhật theo sheet sau khi bạn xem trước.</p>
      </div>
      <div style={{ padding: '0 24px 24px' }}>
        <div style={card}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>Link Google Sheets</div>
          <div style={{ fontSize: 12, color: 'var(--fg2)', marginBottom: 12 }}>
            Cần có cột <strong>Link</strong> trong 10 dòng đầu. Đọc được: Tên, Followers, Cast TT, Cast HĐ (cột chỉ ghi "Cast" được hiểu là Cast HĐ), SĐT, Email, Tài khoản ngân hàng, Họ và tên, Số CCCD, Ngày cấp, Nơi cấp, Địa chỉ, Ảnh CCCD, Chữ ký mẫu, GUQ. KOC trùng link được cập nhật theo sheet, ô trống giữ nguyên.
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={url} onChange={(e) => { setUrl(e.target.value); setPreview(null); setMessage(null); }} placeholder="https://docs.google.com/spreadsheets/d/..." style={{ flex: 1 }} />
            <button className="btn btn-primary" disabled={busy} onClick={() => run(false)}>🔍 Xem trước</button>
          </div>
          <div style={{ marginTop: 12, background: 'var(--amber-bg)', border: '1px solid var(--amber)', borderRadius: 8, padding: '10px 12px', fontSize: 12, lineHeight: 1.7 }}>
            <strong>⚠️ Lưu ý để tránh lỗi:</strong>
            <div>• <strong>Link đúng:</strong> copy nguyên link trên thanh địa chỉ khi đang mở sheet, dạng <code style={{ overflowWrap: 'anywhere' }}>https://docs.google.com/spreadsheets/d/<em>mã-sheet</em>/edit#gid=0</code></div>
            <div>• <strong>Link sai:</strong> link thư mục hoặc file Drive (drive.google.com/...), file Excel (.xlsx) tải lên chưa chuyển sang Google Sheets, link &quot;Xuất bản lên web&quot; (có /d/e/).</div>
            <div>• <strong>Quyền đọc:</strong> để sheet ở chế độ &quot;Hạn chế&quot; và chia sẻ (Người xem) cho email tài khoản dịch vụ Google của hệ thống. Sheet có CCCD hoặc số tài khoản không nên mở cho mọi người có link.</div>
            <div>• <strong>Nhiều tab:</strong> khi đã có tài khoản dịch vụ, tự gộp các tab &quot;Báo phí…&quot; và &quot;TRACKING&quot;, lệch nhau thì lấy theo &quot;TRACKING&quot;.</div>
          </div>
          {message && <div style={{ marginTop: 10, fontSize: 13, color: message.color }}>{message.text}</div>}
        </div>

        {preview && (
          <div style={card}>
            <p style={{ fontSize: 13, marginBottom: 10 }}>
              Đọc được <strong>{preview.total}</strong> dòng: <strong style={{ color: 'var(--green)' }}>{preview.add} KOC mới</strong>, {preview.already} đã có trong hệ thống, {preview.repeated} lặp trong sheet, {preview.noLink} không có link hợp lệ.
            </p>
            {(preview.tabs.length > 0 || preview.publicSheet) && (
              <p style={{ fontSize: 12, color: 'var(--fg2)', marginBottom: 10 }}>
                {preview.publicSheet
                  ? '⚠️ Chưa cấu hình tài khoản dịch vụ Google: chỉ đọc một tab của sheet công khai, ảnh CCCD chỉ lưu được tên file.'
                  : `Đã đọc tab: ${preview.tabs.join(', ')}`}
              </p>
            )}
            {preview.newColumns.length > 0 && <p style={{ fontSize: 12, color: 'var(--fg2)', marginBottom: 10 }}>Cột mới ngoài mẫu (lưu vào hồ sơ KOC, chỉ admin xem): <strong>{preview.newColumns.join(', ')}</strong></p>}
            {preview.conflicts.length > 0 && (
              <div style={{ marginBottom: 12, fontSize: 12, color: 'var(--red)' }}>
                {preview.conflicts.length} link đang trùng ở nhiều KOC nên không tự ghi, hãy gộp KOC trùng trước: {preview.conflicts.map((c) => c.name).join(', ')}
              </div>
            )}
            {preview.update > 0 && (
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 6 }}>
                  <input type="checkbox" style={{ width: 'auto' }} checked={updateOld} onChange={(e) => setUpdateOld(e.target.checked)} />
                  Cập nhật theo sheet cho <strong>{preview.update}</strong> KOC đã có
                </label>
                <div style={{ maxHeight: 300, overflow: 'auto' }}>
                  {preview.changes.map((c) => (
                    <div key={c.id} style={{ ...cell, color: 'var(--fg2)', overflowWrap: 'anywhere' }}>
                      <strong>{c.name}</strong>
                      {c.fields.map((f, i) => <div key={i}>{f.label}: {show(f.old)} → {show(f.new)}</div>)}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {preview.add > 0 && (
              <>
                <div style={{ maxHeight: '45vh', overflow: 'auto', marginBottom: 12 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead><tr>{['Tên', 'Link', 'Followers', 'Cast TT', 'Cast HĐ'].map((h) => <th key={h} style={{ ...cell, position: 'sticky', top: 0, background: 'var(--bg-alt)' }}>{h}</th>)}</tr></thead>
                    <tbody>
                      {preview.preview.map((r) => (
                        <tr key={r.platform_link}><td style={cell}>{r.name}</td><td style={{ ...cell, overflowWrap: 'anywhere' }}>{r.platform_link}</td><td style={cell}>{fmtFollowers(r.followers) || '—'}</td><td style={cell}>{fmtMoney(r.cast_tt) || '—'}</td><td style={cell}>{fmtMoney(r.cast_hd) || '—'}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {(preview.add > 0 || (updateOld && preview.update > 0)) && <button className="btn btn-primary" disabled={busy} onClick={() => run(true)}>✅ Lưu: {preview.add} KOC mới{updateOld ? `, ${preview.update} cập nhật` : ''}</button>}
          </div>
        )}
        <SavedSheets url={url.trim()} />
        <CampaignSync />
        <CccdUpload />
      </div>
    </>
  );
}
