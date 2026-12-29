/** Cột kết quả (ai cũng sửa) và cột tiền (chỉ admin sửa) của campaign_koc. */
export const RESULT_FIELDS = ['video_url', 'air_date', 'views', 'likes', 'comments'] as const;
export const MONEY_FIELDS = ['cast_amount', 'advance', 'paid', 'pay_due'] as const;
export const REVIEW_FIELDS = ['rating', 'on_time', 'review'] as const;
export const TRACKING_FIELDS = [...RESULT_FIELDS, ...MONEY_FIELDS, ...REVIEW_FIELDS] as const;

export interface Tracking {
  videos: number;
  rounds: number;
  cast_amount: number | null;
  video_url: string | null;
  air_date: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  advance: number | null;
  paid: number | null;
  pay_due: string | null;
  rating: number | null;
  on_time: boolean | null;
  review: string | null;
}

export const debtOf = (t: Pick<Tracking, 'cast_amount' | 'advance' | 'paid'>) => Math.max(0, (t.cast_amount || 0) - (t.advance || 0) - (t.paid || 0));
/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD. */
export const todayVN = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
