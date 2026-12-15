'use client';

import { fmtQuote } from '@/lib/fee';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import { errorText, send } from '@/lib/api-client';
import { fmtFollowers, fmtMoney, kocTypeLabel } from '@/lib/format';
import { useApi } from '@/lib/use-api';
import type { Koc } from '@/lib/types';

interface Group { link: string; members: Koc[] }
type Row = [string, (k: Koc) => string];

const txt = (v: unknown) => (v === null || v === undefined || v === '' ? '' : String(v));
const ROWS: Row[] = [
  ['Tên', (k) => txt(k.name)],
  ['Loại', (k) => kocTypeLabel(k.koc_type)],
  ['Trạng thái', (k) => txt(k.status)],
  ['Khu vực', (k) => txt(k.region)],
  ['Danh mục', (k) => txt(k.category)],
  ['Followers', (k) => fmtFollowers(k.followers)],
  ['Cast báo giá', (k) => fmtQuote(k) || ''],
  ['Phí hợp đồng', (k) => fmtMoney(k.cast_hd) || ''],
  ['SĐT', (k) => txt(k.phone)],
  ['Email', (k) => txt(k.email)],
  ['STK', (k) => txt(k.bank_info || k.bank_account)],
  ['Kênh', (k) => (k.channels || []).map((c) => c.link || c.handle).filter(Boolean).join('\n')],
  ['Số campaign', (k) => txt(k.total_campaigns)],
  ['Nguồn', (k) => [k.source_sheets].flat().filter(Boolean).join(', ')],
  ['Ghi chú', (k) => txt(k.notes)],
];

export default function KocDuplicatesModal() {
  const { closeModal, kocChanged, toast } = useCrm();
  const [version, setVersion] = useState(0);
  const { data, error } = useApi<{ count: number; groups: Group[] }>('/koc/duplicates', version);
  const [index, setIndex] = useState(0);
  const [keep, setKeep] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (!data) return <Modal title="⚠️ KOC trùng">{error || '⏳ Đang tìm KOC trùng...'}</Modal>;
  if (!data.groups.length) return <Modal title="⚠️ KOC trùng"><p>✅ Không còn KOC nào trùng link.</p></Modal>;

  const i = Math.min(index, data.groups.length - 1);
  const g = data.groups[i];
  const keepId = keep[g.link] && g.members.some((m) => m.id === keep[g.link]) ? keep[g.link] : g.members[0].id;
  const names = new Set(g.members.map((m) => (m.name || '').trim().toLowerCase()));
  const types = new Set(g.members.map((m) => m.koc_type));
  const keeper = g.members.find((m) => m.id === keepId)!;

  async function run(fn: () => Promise<unknown>, okMsg: string) {
    setBusy(true);
    try { await fn(); toast(okMsg, 'green'); kocChanged(); setVersion((v) => v + 1); } catch (e) { toast(errorText(e), 'red'); }
    setBusy(false);
  }
  function merge() {
    const others = g.members.filter((m) => m.id !== keepId);
    const msg = `Gộp ${others.map((o) => `"${o.name}"`).join(', ')} vào "${keeper.name}"?\n\n- Ô trống của bản giữ lại được điền từ bản kia\n- Kênh và campaign được cộng gộp\n- Bản còn lại bị xóa (có lưu bản sao trong nhật ký)\n\nTiếp tục?`;
    if (window.confirm(msg)) run(() => send('POST', '/koc/duplicates/merge', { keep_id: keepId, remove_ids: others.map((o) => o.id) }), '✅ Đã gộp KOC');
  }
  async function mergeSafeGroups() {
    setBusy(true);
    try {
      let r = await send<{ merged: number; remaining: number; items: { name: string }[] }>('POST', '/koc/duplicates/merge-safe', { apply: false });
      const sample = r.items.slice(0, 10).map((x) => '• ' + x.name).join('\n');
      if (!r.remaining) toast('Không còn nhóm nào cùng tên, cùng loại', 'red');
      else if (window.confirm(`Gộp ${r.remaining} nhóm CÙNG TÊN, CÙNG LOẠI?\n${sample}${r.remaining > 10 ? '\n…' : ''}\n\nBản bị gộp được lưu trong nhật ký.`)) {
        let total = 0;
        do {
          r = await send('POST', '/koc/duplicates/merge-safe', { apply: true });
          total += r.merged;
        } while (r.merged > 0 && r.remaining > 0);
        toast(`✅ Đã gộp ${total} nhóm`, 'green');
      }
    } catch (e) {
      toast(errorText(e), 'red');
    }
    kocChanged();
    setVersion((v) => v + 1);
    setBusy(false);
  }
  function ignore() {
    if (window.confirm('Đánh dấu nhóm này KHÔNG phải trùng? Nhóm sẽ biến mất khỏi danh sách cảnh báo.')) run(() => send('POST', '/koc/duplicates/ignore', { link: g.link }), '✅ Đã bỏ qua nhóm này');
  }

  const cell = { padding: '6px 10px', borderBottom: '1px solid var(--border)', verticalAlign: 'top' as const, fontSize: 12, whiteSpace: 'pre-wrap' as const, overflowWrap: 'anywhere' as const };

  return (
    <Modal
      title={`⚠️ KOC trùng — nhóm ${i + 1}/${data.count}`}
      footer={
        <>
          <button className="btn btn-ghost btn-sm" disabled={i === 0 || busy} onClick={() => setIndex(i - 1)}>◀ Trước</button>
          <button className="btn btn-ghost btn-sm" disabled={i >= data.groups.length - 1 || busy} onClick={() => setIndex(i + 1)}>Sau ▶</button>
          <button className="btn btn-ghost btn-sm" disabled={busy} onClick={ignore}>Không phải trùng</button>
          <button className="btn btn-ghost btn-sm" onClick={closeModal}>Đóng</button>
          <button className="btn btn-primary btn-sm" disabled={busy} onClick={merge}>✅ Xác nhận gộp</button>
        </>
      }
    >
      <button className="btn btn-ghost btn-sm" style={{ marginBottom: 10 }} disabled={busy} onClick={mergeSafeGroups}>⚡ Gộp nhanh các nhóm cùng tên, cùng loại</button>
      <p style={{ fontSize: 12, color: 'var(--fg2)', marginBottom: 8, overflowWrap: 'anywhere' }}>Trùng link: <strong>{g.link}</strong></p>
      {(names.size > 1 || types.size > 1) && (
        <div style={{ background: 'var(--amber-bg)', border: '1px solid var(--amber)', borderRadius: 8, padding: '8px 12px', fontSize: 12, marginBottom: 10 }}>
          ⚠️ {[names.size > 1 && 'Khác tên', types.size > 1 && 'khác loại'].filter(Boolean).join(', ')} — hãy xem kỹ trước khi gộp. Nếu là hai người khác nhau, chọn &quot;Không phải trùng&quot;.
        </div>
      )}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', minWidth: 120 + g.members.length * 200 }}>
          <colgroup><col style={{ width: 100 }} />{g.members.map((m) => <col key={m.id} />)}</colgroup>
          <thead>
            <tr>
              <th style={{ ...cell, textAlign: 'left' }}>Giữ bản nào?</th>
              {g.members.map((m) => (
                <th key={m.id} style={{ ...cell, textAlign: 'left', background: m.id === keepId ? 'var(--bg-alt)' : undefined }}>
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
                    <input type="radio" name="keep" checked={m.id === keepId} onChange={() => setKeep({ ...keep, [g.link]: m.id })} style={{ width: 'auto' }} />
                    {m.id === keepId ? 'Giữ bản này' : 'Sẽ bị gộp vào'}
                  </label>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, get]) => {
              const vals = g.members.map(get);
              if (vals.every((v) => !v)) return null;
              const differ = new Set(vals).size > 1;
              return (
                <tr key={label}>
                  <td style={{ ...cell, color: 'var(--fg3)', fontWeight: 700 }}>{label}</td>
                  {vals.map((v, n) => <td key={g.members[n].id} style={{ ...cell, background: differ ? 'rgba(255,170,0,.08)' : undefined }}>{v || '—'}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
