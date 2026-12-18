'use client';

import { currencyCode } from '@/lib/market';
import { CAMPAIGN_STATUS } from '@/components/badges';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import OwnerSelect from '@/components/OwnerSelect';
import Modal from '@/components/Modal';
import { errorText, send } from '@/lib/api-client';

export default function CampaignFormModal({ id }: { id?: string }) {
  const { campaigns, reloadCampaigns, closeModal, toast } = useCrm();
  const [busy, setBusy] = useState(false);
  const camp = id ? campaigns.find((c) => c.id === id) : undefined;
  const [form, setForm] = useState({
    name: camp?.name || '',
    brand_name: camp?.brand_name || '',
    status: camp?.status || 'active',
    total_budget: String(camp?.total_budget || ''),
    start_date: camp?.start_date || '',
    end_date: camp?.end_date || '',
    notes: camp?.notes || '',
    owner_id: camp?.owner_id || '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save() {
    const name = form.name.trim();
    if (!name) return toast('⚠️ Nhập tên campaign', 'red');
    const data = {
      ...form,
      name,
      brand_name: form.brand_name.trim(),
      total_budget: parseInt(form.total_budget) || 0,
      notes: form.notes.trim(),
      owner_id: form.owner_id || null,
    };
    setBusy(true);
    try {
      if (camp) await send('PATCH', `/campaigns/${camp.id}`, data);
      else await send('POST', '/campaigns', data);
      await reloadCampaigns();
      toast(`${camp ? '✅ Đã cập nhật' : '✅ Đã tạo campaign'}: ${name}`, 'green');
      closeModal();
    } catch (e) {
      toast(errorText(e), 'red');
      setBusy(false);
    }
  }

  return (
    <Modal
      title={camp ? '✏️ Chỉnh sửa Campaign' : '+ Campaign mới'}
      footer={
        <>
          <button className="btn btn-ghost btn-sm" onClick={closeModal}>Hủy</button>
          <button className="btn btn-primary btn-sm" disabled={busy} onClick={save}>💾 {camp ? 'Lưu' : 'Tạo'}</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="form-group form-full"><label>Tên Campaign *</label><input value={form.name} onChange={set('name')} placeholder="VD: SHISEIDO Summer 2026" /></div>
        <div className="form-group"><label>Brand</label><input value={form.brand_name} onChange={set('brand_name')} placeholder="Tên nhãn hàng" /></div>
        <div className="form-group"><label>Trạng thái</label>
          <select value={form.status} onChange={set('status')}>
            {['active', 'completed', 'cancelled'].map((s) => <option key={s} value={s}>{CAMPAIGN_STATUS[s][1]}</option>)}
          </select>
        </div>
        <div className="form-group"><label>Ngân sách ({currencyCode()})</label><input type="number" value={form.total_budget} onChange={set('total_budget')} /></div>
        <div className="form-group"><label>Ngày bắt đầu</label><input type="date" value={form.start_date} onChange={set('start_date')} /></div>
        <div className="form-group"><label>Ngày kết thúc</label><input type="date" value={form.end_date} onChange={set('end_date')} /></div>
        <div className="form-group form-full"><label>Người phụ trách</label><OwnerSelect value={form.owner_id} onChange={(v) => setForm((f) => ({ ...f, owner_id: v }))} /></div>
        <div className="form-group form-full"><label>Ghi chú</label><textarea value={form.notes} onChange={set('notes')} placeholder="Thông tin thêm về campaign..." /></div>
      </div>
    </Modal>
  );
}
