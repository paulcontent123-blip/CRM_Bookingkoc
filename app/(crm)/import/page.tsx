'use client';

import Papa from 'papaparse';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { normalizePlatformUrl } from '@/lib/format';
import { send } from '@/lib/api-client';

const SHEETS = [
  { name: 'EVENT SHISEIDO' },
  { name: 'CGV Film Review 2026', count: 125 },
  { name: 'Mỹ phẩm Seeding 2026', count: 91 },
  { name: 'Mỹ phẩm Freecast Affiliate 2026', count: 63 },
  { name: 'ATG x VEA Foreign KOC', count: 7 },
  { name: 'BBNT Phase 3 – SIAM TM', count: 11 },
];

const digits = (v?: string) => parseInt((v || '').replace(/[^0-9]/g, '')) || null;

export default function ImportPage() {
  const { kocChanged, toast } = useCrm();
  const [url, setUrl] = useState('');
  const [result, setResult] = useState<{ text: string; color: string } | null>(null);

  async function sync() {
    const source = url.trim();
    if (!source) return toast('⚠️ Nhập URL Google Sheets', 'red');
    setResult({ text: '⏳ Đang tải...', color: 'var(--fg2)' });
    try {
      const resp = await fetch(source);
      if (!resp.ok) throw new Error('Không tải được sheet. Kiểm tra quyền công khai.');
      const { data } = Papa.parse<Record<string, string>>(await resp.text(), { header: true, skipEmptyLines: true });
      const rows = data.flatMap((row) => {
        const link = normalizePlatformUrl(row['Link TikTok'] || row['LINK KOC'] || row['Platform'] || '');
        if (!link) return [];
        return [{
          name: (row['Tên'] || row['TÊN'] || row['name'] || '').trim() || 'KOC Import',
          platform_link: link,
          platform_type: link.includes('instagram') ? 'instagram' : link.includes('threads') ? 'threads' : 'tiktok',
          followers: digits(row['Followers'] || row['FOLLOWERS']),
          cast_tt: digits(row['Cast TT'] || row['GIÁ CAST/VID']),
        }];
      });
      const { added } = await send<{ added: number }>('POST', '/import/sheet', { source, rows });
      kocChanged();
      setResult({ text: `✅ Thêm ${added} KOC mới từ sheet (${data.length} dòng)`, color: 'var(--green)' });
    } catch (e) {
      setResult({ text: `❌ ${e instanceof Error ? e.message : 'Lỗi không xác định'}`, color: 'var(--red)' });
    }
  }

  const card = { background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 10 };

  return (
    <>
      <div className="page-header">
        <h1>Đồng bộ Google Drive</h1>
        <p>Sync danh sách KOC từ Google Sheets và tài liệu Drive</p>
      </div>
      <div style={{ padding: '0 24px 24px' }}>
        <div style={{ ...card, borderRadius: 12, padding: 18, marginBottom: 16 }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>Thêm Sheet mới để sync</div>
          <div style={{ fontSize: 12, color: 'var(--fg2)', marginBottom: 12 }}>Paste link Google Sheets (định dạng CSV export)</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/..." style={{ flex: 1 }} />
            <button className="btn btn-primary" onClick={sync}>☁️ Sync</button>
          </div>
          {result && <div style={{ marginTop: 10, fontSize: 13, color: result.color }}>{result.text}</div>}
        </div>
        <div style={{ fontWeight: 700, marginBottom: 10, fontSize: 13 }}>Sheets đã sync ({SHEETS.length})</div>
        {SHEETS.map((s) => (
          <div key={s.name} style={{ ...card, padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</div>
              {s.count && <div style={{ fontSize: 12, color: 'var(--fg2)' }}>{s.count} KOC đã import</div>}
            </div>
            <span className="badge badge-active">✓ Synced</span>
          </div>
        ))}
      </div>
    </>
  );
}
