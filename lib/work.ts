import type { Round } from './server/sheet-parse';

export type Work = Record<string, Round>;

export const videosOf = (w: Work) => Object.values(w).reduce((s, r) => s + r.v, 0);
/** Tổng tiền các đợt; null nếu không đợt nào có giá. */
export const castOf = (w: Work) => Object.values(w).reduce((s, r) => s + (r.c || 0), 0) || null;
export const workLabel = (videos?: number | null, rounds?: number | null) => `${rounds || 1} đợt · ${videos || 1} video`;
