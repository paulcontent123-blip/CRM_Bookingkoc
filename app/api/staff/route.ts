import { ok, route } from '@/lib/server/api';
import { listStaff } from '@/lib/server/repos/team';

export const GET = route(async () => ok(await listStaff()));
