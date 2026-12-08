/** Tiến độ của một KOC trong campaign (cột campaign_koc.status). */
export const STAGES = [
  ['pending', 'Chưa liên hệ'],
  ['contacted', 'Đã liên hệ'],
  ['agreed', 'Chốt giá'],
  ['sample_sent', 'Đã gửi mẫu'],
  ['posted', 'Đã đăng bài'],
  ['accepted', 'Đã nghiệm thu'],
  ['paid', 'Đã thanh toán'],
] as const;
export const STAGE_KEYS = STAGES.map(([k]) => k) as [string, ...string[]];
