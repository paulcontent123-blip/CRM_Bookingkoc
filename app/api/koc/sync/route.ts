import { PROJECT_SYNC_LOCKED } from '@/lib/constants';
import { fail, ok, route } from '@/lib/server/api';
import { syncProjectCounts } from '@/lib/server/repos/koc';

export const POST = route(async () => {
  if (PROJECT_SYNC_LOCKED) return fail('Chức năng Sync đang tạm khoá.', 423);
  return ok({ updated: await syncProjectCounts() });
});
