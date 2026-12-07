'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { errorText } from '@/lib/api-client';

export default function LoginPage() {
  const { ready, user, login } = useCrm();
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (ready && user) router.replace('/dashboard');
  }, [ready, user, router]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 5000);
    return () => clearTimeout(t);
  }, [error]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return setError('Nhập email và mật khẩu');
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <div id="auth-screen">
      <form className="auth-box" onSubmit={handleSubmit} noValidate>
        <div className="auth-logo">
          <div className="auth-logo-icon">B</div>
          <div className="auth-logo-text">BookingKOC CRM <span>VEA Group v4</span></div>
        </div>
        <h2>Đăng nhập</h2>
        <p>Dành cho team VEA Group – nhập tài khoản đã được cấp phép.</p>
        {error && <div className="auth-error">{error}</div>}
        <div className="form-group">
          <label htmlFor="login-email">Email</label>
          <input id="login-email" type="email" placeholder="email@veagroup.vn" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="form-group" style={{ marginBottom: 20 }}>
          <label htmlFor="login-password">Mật khẩu</label>
          <input id="login-password" type="password" placeholder="••••••••" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button type="submit" disabled={busy} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '10px 14px' }}>Đăng nhập →</button>
      </form>
    </div>
  );
}
