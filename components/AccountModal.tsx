'use client';

import { useState } from 'react';
import { errorText, send } from '@/lib/api-client';
import { useCrm } from './CrmProvider';
import Modal from './Modal';

export default function AccountModal() {
  const { user, logout, closeModal, toast } = useCrm();
  const [form, setForm] = useState({ current: '', next: '', again: '' });
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (form.next.length < 8) return toast('⚠️ Mật khẩu mới cần ít nhất 8 ký tự', 'red');
    if (form.next !== form.again) return toast('⚠️ Hai lần nhập mật khẩu mới không khớp', 'red');
    setBusy(true);
    try {
      await send('POST', '/auth/password', { current: form.current, next: form.next });
      toast('✅ Đã đổi mật khẩu', 'green');
      closeModal();
    } catch (err) {
      toast(errorText(err), 'red');
      setBusy(false);
    }
  }

  const field = (k: keyof typeof form, label: string, auto: string) => (
    <div className="form-group form-full"><label>{label}</label><input type="password" autoComplete={auto} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></div>
  );

  return (
    <Modal title="👤 Tài khoản" footer={<button className="btn btn-danger btn-sm" onClick={() => { closeModal(); logout(); }}>Đăng xuất</button>}>
      <p style={{ marginBottom: 12 }}><strong>{user?.name}</strong> · {user?.email}</p>
      <form className="form-grid" onSubmit={save}>
        {field('current', 'Mật khẩu hiện tại', 'current-password')}
        {field('next', 'Mật khẩu mới', 'new-password')}
        {field('again', 'Nhập lại mật khẩu mới', 'new-password')}
        <div className="form-group form-full"><button className="btn btn-primary btn-sm" disabled={busy}>Đổi mật khẩu</button></div>
      </form>
    </Modal>
  );
}
