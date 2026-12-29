'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send } from '@/lib/api-client';
import { fmtMoney } from '@/lib/format';
import { STAGES } from '@/lib/stages';
import { workLabel } from '@/lib/work';

interface Totals { cast: number | null; videos: number; rounds: number }

interface Result {
  campaignId: string | null; exists: boolean; isList: boolean; tabs: string[]; publicSheet: boolean;
  newColumns: string[]; newKoc: number; updatedKoc: number; add: number; kept: number; conflicts: { name: string }[];
  members: { key: string; name: string; price: number | null; videos: number; rounds: number; isNew: boolean }[];
  changed: { kocId: string; name: string; old: Totals; new: Totals }[];
}

const EMPTY = { url: '', name: '', brand: '', stage: 'agreed' };

export default function CampaignSync() {
  const { campaigns, reloadCampaigns, kocChanged, toast } = useCrm();
  const [form, setForm] = useState(EMPTY);
  const [result, setResult] = useState<Result | null>(null);
  const [done, setDone] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setResult(null);
    setError('');
    setDone(null);
  };

  async function run(apply: boolean) {
    if (!form.url.trim() || !form.name.trim()) return toast('⚠️ Nhập link sheet và tên campaign', 'red');
    if (apply && !window.confirm(`Đưa ${result!.add} KOC vào campaign "${form.name.trim()}"?`)) return;
    setBusy(true);
    setError('');
    try {
      const r = await send<Result>('POST', '/import/campaign', { ...form, apply });
      if (apply) {
        await reloadCampaigns();
        kocChanged();
        setDone({ id: r.campaignId!, name: form.name.trim() });
        setResult(null);
        setForm(EMPTY);
        toast('✅ Đã đồng bộ campaign', 'green');
      } else setResult(r);
    } catch (e) {
      setResult(null);
      setError(errorText(e));
    }
    setBusy(false);
  }

  const line = { fontSize: 12, color: 'var(--fg2)', padding: '3px 0' };
  return (
    <div style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18, marginTop: 16 }}>
      <div style={{ fontWeight: 700, marginBottom: 4 }}>🤝 Đồng bộ Campaign</div>
      <p style={{ fontSize: 12, color: 'var(--fg2)', marginBottom: 10 }}>
        Mỗi sheet là một campaign, tên cột giống sheet KOC. Có tab &quot;TRACKING&quot; thì chỉ người trong tab đó được đưa vào campaign. Giá trong campaign lấy Cast TT, không có thì lấy Cast HĐ. Mỗi dòng trong TRACKING là 1 video (hoặc theo cột &quot;Số video&quot;); mỗi tab TRACKING theo đợt (hoặc cột &quot;Đợt&quot;) là 1 đợt. Tiền cộng theo đợt, không tự nhân theo số video.
      </p>
      <div className="form-grid">
        <div className="form-group form-full"><label>Link Google Sheets *</label><input value={form.url} onChange={set('url')} placeholder="https://docs.google.com/spreadsheets/d/..." /></div>
        <div className="form-group"><label>Tên campaign *</label>
          <input value={form.name} onChange={set('name')} list="campaign-names" placeholder="Gõ tên mới hoặc chọn campaign đã có" />
          <datalist id="campaign-names">{campaigns.map((c) => <option key={c.id} value={c.name} />)}</datalist>
        </div>
        <div className="form-group"><label>Brand (khi tạo mới)</label><input value={form.brand} onChange={set('brand')} /></div>
        <div className="form-group"><label>Tiến độ của KOC mới vào campaign</label>
          <select value={form.stage} onChange={set('stage')}>{STAGES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select>
        </div>
      </div>
      <button className="btn btn-primary btn-sm" style={{ marginTop: 10 }} disabled={busy} onClick={() => run(false)}>{busy ? '⏳ Đang xử lý...' : '🔍 Xem trước campaign'}</button>
      {error && <p style={{ color: 'var(--red)', fontSize: 13, marginTop: 8 }}>❌ {error}</p>}
      {done && <p style={{ fontSize: 13, marginTop: 8 }}>✅ Đã đồng bộ. <Link href={`/campaigns/${done.id}`}>Mở campaign {done.name}</Link></p>}

      {result && (
        <div style={{ marginTop: 12 }}>
          <p style={{ fontSize: 13, marginBottom: 6 }}>
            {result.exists ? 'Campaign đã có' : 'Sẽ tạo campaign mới'}: <strong style={{ color: 'var(--green)' }}>thêm {result.add} KOC</strong> vào campaign, đổi giá hoặc số lượng {result.changed.length}, giữ nguyên {result.kept}.
            {' '}Trong database: {result.newKoc} KOC mới, {result.updatedKoc} KOC được cập nhật theo sheet.
          </p>
          <p style={line}>{result.publicSheet ? '⚠️ Chỉ đọc một tab của sheet công khai.' : result.tabs.length > 0 && `Đã đọc tab: ${result.tabs.join(', ')}`}</p>
          {result.newColumns.length > 0 && <p style={line}>Cột thêm (lưu vào hồ sơ KOC, chỉ admin xem): {result.newColumns.join(', ')}</p>}
          {result.isList && <p style={{ ...line, color: 'var(--amber)' }}>Campaign này đang được tick &quot;Chỉ là list&quot; nên không tính vào số campaign của KOC.</p>}
          {result.conflicts.length > 0 && <p style={{ ...line, color: 'var(--red)' }}>Link trùng ở nhiều KOC, không đưa vào: {result.conflicts.map((c) => c.name).join(', ')}</p>}
          <div style={{ maxHeight: 260, overflow: 'auto', marginBottom: 10 }}>
            {result.members.map((m) => <div key={m.key} style={line}>+ <strong>{m.name}</strong> · {fmtMoney(m.price) || 'chưa có giá'} · {workLabel(m.videos, m.rounds)}{m.isNew ? ' · KOC mới' : ''}</div>)}
            {result.changed.map((c) => <div key={c.kocId} style={line}><strong>{c.name}</strong>: {fmtMoney(c.old.cast) || '—'} ({workLabel(c.old.videos, c.old.rounds)}) → {fmtMoney(c.new.cast) || '—'} ({workLabel(c.new.videos, c.new.rounds)})</div>)}
          </div>
          <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => run(true)}>✅ Lưu vào campaign</button>
        </div>
      )}
    </div>
  );
}
