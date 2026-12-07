import { ok, publicRoute } from '@/lib/server/api';
import { clearSession } from '@/lib/server/auth';

export const POST = publicRoute(async () => {
  await clearSession();
  return ok(true);
});
