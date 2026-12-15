'use client';

import { useCrm } from '@/components/CrmProvider';
import { useApi } from '@/lib/use-api';

export interface KocRating { koc_id: string; avg: number | null; count: number; late: number }

export function useRatings() {
  const { kocVersion } = useCrm();
  const { data } = useApi<KocRating[]>('/ratings', kocVersion);
  return new Map((data || []).map((r) => [r.koc_id, r]));
}

export function RatingTag({ rating }: { rating?: KocRating }) {
  if (!rating) return null;
  return (
    <span style={{ fontSize: 11, color: 'var(--amber)', whiteSpace: 'nowrap', marginLeft: 6 }}>
      {rating.avg ? `★ ${rating.avg} (${rating.count})` : ''}{rating.late > 0 && <span style={{ color: 'var(--red)' }}> · trễ {rating.late} lần</span>}
    </span>
  );
}
