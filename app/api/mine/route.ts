import { ok, route } from '@/lib/server/api';
import { myWork } from '@/lib/server/repos/team';

export const GET = route(async ({ user }) => ok(await myWork(user.id)));
