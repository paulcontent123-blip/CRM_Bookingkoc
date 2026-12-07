/** admin: toàn quyền; koc_campaign: chỉ Database KOC và Campaigns. */
export type Role = 'admin' | 'koc_campaign';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}
