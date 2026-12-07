import { ok, route } from '@/lib/server/api';

export const GET = route(async ({ user }) => ok(user));
