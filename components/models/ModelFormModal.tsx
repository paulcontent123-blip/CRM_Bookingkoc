'use client';

import { currencyCode } from '@/lib/market';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import { errorText, send } from '@/lib/api-client';
import { MODEL_PLATFORMS, MODEL_STATUS, type Model } from '@/lib/models';

const FIELDS = ['name', 'status', 'photo_url', 'platform', 'channel_url', 'followers', 'engagement', 'niche', 'currency', 'rate_min', 'rate_max', 'phone', 'email', 'location', 'bio', 'notes'] as const;
const NUMBERS = ['followers', 'rate_min', 'rate_max'];

export default function ModelFormModal({ model, onSaved }: { model?: Model; onSaved: () => void }) {
  const { closeModal, toast } = useCrm();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(() => ({
    ...(Object.fromEntries(FIELDS.map((k) => [k, String(model?.[k] ?? '')])) as Record<(typeof FIELDS)[number], string>),
    status: model?.status || 'pending', platform: model?.platform || 'tiktok', currency: model?.currency || currencyCode(),
    portfolio: (model?.portfolio || []).join('\n'),
  }));
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save() {
    if (!form.name.trim()) return toast('⚠️ Nhập tên model', 'red');
    const data: Record<string, unknown> = {};
    for (const k of FIELDS) data[k] = NUMBERS.includes(k) ? (form[k] ? parseInt(form[k]) : null) : form[k].trim() || null;
    data.portfolio = form.portfolio.split('\n').map((s) => s.trim()).filter(Boolean);
    setBusy(true);
    try {
      if (model) await send('PATCH', `/models/${model.id}`, data);
      else await send('POST', '/models', data);
      toast('✅ Đã lưu model', 'green');
      onSaved();
      closeModal();
    } catch (e) {
      toast(errorText(e), 'red');
      setBusy(false);
    }
  }

  const input = (k: (typeof FIELDS)[number], label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, full = false) => (
    <div className={`form-group${full ? ' form-full' : ''}`}><label>{label}</label><input value={form[k]} onChange={set(k)} {...extra} /></div>
  );

  return (
    <Modal
      title={model ? `✏️ Sửa — ${model.name}` : '➕ Thêm model'}
      footer={<><button className="btn btn-ghost btn-sm" onClick={closeModal}>Hủy</button><button className="btn btn-primary btn-sm" disabled={busy} onClick={save}>💾 Lưu</button></>}
    >
      <div className="form-grid">
        {input('name', 'Tên *', {}, true)}
        <div className="form-group"><label>Trạng thái</label><select value={form.status} onChange={set('status')}>{Object.entries(MODEL_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        {input('niche', 'Lĩnh vực', { placeholder: 'Thời trang, mỹ phẩm...' })}
        <div className="form-group"><label>Nền tảng chính</label><select value={form.platform} onChange={set('platform')}>{MODEL_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
        {input('channel_url', 'Link kênh', { placeholder: 'https://...' })}
        {input('followers', 'Followers', { type: 'number', min: 0 })}
        {input('engagement', 'Tương tác', { placeholder: 'VD: 5,1%' })}
        <div className="form-group"><label>Đơn vị tiền</label><select value={form.currency} onChange={set('currency')}><option value="VND">VND</option><option value="USD">USD</option></select></div>
        {input('location', 'Khu vực')}
        {input('rate_min', 'Giá từ', { type: 'number', min: 0 })}
        {input('rate_max', 'Giá đến', { type: 'number', min: 0 })}
        {input('phone', 'SĐT')}
        {input('email', 'Email', { type: 'email' })}
        {input('photo_url', 'Link ảnh đại diện', { placeholder: 'https://...' }, true)}
        <div className="form-group form-full"><label>Portfolio (mỗi dòng 1 link ảnh hoặc video)</label><textarea value={form.portfolio} onChange={set('portfolio')} /></div>
        <div className="form-group form-full"><label>Giới thiệu</label><textarea value={form.bio} onChange={set('bio')} /></div>
        <div className="form-group form-full"><label>Ghi chú nội bộ</label><textarea value={form.notes} onChange={set('notes')} /></div>
      </div>
    </Modal>
  );
}
