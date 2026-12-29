'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import { errorText, send } from '@/lib/api-client';
import type { PressField } from '@/lib/press';

interface Props {
  title: string;
  fields: PressField[];
  method: 'POST' | 'PATCH';
  path: string;
  value?: Record<string, unknown>;
  onSaved: () => void;
}

/** Form thêm / sửa tờ báo hoặc một dòng giá. */
export default function PressFormModal({ title, fields, method, path, value, onSaved }: Props) {
  const { closeModal, toast } = useCrm();
  const [form, setForm] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.key, String(value?.[f.key] ?? '')])));
  const [busy, setBusy] = useState(false);

  async function save() {
    const missing = fields.find((f) => f.required && !form[f.key].trim());
    if (missing) return toast(`⚠️ Nhập ${missing.label.toLowerCase()}`, 'red');
    setBusy(true);
    try {
      const body = Object.fromEntries(fields.map((f) => [f.key, f.type === 'money' ? (form[f.key] ? Math.max(0, parseInt(form[f.key])) : null) : form[f.key].trim()]));
      await send(method, path, body);
      toast('✅ Đã lưu', 'green');
      onSaved();
      closeModal();
    } catch (e) {
      toast(errorText(e), 'red');
      setBusy(false);
    }
  }

  return (
    <Modal title={title} footer={<><button className="btn btn-ghost btn-sm" onClick={closeModal}>Hủy</button><button className="btn btn-primary btn-sm" disabled={busy} onClick={save}>💾 Lưu</button></>}>
      <div className="form-grid">
        {fields.map((f) => (
          <div key={f.key} className={`form-group${f.key === 'name' || f.key === 'notes' || f.key === 'position' ? ' form-full' : ''}`}>
            <label>{f.label}{f.required && ' *'}</label>
            <input type={f.type === 'money' ? 'number' : 'text'} min={0} value={form[f.key]} placeholder={f.hint} onChange={(e) => setForm((x) => ({ ...x, [f.key]: e.target.value }))} />
          </div>
        ))}
      </div>
    </Modal>
  );
}
