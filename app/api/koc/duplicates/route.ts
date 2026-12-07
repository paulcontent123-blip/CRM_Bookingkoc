import { ok, route } from '@/lib/server/api';
import { findDuplicateGroups } from '@/lib/server/repos/koc-duplicates';

export const GET = route(async () => {
  const groups = await findDuplicateGroups();
  return ok({ count: groups.length, groups });
}, 'admin');
