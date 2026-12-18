import { NextResponse, type NextRequest } from 'next/server';

/** Tên miền riêng cho showcase (biến SHOWCASE_HOST): chỉ mở trang công khai, không mở CRM. */
export function middleware(req: NextRequest) {
  const host = process.env.SHOWCASE_HOST;
  if (!host || req.headers.get('host') !== host) return NextResponse.next();
  const { pathname } = req.nextUrl;
  if (pathname === '/') return NextResponse.rewrite(new URL('/showcase', req.url));
  if (pathname === '/showcase' || pathname.startsWith('/showcase/')) return NextResponse.next();
  return NextResponse.redirect(new URL('/', req.url));
}

export const config = { matcher: ['/((?!_next/|favicon.ico).*)'] };
