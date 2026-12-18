'use client';

import { currencyCode } from '@/lib/market';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import OwnerSelect from '@/components/OwnerSelect';
import Modal from '@/components/Modal';
import { errorText, send } from '@/lib/api-client';
import { JOB_STATUS, type Job } from '@/lib/jobs';

export default function JobFormModal({ job, onSaved }: { job?: Job; onSaved: () => void }) {
  const { campaigns, closeModal, toast } = useCrm();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: job?.title || '', campaign_id: job?.campaign_id || '', description: job?.description || '',
    fee: String(job?.fee ?? ''), slots: String(job?.slots ?? ''), deadline: job?.deadline || '', status: job?.status || 'open', owner_id: job?.owner_id || '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save() {
    if (!form.title.trim()) return toast('⚠️ Nhập tên job', 'red');
    setBusy(true);
    const data = {
      ...form,
      campaign_id: form.campaign_id || null,
      description: form.description.trim() || null,
      fee: form.fee ? parseInt(form.fee) : null,
      slots: form.slots ? parseInt(form.slots) : null,
      deadline: form.deadline || null,
      owner_id: form.owner_id || null,
    };
    try {
      if (job) await send('PATCH', `/jobs/${job.id}`, data);
      else await send('POST', '/jobs', data);
      toast('✅ Đã lưu job', 'green');
      onSaved();
      closeModal();
    } catch (e) {
      toast(errorText(e), 'red');
      setBusy(false);
    }
  }

  return (
    <Modal
      title={job ? '✏️ Sửa job' : '➕ Đăng job mới'}
      footer={<><button className="btn btn-ghost btn-sm" onClick={closeModal}>Hủy</button><button className="btn btn-primary btn-sm" disabled={busy} onClick={save}>💾 Lưu</button></>}
    >
      <div className="form-grid">
        <div className="form-group form-full"><label>Tên job *</label><input value={form.title} onChange={set('title')} placeholder="VD: Review son mới, 1 video TikTok" /></div>
        <div className="form-group"><label>Campaign</label>
          <select value={form.campaign_id} onChange={set('campaign_id')}>
            <option value="">— Không gắn campaign</option>
            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="form-group"><label>Trạng thái</label>
          <select value={form.status} onChange={set('status')}>
            {Object.entries(JOB_STATUS).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </select>
        </div>
        <div className="form-group"><label>Phí mỗi KOC ({currencyCode()})</label><input type="number" min={0} value={form.fee} onChange={set('fee')} /></div>
        <div className="form-group"><label>Số KOC cần</label><input type="number" min={1} value={form.slots} onChange={set('slots')} /></div>
        <div className="form-group"><label>Hạn air</label><input type="date" value={form.deadline} onChange={set('deadline')} /></div>
        <div className="form-group"><label>Người phụ trách</label><OwnerSelect value={form.owner_id} onChange={(v) => setForm((f) => ({ ...f, owner_id: v }))} /></div>
        <div className="form-group form-full"><label>Yêu cầu</label><textarea value={form.description} onChange={set('description')} placeholder="Nội dung, nền tảng, quy cách video..." /></div>
      </div>
    </Modal>
  );
}
