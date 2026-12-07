import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="page-header">
      <h1>404 — Không tìm thấy trang</h1>
      <p><Link href="/dashboard">← Về Dashboard</Link></p>
    </div>
  );
}
