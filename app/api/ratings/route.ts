import { ok, route } from '@/lib/server/api';
import { listRatings } from '@/lib/server/repos/team';

export const GET = route(async () => ok(await listRatings()));
