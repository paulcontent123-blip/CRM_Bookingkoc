'use client';

import { useApi } from '@/lib/use-api';

export default function OwnerSelect({ value, onChange, label = 'Người phụ trách' }: { value: string; onChange: (v: string) => void; label?: string }) {
  const { data } = useApi<{ id: string; name: string }[]>('/staff');
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— Chưa giao</option>
      {data?.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
    </select>
  );
}
