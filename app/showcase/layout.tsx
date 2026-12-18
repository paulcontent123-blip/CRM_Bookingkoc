import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Showcase — VEA Group',
  description: 'Các chiến dịch KOC/KOL do VEA Group triển khai.',
  robots: { index: true, follow: true },
};

export default function ShowcaseLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: '100%', background: 'var(--bg)' }}>
      <header style={{ background: 'var(--bg-alt)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 1040, margin: '0 auto', padding: '16px 20px' }}>
          <Link href="/showcase" style={{ fontWeight: 800, fontSize: 18, color: 'var(--fg)' }}>VEA Group <span style={{ color: 'var(--org)' }}>Showcase</span></Link>
        </div>
      </header>
      <main style={{ maxWidth: 1040, margin: '0 auto', padding: '28px 20px 60px' }}>{children}</main>
    </div>
  );
}
