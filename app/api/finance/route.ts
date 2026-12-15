import { ok, route } from '@/lib/server/api';
import { financeSummary } from '@/lib/server/repos/tracking';

export const GET = route(async () => ok(await financeSummary()), 'admin');
