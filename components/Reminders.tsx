'use client';

import { useCrm } from '@/components/CrmProvider';
import { useApi } from '@/lib/use-api';

/** Việc cần làm trên Dashboard; không có gì thì không hiện. */
export default function Reminders() {
  const { kocVersion } = useCrm();
  const { data } = useApi<{ title: string; count: number; items: string[] }[]>('/reminders', kocVersion);
  if (!data?.length) return null;
  return (
    <div style={{ background: 'var(--bg-alt)', border: '1px solid var(--amber)', borderRadius: 12, padding: 18, margin: '0 24px 16px' }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>🔔 Việc cần làm</div>
      {data.map((g) => (
        <details key={g.title} style={{ padding: '4px 0', fontSize: 13 }}>
          <summary style={{ cursor: 'pointer' }}>{g.title}: <strong>{g.count}</strong></summary>
          {g.items.map((i, n) => <div key={n} style={{ paddingLeft: 18, color: 'var(--fg2)' }}>• {i}</div>)}
          {g.count > g.items.length && <div style={{ paddingLeft: 18, color: 'var(--fg3)' }}>… và {g.count - g.items.length} mục nữa</div>}
        </details>
      ))}
    </div>
  );
}
