'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send } from '@/lib/api-client';
import { fmtMoney, zeroMoney } from '@/lib/format';
import { debtOf, MONEY_FIELDS, RESULT_FIELDS, type Tracking } from '@/lib/tracking';

const LABELS: Record<(typeof RESULT_FIELDS)[number] | (typeof MONEY_FIELDS)[number], [string, string]> = {
  video_url: ['Link video đã air', 'url'], air_date: ['Ngày air', 'date'], views: ['View', 'number'], likes: ['Like', 'number'], comments: ['Bình luận', 'number'],
  cast_amount: ['Cast đã chốt', 'number'], advance: ['Đã tạm ứng', 'number'], paid: ['Đã thanh toán thêm', 'number'], pay_due: ['Hạn trả', 'date'],
};

export default function MemberTracking({ campaignId, kocId, data, onSaved }: { campaignId: string; kocId: string; data: Tracking; onSaved: () => void }) {
  const { user, toast } = useCrm();
  const fields = [...RESULT_FIELDS, ...(user?.role === 'admin' ? MONEY_FIELDS : [])];
  const [form, setForm] = useState(() => Object.fromEntries(fields.map((f) => [f, String(data[f] ?? '')])));
  const [busy, setBusy] = useState(false);
  const initial = { rating: String(data.rating ?? ''), on_time: data.on_time === null || data.on_time === undefined ? '' : String(data.on_time), review: data.review || '' };
  const [rev, setRev] = useState(initial);

  async function save() {
    // Chỉ gửi ô đã đổi, để không ghi đè phần người khác vừa sửa.
    const patch: Record<string, unknown> = {};
    for (const f of fields) {
      const v = form[f].trim();
      if (v === String(data[f] ?? '')) continue;
      patch[f] = !v ? null : LABELS[f][1] === 'number' ? Math.max(0, parseInt(v)) : v;
    }
    if (rev.rating !== initial.rating) patch.rating = rev.rating ? Number(rev.rating) : null;
    if (rev.on_time !== initial.on_time) patch.on_time = rev.on_time ? rev.on_time === 'true' : null;
    if (rev.review.trim() !== initial.review) patch.review = rev.review.trim() || null;
    if (typeof patch.video_url === 'string' && !/^https?:\/\//i.test(patch.video_url)) return toast('⚠️ Link video cần bắt đầu bằng https://', 'red');
    if (!Object.keys(patch).length) return toast('Chưa có gì thay đổi', 'green');
    setBusy(true);
    try {
      await send('PATCH', `/campaigns/${campaignId}/tracking`, { koc_id: kocId, ...patch });
      toast('✅ Đã lưu', 'green');
      onSaved();
    } catch (e) {
      toast(errorText(e), 'red');
    }
    setBusy(false);
  }

  const cpm = data.views && data.cast_amount ? Math.round((data.cast_amount / data.views) * 1000) : 0;
  return (
    <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 12, margin: '4px 0 8px' }}>
      <div className="form-grid" style={{ gap: 8 }}>
        {fields.map((f) => (
          <div key={f} className={`form-group${f === 'video_url' ? ' form-full' : ''}`}>
            <label>{LABELS[f][0]}</label>
            <input type={LABELS[f][1]} min={0} value={form[f]} onChange={(e) => setForm((s) => ({ ...s, [f]: e.target.value }))} />
          </div>
        ))}
        <div className="form-group"><label>Đánh giá KOC</label>
          <select value={rev.rating} onChange={(e) => setRev((s) => ({ ...s, rating: e.target.value }))}>
            <option value="">— Chưa chấm</option>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n}/5)</option>)}
          </select>
        </div>
        <div className="form-group"><label>Tiến độ air</label>
          <select value={rev.on_time} onChange={(e) => setRev((s) => ({ ...s, on_time: e.target.value }))}>
            <option value="">— Chưa rõ</option>
            <option value="true">Đúng hạn</option>
            <option value="false">Trễ hạn</option>
          </select>
        </div>
        <div className="form-group form-full"><label>Ghi chú hợp tác</label><input value={rev.review} onChange={(e) => setRev((s) => ({ ...s, review: e.target.value }))} placeholder="Thái độ, chất lượng video..." /></div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, fontSize: 12, color: 'var(--fg2)', flexWrap: 'wrap' }}>
        <span>Còn nợ: <strong>{fmtMoney(debtOf(data)) || zeroMoney()}</strong>{cpm > 0 && <> · Chi phí / 1.000 view: <strong>{fmtMoney(cpm)}</strong></>}</span>
        <button className="btn btn-primary btn-xs" style={{ marginLeft: 'auto' }} disabled={busy} onClick={save}>💾 Lưu</button>
      </div>
    </div>
  );
}
