'use client';

import { useApi } from '@/lib/use-api';

interface Entry { id: number; user_name: string; action: string; target: string | null; created_at: string }

export default function ActivityPage() {
  const { data, error } = useApi<Entry[]>('/activity');
  return (
    <>
      <div className="page-header"><h1>Nhật ký hoạt động</h1><p>200 thao tác gần nhất</p></div>
      <div className="table-wrap" style={{ padding: '0 24px 24px' }}>
        {!data ? <p>{error || '⏳ Đang tải...'}</p> : !data.length ? <p style={{ color: 'var(--fg3)' }}>Chưa có thao tác nào được ghi.</p> : (
          <table>
            <thead><tr><th>Thời gian</th><th>Người dùng</th><th>Thao tác</th><th>Đối tượng</th></tr></thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id}><td style={{ whiteSpace: 'nowrap', color: 'var(--fg3)' }}>{new Date(e.created_at).toLocaleString('vi-VN')}</td><td>{e.user_name}</td><td>{e.action}</td><td>{e.target || '—'}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
