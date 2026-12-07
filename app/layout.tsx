import type { Metadata, Viewport } from 'next';
import CrmProvider from '@/components/CrmProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'BookingKOC CRM — VEA Group',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

const themeScript = `try{var t=localStorage.getItem('theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap" />
      </head>
      <body>
        <CrmProvider>{children}</CrmProvider>
      </body>
    </html>
  );
}
