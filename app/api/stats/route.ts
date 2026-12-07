import { ok, route } from '@/lib/server/api';
import { kocStats } from '@/lib/server/repos/koc';

export const GET = route(async () => ok(await kocStats()));
