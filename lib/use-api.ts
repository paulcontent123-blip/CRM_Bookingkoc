'use client';

import { useEffect, useState } from 'react';
import { api, errorText } from './api-client';

/** Tải dữ liệu GET; đổi `version` để tải lại. Giữ dữ liệu cũ trong lúc tải. */
export function useApi<T>(path: string, version = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!path) return; // không có đường dẫn: không tải
    let cancelled = false;
    api<T>(path)
      .then((d) => { if (!cancelled) { setData(d); setError(''); } })
      .catch((e) => { if (!cancelled) setError(errorText(e)); });
    return () => { cancelled = true; };
  }, [path, version]);
  return { data, error };
}
