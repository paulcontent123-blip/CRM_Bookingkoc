'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send } from '@/lib/api-client';
import { parseFollowers } from '@/lib/format';

interface Result { added: number; existed: string[]; notFound: string[]; ambiguous: string[] }

export default function BulkAdd({ campaignId, onDone }: { campaignId: string; onDone: () => void }) {
  const { toast } = useCrm();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  // Mỗi dòng: tên hoặc link, sau đó (tùy chọn) cast, cách nhau bằng tab (dán từ Excel) hoặc dấu ;
  const rows = text.split('\n').map((line) => {
    const [key = '', cast = ''] = line.split(/\t|;/);
    return { key: key.trim(), cast: cast.trim() ? parseFollowers(cast.trim()) || null : null };
  }).filter((r) => r.key);

  async function save() {
    setBusy(true);
    try {
      const r = await send<Result>('POST', `/campaigns/${campaignId}/bulk`, { rows });
      setResult(r);
      toast(`✅ Đã thêm ${r.added} KOC`, 'green');
      setText('');
      onDone();
    } catch (e) {
      toast(errorText(e), 'red');
    }
    setBusy(false);
  }

  const issue = (label: string, list: string[]) => list.length > 0 && <div style={{ color: 'var(--amber)' }}>{label} ({list.length}): {list.join(', ')}</div>;
  return (
    <details style={{ marginTop: 10 }}>
      <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 700 }}>📋 Dán danh sách từ Excel</summary>
      <p style={{ fontSize: 12, color: 'var(--fg3)', margin: '6px 0' }}>Mỗi dòng một KOC: link kênh hoặc đúng tên trong Database, cột thứ hai là cast (không bắt buộc). Tối đa 200 dòng.</p>
      <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={'https://www.tiktok.com/@...\t2000000'} />
      <button className="btn btn-primary btn-sm" style={{ marginTop: 6 }} disabled={busy || !rows.length || rows.length > 200} onClick={save}>Thêm {rows.length} KOC</button>
      {result && (
        <div style={{ fontSize: 12, marginTop: 8, overflowWrap: 'anywhere' }}>
          Đã thêm {result.added}.
          {issue('Đã có sẵn', result.existed)}{issue('Không tìm thấy', result.notFound)}{issue('Trùng nhiều KOC, hãy dùng link', result.ambiguous)}
        </div>
      )}
    </details>
  );
}
