'use client';

import { useCrm } from './CrmProvider';

export default function SettingsView() {
  const { user } = useCrm();

  function setTheme(theme: string) {
    if (theme) document.documentElement.setAttribute('data-theme', theme);
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('theme', theme);
  }

  return (
    <>
      <div className="page-header">
        <h1>Cài đặt &amp; Supabase</h1>
        <p>Tài khoản và giao diện</p>
      </div>
      <div style={{ padding: '0 24px 24px', maxWidth: 800 }}>
        <div className="setup-card">
          <h3>👤 Tài khoản</h3>
          <div className="info-row"><span>Email</span><strong>{user?.email}</strong></div>
          <div className="info-row"><span>Quyền</span><strong>{user?.role === 'admin' ? '👑 Admin (toàn quyền)' : '📋 Quản lý KOC & Campaign'}</strong></div>
        </div>
        <div className="setup-card">
          <h3>🔌 Quản trị</h3>
          <p style={{ fontSize: 13, color: 'var(--fg2)' }}>
            Kết nối Supabase được cấu hình trong file <code>.env</code> trên máy chủ. Tạo tài khoản hoặc đặt lại mật khẩu bằng lệnh <code>npm run create:admin</code>.
          </p>
        </div>
        <div className="setup-card">
          <h3>🎨 Giao diện</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setTheme('')}>🖥️ Hệ thống</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setTheme('light')}>☀️ Sáng</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setTheme('dark')}>🌙 Tối</button>
          </div>
        </div>
      </div>
    </>
  );
}
