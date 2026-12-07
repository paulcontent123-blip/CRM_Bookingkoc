'use client';

import { useCallback, useEffect, useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import { errorText, send } from '@/lib/api-client';

interface Row { id: string; name: string; old: number; new: number }
interface Result { changed: number; up: number; down: number; rows: Row[] }

export default function KocCountReconcileModal() {
  const { closeModal, kocChanged, toast } = useCrm();
  const [data, setData] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => send<Result>('POST', '/koc/sync', { apply: false }).then(setData).catch((e) => setError(errorText(e))), []);
  useEffect(() => { load(); }, [load]);

  async function run(body: { apply: true; koc_id?: string }, okMsg: (r: Result) => string) {
    setBusy(true);
    try {
      const r = await send<Result>('POST', '/koc/sync', body);
      toast(okMsg(r), 'green');
      kocChanged();
      if (body.koc_id) await load(); else closeModal();
    } catch (e) {
      toast(errorText(e), 'red');
    }
    setBusy(false);
  }
  const applyOne = (r: Row) => run({ apply: true, koc_id: r.id }, () => `✅ Đã cập nhật ${r.name}: ${r.old} → ${r.new}`);
  function applyAll() {
    if (window.confirm('Có chắc áp dụng cho tất cả khi đã kiểm tra xong tất cả chứ?')) run({ apply: true }, (r) => `✅ Đã đối soát: cập nhật ${r.changed} KOC`);
  }

  const cell = { padding: '6px 10px', borderBottom: '1px solid var(--border)', fontSize: 12 };
  // Hàng tiêu đề đứng yên khi cuộn danh sách
  const head = { ...cell, position: 'sticky' as const, top: 0, zIndex: 1, background: 'var(--bg-alt)', boxShadow: '0 1px 0 var(--border)' };
  return (
    <Modal
      title="🔄 Đối soát số campaign"
      footer={
        <>
          <button className="btn btn-ghost btn-sm" onClick={closeModal}>Đóng</button>
          {!!data?.changed && <button className="btn btn-primary btn-sm" disabled={busy} onClick={applyAll}>✅ Áp dụng tất cả ({data.changed} KOC)</button>}
        </>
      }
    >
      {error && <p style={{ color: 'var(--red)' }}>{error}</p>}
      {!data && !error && '⏳ Đang tính...'}
      {data && (
        <>
          <p style={{ fontSize: 13, color: 'var(--fg2)', marginBottom: 10 }}>
            Số campaign của mỗi KOC được tính lại bằng số campaign <strong>có trong hệ thống</strong>: các campaign đã gán cho KOC, cộng với campaign trùng tên trong dữ liệu gốc của KOC. Giá trị cũ được lưu lại để khôi phục.
          </p>
          {!data.changed ? <p>✅ Tất cả số campaign đã khớp, không cần cập nhật.</p> : (
            <>
              <p style={{ fontSize: 13, marginBottom: 8 }}>
                <strong>{data.changed}</strong> KOC sẽ đổi: <span style={{ color: 'var(--red)' }}>{data.down} giảm</span>, <span style={{ color: 'var(--green)' }}>{data.up} tăng</span>.
                {data.rows.length < data.changed && ` Đang hiển thị ${data.rows.length} KOC thay đổi nhiều nhất.`}
              </p>
              <div style={{ maxHeight: '45vh', overflowY: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead><tr><th style={{ ...head, textAlign: 'left' }}>KOC</th><th style={head}>Hiện tại</th><th style={head}>Sau khi đối soát</th><th style={head}></th></tr></thead>
                  <tbody>
                    {data.rows.map((r) => (
                      <tr key={r.id}>
                        <td style={cell}>{r.name}</td>
                        <td style={{ ...cell, textAlign: 'center' }}>{r.old}</td>
                        <td style={{ ...cell, textAlign: 'center', fontWeight: 700 }}>{r.new}</td>
                        <td style={{ ...cell, textAlign: 'right' }}><button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => applyOne(r)}>Áp dụng</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </Modal>
  );
}
