'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send } from '@/lib/api-client';
import { useApi } from '@/lib/use-api';

interface U { id: string; email: string; name: string; role: 'admin' | 'koc_campaign'; active: boolean }
const ROLE_LABEL = { admin: '👑 Admin', koc_campaign: '📋 KOC & Campaign' };

export default function UsersPanel() {
  const { user, toast } = useCrm();
  const [version, setVersion] = useState(0);
  const { data: users, error } = useApi<U[]>('/users', version);
  const [form, setForm] = useState({ email: '', name: '', role: 'koc_campaign', password: '' });
  const [busy, setBusy] = useState(false);
  const reload = () => setVersion((v) => v + 1);

  async function run(fn: () => Promise<unknown>, okMsg: string) {
    setBusy(true);
    try { await fn(); toast(okMsg, 'green'); reload(); return true; } catch (e) { toast(errorText(e), 'red'); return false; } finally { setBusy(false); }
  }

  async function add() {
    if (await run(() => send('POST', '/users', form), '✅ Đã tạo tài khoản')) setForm({ email: '', name: '', role: 'koc_campaign', password: '' });
  }
  function resetPw(u: U) {
    const pw = window.prompt(`Mật khẩu mới cho ${u.email} (ít nhất 8 ký tự):`);
    if (pw) run(() => send('PATCH', `/users/${u.id}`, { password: pw }), '✅ Đã đổi mật khẩu');
  }

  return (
    <div className="setup-card">
      <h3>👥 Tài khoản người dùng</h3>
      {error && <p style={{ color: 'var(--red)', fontSize: 13 }}>{error}</p>}
      {(users || []).map((u) => (
        <div key={u.id} className="info-row" style={{ gap: 8, flexWrap: 'wrap', opacity: u.active ? 1 : 0.5 }}>
          <span style={{ flex: 1, minWidth: 160 }}><strong>{u.name}</strong><br /><small>{u.email}</small></span>
          <select value={u.role} disabled={busy || u.id === user?.id} style={{ width: 150 }} onChange={(e) => run(() => send('PATCH', `/users/${u.id}`, { role: e.target.value }), '✅ Đã đổi quyền')}>
            {Object.entries(ROLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => resetPw(u)}>🔑 Đổi MK</button>
          {u.id !== user?.id && (
            <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run(() => send('PATCH', `/users/${u.id}`, { active: !u.active }), u.active ? '🔒 Đã khóa' : '✅ Đã mở khóa')}>{u.active ? '🔒 Khóa' : '🔓 Mở'}</button>
          )}
        </div>
      ))}
      <div style={{ fontSize: 12, fontWeight: 700, margin: '14px 0 6px' }}>➕ Thêm tài khoản</div>
      <div className="form-grid">
        <div className="form-group"><label>Email</label><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div className="form-group"><label>Tên hiển thị</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="form-group"><label>Quyền</label>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {Object.entries(ROLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="form-group"><label>Mật khẩu (≥ 8 ký tự)</label><input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
      </div>
      <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={busy || !form.email || !form.name || form.password.length < 8} onClick={add}>Tạo tài khoản</button>
    </div>
  );
}
