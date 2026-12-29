'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { currentMarket, switchMarket, type Market } from '@/lib/market';
import AccountModal from './AccountModal';
import { useCrm } from './CrmProvider';

const NAV = [
  { section: 'Tổng quan', items: [{ href: '/dashboard', icon: '📊', label: 'Dashboard' }, { href: '/mine', icon: '📌', label: 'Việc của tôi' }] },
  { section: 'KOC / KOL', items: [{ href: '/koc', icon: '👥', label: 'Database KOC' }, { href: '/fanpage', icon: '📄', label: 'Fanpage' }, { href: '/group', icon: '🫂', label: 'Group' }, { href: '/quotes', icon: '💬', label: 'Chờ báo giá' }] },
  { section: 'Báo chí & OOH', items: [{ href: '/press', icon: '📰', label: 'Báo chí' }, { href: '/ooh', icon: '🪧', label: 'Quảng cáo OOH' }] },
  { section: 'Campaigns', items: [{ href: '/campaigns', icon: '🤝', label: 'Campaigns & Brand' }, { href: '/jobs', icon: '💼', label: 'Job Booking' }, { href: '/reports', icon: '🧾', label: 'Báo cáo', admin: true }, { href: '/showcases', icon: '🌟', label: 'Showcase', admin: true }] },
  { section: 'Tài liệu', items: [{ href: '/docs', icon: '📄', label: 'Hợp đồng & BBNT' }, { href: '/templates', icon: '📝', label: 'Templates' }] },
  { section: 'Hệ thống', items: [{ href: '/analytics', icon: '📈', label: 'Analytics' }, { href: '/activity', icon: '🕘', label: 'Nhật ký' }, { href: '/import', icon: '☁️', label: 'Đồng bộ Drive' }, { href: '/settings', icon: '⚙️', label: 'Cài đặt & Supabase' }] },
];

// Các trang chưa có chức năng thật
const SOON: string[] = [];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, user, filters, setFilters, openModal, closeModal } = useCrm();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false); // chỉ dùng trên điện thoại
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (ready && !user) router.replace('/login');
  }, [ready, user, router]);

  useEffect(() => { closeModal(); setOpen(false); }, [pathname, closeModal]);

  // Mục Hệ thống chỉ dành cho quyền Admin (API cũng kiểm tra lại).
  const forbidden = user?.role !== 'admin' && (['/settings', '/import', '/activity', '/showcases', '/reports'].includes(pathname));
  useEffect(() => {
    if (user && forbidden) router.replace('/dashboard');
  }, [user, forbidden, router]);

  if (!ready || !user || forbidden) return null;
  const nav = user.role === 'admin' ? NAV : NAV.filter((g) => g.section !== 'Hệ thống').map((g) => ({ ...g, items: g.items.filter((i) => !('admin' in i)) }));

  const title = pathname.startsWith('/koc/') ? 'Hồ sơ KOC' : pathname.startsWith('/campaigns/') ? 'Chi tiết campaign' : pathname.startsWith('/ooh/') ? 'Trang quảng cáo' : NAV.flatMap((g) => g.items).find((i) => i.href === pathname)?.label;

  function globalSearch(q: string) {
    setQuery(q);
    if (q.length < 2) {
      if (!q && filters.search) setFilters({ search: '', page: 1 });
      return;
    }
    setFilters({ search: q, page: 1 });
    if (!['/koc', '/fanpage', '/group'].includes(pathname)) router.push('/koc');
  }

  return (
    <div id="app">
      <div className={`sidebar-backdrop${open ? ' open' : ''}`} onClick={() => setOpen(false)} />
      <nav id="sidebar" className={`${collapsed ? 'collapsed' : ''}${open ? ' open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">B</div>
          <div className="sidebar-title">BookingKOC <span>VEA Group v4</span></div>
        </div>
        <div className="sidebar-nav">
          {nav.map((group) => (
            <div key={group.section}>
              <div className="nav-section">{group.section}</div>
              {group.items.map((item) => (
                <Link key={item.href} href={item.href} className={`nav-item${pathname === item.href ? ' active' : ''}`}>
                  <span className="icon">{item.icon}</span>
                  <span>{item.label}</span>
                  {SOON.includes(item.href) && <span className="soon">Sắp có</span>}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </nav>
      <div id="main">
        <div id="topbar">
          <button className="btn btn-ghost btn-sm" style={{ padding: '5px 8px' }} onClick={() => { setCollapsed((c) => !c); setOpen((o) => !o); }}>☰</button>
          <div className="topbar-title">{title}</div>
          <div className="topbar-search">
            <span style={{ color: 'var(--fg3)', fontSize: 13 }}>🔍</span>
            <input type="text" placeholder="Tìm KOC, nhãn hàng..." value={query} onChange={(e) => globalSearch(e.target.value)} />
          </div>
          <select aria-label="Thị trường" value={currentMarket()} onChange={(e) => switchMarket(e.target.value as Market)} style={{ width: 'auto', flexShrink: 0, fontWeight: 700 }}>
            <option value="vn">🇻🇳 Việt Nam</option>
            <option value="global">🌐 Global</option>
          </select>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', flexShrink: 0 }} title={`Đã đăng nhập: ${user.email}`} />
          <div className="avatar" title="Tài khoản" onClick={() => openModal(<AccountModal />)}>{user.name.slice(0, 3).toUpperCase()}</div>
        </div>
        <div id="content">{children}</div>
      </div>
    </div>
  );
}
