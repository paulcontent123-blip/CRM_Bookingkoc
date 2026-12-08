import { ok, route } from '@/lib/server/api';
import { reminders } from '@/lib/server/repos/bulk';

export const GET = route(async () => ok(await reminders()));
