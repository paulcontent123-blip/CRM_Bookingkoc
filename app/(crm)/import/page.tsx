'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send } from '@/lib/api-client';
import { fmtFollowers, fmtMoney } from '@/lib/format';

interface Result { total: number; add: number; already: number; repeated: number; noLink: number; preview: { name: string; platform_link: string; followers: number | null; cast_tt: number | null }[] }

export default function ImportPage() {
  const { kocChanged, toast } = useCrm();
  const [url, setUrl] = useState('');
  const [preview, setPreview] = useState<Result | null>(null);
  const [message, setMessage] = useState<{ text: string; color: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(apply: boolean) {
    if (!url.trim()) return toast('⚠️ Nhập link Google Sheets', 'red');
    if (apply && !window.confirm(`Thêm ${preview!.add} KOC mới vào hệ thống?`)) return;
    setBusy(true);
    setMessage({ text: '⏳ Đang đọc sheet...', color: 'var(--fg2)' });
    try {
      const r = await send<Result>('POST', '/import/sheet', { url: url.trim(), apply });
      if (apply) {
        kocChanged();
        setPreview(null);
        setMessage({ text: `✅ Đã thêm ${r.add} KOC mới`, color: 'var(--green)' });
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
        <h1>Nhập KOC từ Google Sheets</h1>
        <p>Thêm hàng loạt KOC mới. KOC đã có trong hệ thống được giữ nguyên.</p>
      </div>
      <div style={{ padding: '0 24px 24px' }}>
        <div style={card}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>Link Google Sheets</div>
          <div style={{ fontSize: 12, color: 'var(--fg2)', marginBottom: 12 }}>
            Dòng đầu là tên cột: <strong>Tên · Link TikTok · Followers · Cast TT</strong>. Sheet cần mở quyền &quot;Bất kỳ ai có đường liên kết&quot; (Người xem).
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={url} onChange={(e) => { setUrl(e.target.value); setPreview(null); setMessage(null); }} placeholder="https://docs.google.com/spreadsheets/d/..." style={{ flex: 1 }} />
            <button className="btn btn-primary" disabled={busy} onClick={() => run(false)}>🔍 Xem trước</button>
          </div>
          <div style={{ marginTop: 12, background: 'var(--amber-bg)', border: '1px solid var(--amber)', borderRadius: 8, padding: '10px 12px', fontSize: 12, lineHeight: 1.7 }}>
            <strong>⚠️ Lưu ý để tránh lỗi:</strong>
            <div>• <strong>Link đúng:</strong> copy nguyên link trên thanh địa chỉ khi đang mở sheet, dạng <code style={{ overflowWrap: 'anywhere' }}>https://docs.google.com/spreadsheets/d/<em>mã-sheet</em>/edit#gid=0</code></div>
            <div>• <strong>Link sai:</strong> link thư mục hoặc file Drive (drive.google.com/...), file Excel (.xlsx) tải lên chưa chuyển sang Google Sheets, link &quot;Xuất bản lên web&quot; (có /d/e/).</div>
            <div>• <strong>Quyền chia sẻ:</strong> bấm Chia sẻ → Quyền truy cập chung → &quot;Bất kỳ ai có đường liên kết&quot; → Người xem.</div>
            <div>• <strong>Tên cột</strong> phải nằm ở dòng 1, bắt buộc có cột &quot;Link TikTok&quot;. Sheet có nhiều tab thì mở đúng tab cần nhập rồi mới copy link.</div>
          </div>
          {message && <div style={{ marginTop: 10, fontSize: 13, color: message.color }}>{message.text}</div>}
        </div>

        {preview && (
          <div style={card}>
            <p style={{ fontSize: 13, marginBottom: 10 }}>
              Đọc được <strong>{preview.total}</strong> dòng: <strong style={{ color: 'var(--green)' }}>{preview.add} KOC mới</strong>, {preview.already} đã có trong hệ thống, {preview.repeated} lặp trong sheet, {preview.noLink} không có link hợp lệ.
            </p>
            {preview.add > 0 && (
              <>
                <div style={{ maxHeight: '45vh', overflow: 'auto', marginBottom: 12 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead><tr>{['Tên', 'Link', 'Followers', 'Cast TT'].map((h) => <th key={h} style={{ ...cell, position: 'sticky', top: 0, background: 'var(--bg-alt)' }}>{h}</th>)}</tr></thead>
                    <tbody>
                      {preview.preview.map((r) => (
                        <tr key={r.platform_link}><td style={cell}>{r.name}</td><td style={{ ...cell, overflowWrap: 'anywhere' }}>{r.platform_link}</td><td style={cell}>{fmtFollowers(r.followers) || '—'}</td><td style={cell}>{fmtMoney(r.cast_tt) || '—'}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button className="btn btn-primary" disabled={busy} onClick={() => run(true)}>✅ Thêm {preview.add} KOC</button>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
